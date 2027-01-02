'use strict';
const fs = require('fs');
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const HERE = __dirname;
const BEST_FILE = path.join(HERE, process.env.BEST_NAME || 'g-traj-best2.json');

if (!isMainThread) {
  process.env.G_QUIET = '1';
  const C = require(path.join(HERE, 'g-traj-common.js'));
  const S = require(path.join(HERE, 'g-strip-base.js'));
  const { K, K1, Mm, J, winLo, winHi, winFade } = workerData;
  const geom = C.createGeom({ K, K1 });
  const sb = S.createStripBase(K, K1, 2001);
  geom.baseFill = sb.baseFill;
  const basis = C.buildWindowBasis(Mm, J, winLo, winHi, winFade);
  let ev = C.makeEvaluator(geom, basis, workerData.cfg || {});
  let pList = workerData.pList;
  let agg = workerData.agg || null;

  parentPort.on('message', (msg) => {
    if (msg.type === 'setCfg') {
      if (msg.cfg) ev = C.makeEvaluator(geom, basis, msg.cfg);
      pList = msg.pList;
      agg = msg.agg || null;
      parentPort.postMessage({ type: 'cfgOk', id: msg.id });
      return;
    }
    if (msg.type === 'gradPart') {
      const { params, indices, f0, eps, id } = msg;
      const out = new Array(indices.length);
      const tmp = new Float64Array(params.length);
      for (let n = 0; n < indices.length; n++) {
        tmp.set(params);
        const i = indices[n];
        tmp[i] += eps;
        const fi = ev.energyAll(tmp, pList, false, false, agg);
        out[n] = [i, (fi - f0) / eps];
      }
      parentPort.postMessage({ type: 'gradPartDone', id, out });
    }
  });
  return;
}

const C = require(path.join(HERE, 'g-traj-common.js'));
const Strip = require(path.join(HERE, 'g-strip-base.js'));
const FC = require(path.join(HERE, 'g-fast-check.js'));

const K = +(process.env.K || 128), K1 = +(process.env.K1 || 18);
const Mm = +(process.env.MM || 10), J = +(process.env.J || 12);
const NW = +(process.env.NW || 16);
const winLo = +(process.env.WIN_LO || 0.124), winHi = +(process.env.WIN_HI || 0.398), winFade = +(process.env.WIN_FADE || 0.016);

const geomOpts = { K, K1 };
const NB = 2 * K + 8;

function makePList(n, lo = 0.108, hi = 0.412) {
  const arr = [];
  for (let i = 0; i < n; i++) arr.push(lo + (hi - lo) * ((i + 0.5) / n));
  return arr;
}

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

async function main() {
  const basisN = 4 * Mm * J;
  console.log(`L-BFGS strip-base: K=${K}, K1=${K1}, Mm=${Mm}, J=${J}, nParams=${basisN}, workers=${NW}, win=[${winLo - winFade},${winHi + winFade}]`);

  let cfg = {
    D_SAFE: 1.0, E_MIN: 1.2, Q_MIN: 0.5,
    W_DIST: 3000, W_EDGE: 600, W_QUAD: 200,
    W_WID: 30, W_MIN: 8.0, W_MAX: 14.5,
    W_REG: 0.0005, W_SMOOTH: 0.05,
  };
  let pList = makePList(+(process.env.NSLICES || 120));
  let agg = null;

  const workers = [];
  let msgId = 0;
  const pending = new Map();
  function send(w, msg) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      pending.set(id, { resolve, reject });
      w.postMessage({ ...msg, id });
    });
  }
  for (let i = 0; i < NW; i++) {
    const w = new Worker(__filename, { workerData: { K, K1, Mm, J, winLo, winHi, winFade, pList, agg, cfg } });
    w.on('message', (m) => {
      const p = pending.get(m.id);
      if (p) {
        pending.delete(m.id);
        if (m.type === 'cfgOk') p.resolve();
        else p.resolve(m.out);
      }
    });
    w.on('error', (e) => { console.error('worker error', e); process.exit(1); });
    workers.push(w);
  }

  const geom = C.createGeom({ K, K1 });
  const sb = Strip.createStripBase(K, K1, 2001);
  geom.baseFill = sb.baseFill;
  console.log('strip base max lerp err (px):', sb.maxLerpErr.toExponential(2));
  const basis = C.buildWindowBasis(Mm, J, winLo, winHi, winFade);
  let ev = C.makeEvaluator(geom, basis, cfg);
  const chk = FC.makeChecker(NB);

  // verifica base fuori finestra con poligono costruito da baseFill
  {
    let badOut = 0, firstBad = null;
    for (let i = 0; i <= 20000; i++) {
      const p = i / 20000;
      if (p > 0.105 && p < 0.414) continue;
      const st = {};
      ev.evalSlice(p, new Float64Array(basisN), false, st);
      const stR = {};
      const rawCopy = Float64Array.from(st.poly);
      const r = chk.evalPoly(rawCopy, { penalty: false });
      ev.evalSlice(p, new Float64Array(basisN), true, stR);
      const rR = chk.evalPoly(stR.poly, { penalty: false });
      if (r.nCross > 0 || rR.nCross > 0) { badOut++; if (!firstBad) firstBad = p; }
    }
    console.log('base cross fuori finestra (nCross>0):', badOut, 'prima a p=', firstBad);
  }

  function localEnergy(params) {
    return ev.energyAll(params, pList, false, false, agg);
  }

  async function broadcastCfg() {
    await Promise.all(workers.map(w => send(w, { type: 'setCfg', cfg, pList, agg })));
    ev = C.makeEvaluator(geom, basis, cfg);
  }

  async function parallelGrad(params) {
    const f0 = localEnergy(params);
    const chunks = Array.from({ length: NW }, () => []);
    for (let i = 0; i < basisN; i++) chunks[i % NW].push(i);
    const parts = await Promise.all(workers.map((w, wi) =>
      send(w, { type: 'gradPart', params, indices: chunks[wi], f0, eps: 1e-4 })
    ));
    const g = new Float64Array(basisN);
    for (const part of parts) for (const [i, gi] of part) g[i] = gi;
    return { f0, g };
  }

  // Valutazione fetta indipendente: ritorna true se completamente valida (raw e rounded) con margini
  function sliceOK(p, params, strictCfg) {
    const st = {};
    ev.evalSlice(p, params, false, st);
    const poly = Float64Array.from(st.poly);
    const r = chk.evalPoly(poly, { penalty: false });
    const stR = {};
    ev.evalSlice(p, params, true, stR);
    const rR = chk.evalPoly(stR.poly, { penalty: false });
    const minD = st.minDist;
    return {
      ok: r.nCross === 0 && rR.nCross === 0 && st.minEdge >= 0.15 && stR.minEdge >= 0.15,
      nCross: r.nCross + rR.nCross,
      minEdge: Math.min(st.minEdge, stR.minEdge),
      minQuad: Math.min(st.minQuad, stR.minQuad),
      crossViol: st.crossViol + stR.crossViol,
      minDist: minD,
      energy: ev.evalSlice(p, params, false, null) + ev.evalSlice(p, params, true, null),
    };
  }

  function denseCheck(params, N = 2000) {
    // campiona tutto (0,1) con focus fine su zona attiva
    const samples = [];
    for (let i = 1; i < N; i++) samples.push(i / N);
    const extra = [];
    for (let i = 0; i <= 800; i++) extra.push(0.1 + (0.32 * i) / 800);
    for (let i = 1; i <= 40; i++) {
      const v = i / 40;
      extra.push(v * 0.1 * 0.01, 1 - v * 0.1 * 0.01);
    }
    const all = samples.concat(extra).filter(p => p > 0 && p < 1).sort((a, b) => a - b);
    let nBad = 0, maxCross = 0, minEdge = 1e9, minQuad = 1e9, maxCrossViol = 0, sumE = 0;
    const badTs = [];
    const strictCfg = { E_MIN: 1.05, Q_MIN: 0.4 };
    for (const p of all) {
      const r = sliceOK(p, params, strictCfg);
      if (!r.ok) {
        nBad++;
        badTs.push(+p.toFixed(4));
        if (r.nCross > maxCross) maxCross = r.nCross;
        if (r.minEdge < minEdge) minEdge = r.minEdge;
        if (r.minQuad < minQuad) minQuad = r.minQuad;
        if (r.crossViol > maxCrossViol) maxCrossViol = r.crossViol;
      }
      sumE += r.energy;
    }
    return { nBad, total: all.length, maxCross, minEdge, minQuad, maxCrossViol, sumE, badTs: badTs.slice(0, 40) };
  }

  // Adaptive cutting-plane refinement of pList: aggiunge picchi di energia non campionati
  function refinePList(params, maxSlices = 200, scanN = 1200) {
    const lo = winLo - winFade + 0.0005, hi = winHi + winFade - 0.0005;
    const es = new Float64Array(scanN + 1);
    for (let i = 1; i < scanN; i++) {
      es[i] = ev.evalSlice(lo + (hi - lo) * (i / scanN), params, false, null);
    }
    const peaks = [];
    for (let i = 1; i < scanN; i++) {
      if (es[i] > 1e-4 && es[i] >= es[i - 1] && es[i] >= es[i + 1]) {
        peaks.push([es[i], lo + (hi - lo) * (i / scanN)]);
      }
    }
    peaks.sort((a, b) => b[0] - a[0]);
    const merged = new Set(pList.map(p => p.toFixed(6)));
    let added = 0;
    for (const [, p] of peaks) {
      if (added >= 30) break;
      const key = p.toFixed(6);
      if (merged.has(key)) continue;
      merged.add(key);
      pList.push(p);
      added++;
    }
    if (pList.length > maxSlices) {
      // tieni meta uniformi e meta con energia piu' alta
      const withE = pList.map(p => [ev.evalSlice(p, params, false, null), p]);
      withE.sort((a, b) => b[0] - a[0]);
      const top = withE.slice(0, Math.floor(maxSlices * 0.65)).map(x => x[1]);
      const rest = pList.filter(p => !top.includes(p));
      const uniform = rest.filter((_, i) => i % Math.max(1, Math.floor(rest.length / (maxSlices - top.length))) === 0).slice(0, maxSlices - top.length);
      pList = top.concat(uniform);
    }
    return added;
  }

  let params = new Float64Array(basisN);
  if (process.env.WARM === '1' && fs.existsSync(BEST_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(BEST_FILE, 'utf8'));
      if (saved.Mm === Mm && saved.J === J && saved.K === K && saved.K1 === K1 && Array.isArray(saved.params) && saved.params.length === basisN) {
        params.set(saved.params);
        console.log('Warm start da', BEST_FILE);
      }
    } catch (e) {}
  }

  const mHist = 15;
  let S = [], Y = [];
  let { f0, g } = await parallelGrad(params);
  const totalIters = +(process.env.ITERS || 800);
  const tStart = Date.now();
  let bestScore = 1e30;
  let bestParams = new Float64Array(params);

  const stageSwitches = JSON.parse(process.env.STAGES || 'null') || [
    { at: 220, cfg: { W_REG: 0.0001, W_SMOOTH: 0.01 } },
    { at: 420, cfg: { W_REG: 0, W_SMOOTH: 0, W_WID: 15, W_MIN: 7.8, W_MAX: 15 } },
  ];

  for (let iter = 0; iter < totalIters; iter++) {
    for (const st of stageSwitches) {
      if (st.at === iter) {
        Object.assign(cfg, st.cfg);
        S = []; Y = [];
        await broadcastCfg();
        const r = await parallelGrad(params);
        f0 = r.f0; g = r.g;
        console.log(`--- Cambio fase a iter ${iter}: nPList=${pList.length} ---`);
      }
    }

    // ogni 12 iterazioni rifinisci pList sui picchi di energia e ricalcola gradiente se cambiato
    if (iter > 0 && iter % 12 === 0) {
      const added = refinePList(params, 200, 1200);
      if (added > 0) {
        await broadcastCfg();
        const r = await parallelGrad(params);
        f0 = r.f0; g = r.g;
      }
    }

    // direzione L-BFGS two-loop
    let q = new Float64Array(g);
    const alphas = new Array(S.length);
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i], y = Y[i];
      let sy = 0, yy = 0;
      for (let k = 0; k < basisN; k++) { sy += s[k] * y[k]; yy += y[k] * y[k]; }
      if (sy <= 0) { alphas[i] = { a: 0, rho: 0 }; continue; }
      const rho = 1 / sy;
      const aq = rho * dot(s, q);
      alphas[i] = { a: aq, rho, yy };
      for (let k = 0; k < basisN; k++) q[k] -= aq * y[k];
    }
    let gamma = 1;
    if (S.length > 0) {
      const s = S[S.length - 1], y = Y[S.length - 1];
      let sy = 0, yy = 0;
      for (let k = 0; k < basisN; k++) { sy += s[k] * y[k]; yy += y[k] * y[k]; }
      if (yy > 0 && sy > 0) gamma = Math.max(1e-8, Math.min(1e4, sy / yy));
    }
    for (let k = 0; k < basisN; k++) q[k] *= gamma;
    for (let i = 0; i < S.length; i++) {
      if (!alphas[i] || !alphas[i].rho) continue;
      const s = S[i], y = Y[i], info = alphas[i];
      const b = info.rho * dot(y, q);
      for (let k = 0; k < basisN; k++) q[k] += s[k] * (info.a - b);
    }
    const d = new Float64Array(basisN);
    for (let k = 0; k < basisN; k++) d[k] = -q[k];
    let gd = dot(g, d);
    if (!(gd < -1e-12)) {
      for (let k = 0; k < basisN; k++) d[k] = -g[k];
      gd = -dot(g, g);
      S = []; Y = [];
    }

    let alpha = S.length === 0 ? Math.min(1, 6 / (Math.sqrt(dot(d, d)) || 1)) : 1;
    let accepted = false, fNew = f0;
    const pNew = new Float64Array(params);
    for (let ls = 0; ls < 16; ls++) {
      for (let k = 0; k < basisN; k++) pNew[k] = params[k] + alpha * d[k];
      fNew = localEnergy(pNew);
      if (fNew <= f0 + 1e-4 * alpha * gd || (ls > 6 && fNew < f0)) { accepted = true; break; }
      alpha *= 0.5;
    }

    if (!accepted) {
      // fallback steepest descent verificato; se non si trova discesa non ci si muove affatto
      S = []; Y = [];
      const ng = Math.sqrt(dot(g, g)) || 1;
      alpha = Math.min(0.01, 1 / ng);
      let found = false;
      for (let ls = 0; ls < 22; ls++) {
        for (let k = 0; k < basisN; k++) pNew[k] = params[k] - alpha * g[k];
        fNew = localEnergy(pNew);
        if (fNew < f0) { found = true; break; }
        alpha *= 0.5;
      }
      if (!found) {
        if (iter % 20 === 0) console.log(`it=${iter} line-search bloccata (f=${f0.toFixed(2)}) - nessun movimento`);
        continue;
      }
    }

    const gr = await parallelGrad(pNew);
    const gNew = gr.g;
    const fAccepted = gr.f0;

    const s = new Float64Array(basisN), y = new Float64Array(basisN);
    let sy = 0, ss = 0, yy = 0;
    for (let k = 0; k < basisN; k++) { s[k] = pNew[k] - params[k]; y[k] = gNew[k] - g[k]; sy += s[k] * y[k]; ss += s[k] * s[k]; yy += y[k] * y[k]; }
    if (sy > 1e-10 * Math.sqrt(ss * yy) && sy > 1e-14) {
      S.push(s); Y.push(y);
      if (S.length > mHist) { S.shift(); Y.shift(); }
    }

    params = pNew; f0 = fAccepted; g = gNew;

    if (iter % 20 === 0 || iter === totalIters - 1) {
      const st = denseCheck(params, 1200);
      const score = st.nBad * 1e6 + st.maxCrossViol * 1e3 + st.sumE;
      if (score < bestScore) {
        bestScore = score;
        bestParams = new Float64Array(params);
        fs.writeFileSync(BEST_FILE, JSON.stringify({ Mm, J, K, K1, winLo, winHi, winFade, params: Array.from(params), nBad: st.nBad, total: st.total }));
      }
      console.log(`it=${iter} f=${f0.toFixed(2)} bad=${st.nBad}/${st.total} maxCross=${st.maxCross} maxCrossViol=${st.maxCrossViol} minEdge=${st.minEdge === 1e9 ? '-' : st.minEdge.toFixed(3)} minQuad=${st.minQuad === 1e9 ? '-' : st.minQuad.toFixed(2)} pList=${pList.length} t=${((Date.now() - tStart) / 1000).toFixed(0)}s`);
      if (st.badTs.length) console.log('   bad p (primi 40):', st.badTs.join(','));
      if (st.nBad === 0) {
        const full = denseCheck(params, 20000);
        console.log('FULL CHECK 20k+:', JSON.stringify({ nBad: full.nBad, total: full.total, minEdge: full.minEdge, minQuad: full.minQuad }));
        fs.writeFileSync(BEST_FILE, JSON.stringify({ Mm, J, K, K1, winLo, winHi, winFade, params: Array.from(params), nBad: full.nBad, total: full.total, fullVerified: full.nBad === 0 }));
        if (full.nBad === 0) {
          console.log('SOLUZIONE FATTIBILE TROVATA!');
          break;
        }
      }
    }
  }

  for (const w of workers) w.terminate();
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
