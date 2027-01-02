'use strict';
const fs = require('fs');

function lerp(a, b, t) { return a + (b - a) * t; }

const origLog = console.log;
console.log = () => {};
const G = require('./g-exact-geom.js');
console.log = origLog;

const ss = G.ss || G.sourceSegs;
if (!ss) {
  console.error('g-exact-geom exports:', Object.keys(G));
  process.exit(1);
}

function revSeg(s) { return { type: s.type, p0: s.p3, c1: s.c2, c2: s.c1, p3: s.p0 }; }

function evalSeg(s, t) {
  if (s.type === 'L') {
    const u = 1 - t;
    return [lerp(s.p0[0], s.p3[0], t), lerp(s.p0[1], s.p3[1], t)];
  }
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [
    a * s.p0[0] + b * s.c1[0] + c * s.c2[0] + d * s.p3[0],
    a * s.p0[1] + b * s.c1[1] + c * s.c2[1] + d * s.p3[1],
  ];
}

function evalSegDeriv(s, t) {
  if (s.type === 'L') return [s.p3[0] - s.p0[0], s.p3[1] - s.p0[1]];
  const u = 1 - t;
  const a = 3 * u * u, b = 6 * u * t, c = 3 * t * t;
  return [
    a * (s.c1[0] - s.p0[0]) + b * (s.c2[0] - s.c1[0]) + c * (s.p3[0] - s.c2[0]),
    a * (s.c1[1] - s.p0[1]) + b * (s.c2[1] - s.c1[1]) + c * (s.p3[1] - s.c2[1]),
  ];
}

function buildDenseRail(segs, nPerSeg) {
  const pts = [], ths = [], cum = [0];
  let prevTh = null, totalTurn = 0;
  for (let si = 0; si < segs.length; si++) {
    const s = segs[si];
    for (let j = (si === 0 ? 0 : 1); j <= nPerSeg; j++) {
      const t = j / nPerSeg;
      const p = evalSeg(s, t);
      const d = evalSegDeriv(s, t);
      let th = Math.atan2(d[1], d[0]);
      if (prevTh !== null) {
        let diff = th - prevTh;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        th = prevTh + diff;
      }
      prevTh = th;
      if (pts.length > 0) {
        const q = pts[pts.length - 1];
        cum.push(cum[cum.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
      }
      pts.push(p);
      ths.push(th);
    }
  }
  const total = cum[cum.length - 1];
  function atFrac(f) {
    const target = Math.max(0, Math.min(1, f)) * total;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1; else hi = mid;
    }
    const i = Math.max(1, lo);
    const segL = cum[i] - cum[i - 1] || 1e-12;
    const w = (target - cum[i - 1]) / segL;
    const a = pts[i - 1], b = pts[i];
    return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)];
  }
  function fracAtTh(theta) {
    let lo = 0, hi = ths.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (ths[mid] < theta) lo = mid + 1; else hi = mid;
    }
    const i = Math.max(1, lo);
    const span = ths[i] - ths[i - 1];
    const w = span > 1e-12 ? Math.max(0, Math.min(1, (theta - ths[i - 1]) / span)) : 0;
    return lerp(cum[i - 1], cum[i], w) / total;
  }
  return { pts, ths, cum, total, atFrac, fracAtTh, th0: ths[0], th1: ths[ths.length - 1] };
}

function createGeom(opts = {}) {
  const K = opts.K || 48;
  const K1 = opts.K1 || 12;
  const phiBeta = opts.phiBeta !== undefined ? opts.phiBeta : 0;
  const s1 = K1 / K;

  const outerBowl = buildDenseRail(ss.slice(2, 8), 1200);
  const innerBowlSegs = ss.slice(9, 14).map(revSeg).reverse();
  const innerBowl = buildDenseRail(innerBowlSegs, 1200);

  const thStart = Math.max(outerBowl.th0, innerBowl.th0) + 0.001;
  const thEnd = Math.min(outerBowl.th1, innerBowl.th1) - 0.001;
  const phiPairs = [[0, 0]];
  const nAnch = 120;
  for (let i = 1; i < nAnch; i++) {
    const th = lerp(thStart, thEnd, i / nAnch);
    const uo = outerBowl.fracAtTh(th);
    const ui = innerBowl.fracAtTh(th);
    if (uo > phiPairs[phiPairs.length - 1][0] + 1e-6 && ui > phiPairs[phiPairs.length - 1][1] + 1e-6) {
      phiPairs.push([uo, ui]);
    }
  }
  phiPairs.push([1, 1]);

  function phi(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let lo = 0, hi = phiPairs.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (phiPairs[mid][0] <= u) lo = mid; else hi = mid;
    }
    const a = phiPairs[lo], b = phiPairs[hi];
    const w = (u - a[0]) / (b[0] - a[0] || 1e-12);
    return lerp(a[1], b[1], Math.max(0, Math.min(1, w)));
  }

  const O = [ss[0].p0[0], ss[0].p0[1]];
  const A = [ss[1].p0[0], ss[1].p0[1]];
  const B = [ss[1].p3[0], ss[1].p3[1]];
  const H = [ss[7].p3[0], ss[7].p3[1]];
  const I = [ss[8].p3[0], ss[8].p3[1]];
  const N = [ss[13].p3[0], ss[13].p3[1]];

  const T0 = [35.29, 8], T1 = [67, 8], T2 = [67, 68], T3 = [58, 68], T4 = [58, 18], T5 = [35.29, 18];

  const pinS = new Float64Array(2 * (K + 1)), poutS = new Float64Array(2 * (K + 1));
  const pinT = new Float64Array(2 * (K + 1)), poutT = new Float64Array(2 * (K + 1));
  const msX = new Float64Array(K + 1), msY = new Float64Array(K + 1), mtX = new Float64Array(K + 1), mtY = new Float64Array(K + 1);
  const wsArr = new Float64Array(K + 1), asArr = new Float64Array(K + 1), wtArr = new Float64Array(K + 1), atArr = new Float64Array(K + 1);
  for (let k = 0; k <= K; k++) {
    const s = k / K;
    let pinp, poutp, pint, poutt;
    if (s <= s1) {
      const v = s / s1;
      pinp = [lerp(O[0], N[0], v), lerp(O[1], N[1], v)];
      poutp = [lerp(A[0], B[0], v), lerp(A[1], B[1], v)];
      pint = [lerp(T5[0], T4[0], v), lerp(T5[1], T4[1], v)];
      poutt = [lerp(T0[0], T1[0], v), lerp(T0[1], T1[1], v)];
    } else {
      const u = (s - s1) / (1 - s1);
      pinp = innerBowl.atFrac((1 - phiBeta) * u + phiBeta * phi(u));
      poutp = outerBowl.atFrac(u);
      pint = [lerp(T4[0], T3[0], u), lerp(T4[1], T3[1], u)];
      poutt = [lerp(T1[0], T2[0], u), lerp(T1[1], T2[1], u)];
    }
    pinS[2 * k] = pinp[0]; pinS[2 * k + 1] = pinp[1];
    poutS[2 * k] = poutp[0]; poutS[2 * k + 1] = poutp[1];
    pinT[2 * k] = pint[0]; pinT[2 * k + 1] = pint[1];
    poutT[2 * k] = poutt[0]; poutT[2 * k + 1] = poutt[1];
    msX[k] = 0.5 * (pinp[0] + poutp[0]); msY[k] = 0.5 * (pinp[1] + poutp[1]);
    mtX[k] = 0.5 * (pint[0] + poutt[0]); mtY[k] = 0.5 * (pint[1] + poutt[1]);
    wsArr[k] = Math.hypot(poutp[0] - pinp[0], poutp[1] - pinp[1]);
    wtArr[k] = Math.hypot(poutt[0] - pint[0], poutt[1] - pint[1]);
    let as = Math.atan2(poutp[1] - pinp[1], poutp[0] - pinp[0]);
    let at = Math.atan2(poutt[1] - pint[1], poutt[0] - pint[0]);
    asArr[k] = as; atArr[k] = at;
    if (k > 0) {
      let das = asArr[k] - asArr[k - 1];
      while (das > Math.PI) das -= 2 * Math.PI;
      while (das < -Math.PI) das += 2 * Math.PI;
      asArr[k] = asArr[k - 1] + das;
      let dat = atArr[k] - atArr[k - 1];
      while (dat > Math.PI) dat -= 2 * Math.PI;
      while (dat < -Math.PI) dat += 2 * Math.PI;
      atArr[k] = atArr[k - 1] + dat;
    }
  }
  // unwrap coerente tra sorgente e target: porta atArr nella stessa branca di asArr vicino all'estremo
  {
    const meanDiff = atArr[K] - asArr[K];
    const shift = Math.round(meanDiff / (2 * Math.PI)) * 2 * Math.PI;
    for (let k = 0; k <= K; k++) atArr[k] -= shift;
  }

  const NB = 2 * K + 8;
  // Layout: 0=pin0, 1..3=cap0, 4..4+K=pout[k], 5+K..7+K=cap1, 8+K..7+2K=pin[k=K..1]
  const vKind = new Int32Array(NB); // 0=pin, 1=pout, 2=cap0, 3=cap1
  const vIdx = new Int32Array(NB);  // k per pin/pout, m per cap (1..3)
  vKind[0] = 0; vIdx[0] = 0;
  for (let m = 1; m <= 3; m++) { vKind[m] = 2; vIdx[m] = m; }
  for (let k = 0; k <= K; k++) { vKind[4 + k] = 1; vIdx[4 + k] = k; }
  for (let m = 1; m <= 3; m++) { vKind[4 + K + m] = 3; vIdx[4 + K + m] = m; }
  for (let i = 0; i < K; i++) { vKind[8 + K + i] = 0; vIdx[8 + K + i] = K - i; }

  return { K, K1, s1, NB, pinS, poutS, pinT, poutT, msX, msY, mtX, mtY, wsArr, asArr, wtArr, atArr, vKind, vIdx, outerBowl, innerBowl };
}

function buildBasis(Mm, J) {
  // Basi in s: coseni cos(m*pi*s), m=0..Mm-1. Basi in p: Bernstein grado J+1 con indice j=1..J (nulle in 0 e 1).
  const binom = [];
  for (let n = 0; n <= J + 1; n++) {
    binom[n] = [];
    for (let k = 0; k <= n; k++) binom[n][k] = n === 0 || k === 0 || k === n ? 1 : (binom[n - 1][k - 1] + binom[n - 1][k]);
  }
  function phiAt(p) {
    const out = new Float64Array(J);
    const q = 1 - p;
    let powP = p;
    for (let j = 1; j <= J; j++) {
      let pq = 1;
      for (let e = 0; e < J + 1 - j; e++) pq *= q;
      out[j - 1] = binom[J + 1][j] * powP * pq;
      powP *= p;
    }
    return out;
  }
  return { Mm, J, nCoefPerRailCoord: Mm * J, nParams: 4 * Mm * J, phiAt, binom };
}

function makeEvaluator(geom, basis, cfg = {}) {
  const { K, NB, pinS, poutS, pinT, poutT, msX, msY, mtX, mtY, wsArr, asArr, wtArr, atArr, vKind, vIdx } = geom;
  const Mm = basis.Mm, J = basis.J;
  const psi = new Float64Array(Mm * (K + 1));
  for (let m = 0; m < Mm; m++) {
    for (let k = 0; k <= K; k++) psi[m * (K + 1) + k] = Math.cos(m * Math.PI * (k / K));
  }

  const pinX = new Float64Array(K + 1), pinY = new Float64Array(K + 1);
  const poutX = new Float64Array(K + 1), poutY = new Float64Array(K + 1);
  const poly = new Float64Array(2 * NB);
  const polyR = new Float64Array(2 * NB);
  const edgeLen = new Float64Array(NB);
  const edgeDx = new Float64Array(NB), edgeDy = new Float64Array(NB);

  const D_SAFE = cfg.D_SAFE ?? 1.05;       // distanza minima richiesta tra spigoli non adiacenti (sep >= 4)
  const E_MIN = cfg.E_MIN ?? 1.15;         // lunghezza minima spigoli
  const W_DIST = cfg.W_DIST ?? 2000;
  const W_EDGE = cfg.W_EDGE ?? 400;
  const W_QUAD = cfg.W_QUAD ?? 200;
  const Q_MIN = cfg.Q_MIN ?? 0.35;         // cross minimo di convessita' sui quad tra sezioni adiacenti
  const W_REG = cfg.W_REG ?? 0.02;         // regolarizzazione coefficienti
  const W_WID = cfg.W_WID ?? 40;
  const W_SMOOTH = cfg.W_SMOOTH ?? 0.4;    // lisciezza lungo i binari (seconde differenze)

  const W_MIN = cfg.W_MIN ?? 7.2;
  const W_MAX = cfg.W_MAX ?? 16;

  function baseDefaultFill(p, outPinX, outPinY, outPoutX, outPoutY) {
    for (let k = 0; k <= K; k++) {
      const mX = lerp(msX[k], mtX[k], p), mY = lerp(msY[k], mtY[k], p);
      const w = lerp(wsArr[k], wtArr[k], p);
      const al = lerp(asArr[k], atArr[k], p);
      const ux = Math.cos(al), uy = Math.sin(al);
      outPinX[k] = mX - 0.5 * w * ux; outPinY[k] = mY - 0.5 * w * uy;
      outPoutX[k] = mX + 0.5 * w * ux; outPoutY[k] = mY + 0.5 * w * uy;
    }
  }
  const baseFill = geom.baseFill || baseDefaultFill;

  function fillRail(k, phiArr, params) {
    let ax = 0, ay = 0, bx = 0, by = 0;
    // A: dx pin, B: dy pin, C: dx pout, D: dy pout; layout blocchi Mm*J ciascuno
    const blk = Mm * J;
    for (let m = 0; m < Mm; m++) {
      const ps = psi[m * (K + 1) + k];
      const base = m * J;
      for (let j = 0; j < J; j++) {
        const w = ps * phiArr[j];
        ax += params[base + j] * w;
        ay += params[blk + base + j] * w;
        bx += params[2 * blk + base + j] * w;
        by += params[3 * blk + base + j] * w;
      }
    }
    pinX[k] += ax; pinY[k] += ay;
    poutX[k] += bx; poutY[k] += by;
  }

  function buildPolyFromRails() {
    poly[0] = pinX[0]; poly[1] = pinY[0];
    for (let m = 1; m <= 3; m++) {
      const w = m / 4;
      poly[2 * m] = lerp(pinX[0], poutX[0], w);
      poly[2 * m + 1] = lerp(pinY[0], poutY[0], w);
    }
    for (let k = 0; k <= K; k++) {
      poly[2 * (4 + k)] = poutX[k];
      poly[2 * (4 + k) + 1] = poutY[k];
    }
    for (let m = 1; m <= 3; m++) {
      const w = m / 4;
      const idx = 4 + K + m;
      poly[2 * idx] = lerp(poutX[K], pinX[K], w);
      poly[2 * idx + 1] = lerp(poutY[K], pinY[K], w);
    }
    for (let i = 0; i < K; i++) {
      const idx = 8 + K + i;
      const k = K - i;
      poly[2 * idx] = pinX[k];
      poly[2 * idx + 1] = pinY[k];
    }
  }

  function segSegDist2(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy;
    const rx = ax - cx, ry = ay - cy;
    const a = d1x * d1x + d1y * d1y, e = d2x * d2x + d2y * d2y, f = d2x * rx + d2y * ry;
    const EPS = 1e-12;
    let s = 0, t = 0;
    if (a <= EPS && e <= EPS) { s = 0; t = 0; }
    else if (a <= EPS) { s = 0; t = Math.max(0, Math.min(1, f / e)); }
    else {
      const c = d1x * rx + d1y * ry;
      if (e <= EPS) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
      else {
        const b = d1x * d2x + d1y * d2y, den = a * e - b * b;
        if (den !== 0) s = Math.max(0, Math.min(1, (b * f - c * e) / den)); else s = 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
        else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
      }
    }
    const x1 = ax + d1x * s, y1 = ay + d1y * s, x2 = cx + d2x * t, y2 = cy + d2y * t;
    return (x1 - x2) * (x1 - x2) + (y1 - y2) * (y1 - y2);
  }

  function evalSlice(p, params, round2, stats) {
    const phiArr = basis.phiAt(p);
    baseFill(p, pinX, pinY, poutX, poutY);
    for (let k = 0; k <= K; k++) fillRail(k, phiArr, params);
    buildPolyFromRails();
    const outP = poly;
    if (round2) {
      for (let i = 0; i < 2 * NB; i++) outP[i] = Math.round(outP[i] * 100) / 100;
    }
    let energy = 0;
    let minEdge = 1e9, minDist = 1e9, minQuad = 1e9, crossViol = 0, minWid = 1e9, maxWid = 0;

    // Spigoli e lunghezze
    for (let i = 0; i < NB; i++) {
      const i2 = (i + 1) % NB;
      const dx = outP[2 * i2] - outP[2 * i], dy = outP[2 * i2 + 1] - outP[2 * i + 1];
      edgeDx[i] = dx; edgeDy[i] = dy;
      const l = Math.sqrt(dx * dx + dy * dy);
      edgeLen[i] = l;
      if (l < minEdge) minEdge = l;
      if (l < E_MIN) {
        const d = E_MIN - l;
        energy += W_EDGE * d * d;
      }
    }

    // Distanze tra spigoli non adiacenti (sep ciclica >= 4)
    const ds2 = D_SAFE * D_SAFE;
    for (let i = 0; i < NB; i++) {
      const ax = outP[2 * i], ay = outP[2 * i + 1], bx = outP[2 * ((i + 1) % NB)], by = outP[2 * ((i + 1) % NB) + 1];
      const minx = Math.min(ax, bx) - D_SAFE, maxx = Math.max(ax, bx) + D_SAFE;
      const miny = Math.min(ay, by) - D_SAFE, maxy = Math.max(ay, by) + D_SAFE;
      for (let j = i + 4; j < NB; j++) {
        if (NB - j + i < 4) continue;
        const cx0 = outP[2 * j], cy0 = outP[2 * j + 1], cx1 = outP[2 * ((j + 1) % NB)], cy1 = outP[2 * ((j + 1) % NB) + 1];
        if (Math.max(cx0, cx1) < minx || Math.min(cx0, cx1) > maxx || Math.max(cy0, cy1) < miny || Math.min(cy0, cy1) > maxy) continue;
        const d2 = segSegDist2(ax, ay, bx, by, cx0, cy0, cx1, cy1);
        if (d2 < minDist) minDist = d2;
        if (d2 < ds2) {
          const d = D_SAFE - Math.sqrt(d2);
          energy += W_DIST * d * d;
          crossViol++;
        }
      }
    }
    minDist = Math.sqrt(minDist);

    // Quad tra sezioni adiacenti: [pin[k], pout[k], pout[k+1], pin[k+1]] -> convessita' / non-bowtie
    for (let k = 0; k < K; k++) {
      const x0 = pinX[k], y0 = pinY[k];
      const x1 = poutX[k], y1 = poutY[k];
      const x2 = poutX[k + 1], y2 = poutY[k + 1];
      const x3 = pinX[k + 1], y3 = pinY[k + 1];
      const c1 = (x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1);
      const c2 = (x2 - x1) * (y3 - y2) - (y2 - y1) * (x3 - x2);
      const c3 = (x3 - x2) * (y0 - y3) - (y3 - y2) * (x0 - x3);
      const c4 = (x0 - x3) * (y1 - y0) - (y0 - y3) * (x1 - x0);
      const m = Math.min(c1, c2, c3, c4);
      if (m < minQuad) minQuad = m;
      for (const c of [c1, c2, c3, c4]) {
        if (c < Q_MIN) {
          const d = Q_MIN - c;
          energy += W_QUAD * d * d;
        }
      }
      // larghezza ragionevole
      const wdx = x1 - x0, wdy = y1 - y0;
      const w = Math.sqrt(wdx * wdx + wdy * wdy);
      if (w < minWid) minWid = w;
      if (w > maxWid) maxWid = w;
      if (w < W_MIN) energy += W_WID * (W_MIN - w) * (W_MIN - w);
      if (w > W_MAX) energy += W_WID * (w - W_MAX) * (w - W_MAX);
      if (x0 < -12) energy += 50 * (x0 + 12) * (x0 + 12);
      if (x0 > 85) energy += 50 * (x0 - 85) * (x0 - 85);
      if (y0 < -22) energy += 50 * (y0 + 22) * (y0 + 22);
      if (y0 > 85) energy += 50 * (y0 - 85) * (y0 - 85);
      if (x1 < -12) energy += 50 * (x1 + 12) * (x1 + 12);
      if (x1 > 85) energy += 50 * (x1 - 85) * (x1 - 85);
      if (y1 < -22) energy += 50 * (y1 + 22) * (y1 + 22);
      if (y1 > 85) energy += 50 * (y1 - 85) * (y1 - 85);
    }

    // Lisciezza lungo i binari (seconde differenze su punti interni)
    for (let k = 1; k < K; k++) {
      const d2px = pinX[k - 1] - 2 * pinX[k] + pinX[k + 1], d2py = pinY[k - 1] - 2 * pinY[k] + pinY[k + 1];
      const d2qx = poutX[k - 1] - 2 * poutX[k] + poutX[k + 1], d2qy = poutY[k - 1] - 2 * poutY[k] + poutY[k + 1];
      energy += W_SMOOTH * (d2px * d2px + d2py * d2py + d2qx * d2qx + d2qy * d2qy) * 0.05;
    }

    if (stats) {
      stats.minEdge = minEdge; stats.minDist = minDist; stats.minQuad = minQuad;
      stats.crossViol = crossViol; stats.minWid = minWid; stats.maxWid = maxWid;
      stats.poly = outP;
    }
    return energy;
  }

  function regEnergy(params) {
    let s = 0;
    for (let i = 0; i < params.length; i++) s += params[i] * params[i];
    return W_REG * s;
  }

  function energyAll(params, pList, round2 = false, collectStats = false, agg = null) {
    const eReg = regEnergy(params);
    let eSum = eReg;
    const stats = collectStats ? {} : null;
    const sliceE = [];
    const worst = { minEdge: 1e9, minDist: 1e9, minQuad: 1e9, crossViol: 0 };
    let maxSliceE = 0;
    for (let i = 0; i < pList.length; i++) {
      const es = evalSlice(pList[i], params, round2, stats);
      eSum += es;
      sliceE.push(es);
      if (es > maxSliceE) maxSliceE = es;
      if (collectStats) {
        if (stats.minEdge < worst.minEdge) worst.minEdge = stats.minEdge;
        if (stats.minDist < worst.minDist) worst.minDist = stats.minDist;
        if (stats.minQuad < worst.minQuad) worst.minQuad = stats.minQuad;
        worst.crossViol += stats.crossViol;
      }
    }
    let e = eSum;
    if (agg) {
      const m = maxSliceE;
      let lse = 0;
      for (let i = 0; i < sliceE.length; i++) lse += Math.exp((sliceE[i] - m) / agg.tau);
      e = eReg + agg.tau * Math.log(lse) + m + agg.sumW * (eSum - eReg);
    }
    if (collectStats) { worst.sliceE = sliceE; worst.maxSliceE = maxSliceE; worst.sumE = eSum; }
    return collectStats ? { energy: e, worst } : e;
  }

  return { evalSlice, energyAll, buildPolyFromRails, getPoly: () => poly, pinX, pinY, poutX, poutY };
}

function buildWindowBasis(Mm, J, pLo, pHi, fade) {
  const full = buildBasis(Mm, J);
  function smooth01(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
  }
  function win(p) {
    if (p <= pLo - fade || p >= pHi + fade) return 0;
    if (p < pLo) return smooth01((p - (pLo - fade)) / fade);
    if (p > pHi) return smooth01(((pHi + fade) - p) / fade);
    return 1;
  }
  function phiAt(p) {
    const w = win(p);
    const out = new Float64Array(J);
    if (w === 0) return out;
    const b = full.phiAt(p);
    for (let j = 0; j < J; j++) out[j] = b[j] * w;
    return out;
  }
  return { Mm, J, nCoefPerRailCoord: Mm * J, nParams: 4 * Mm * J, phiAt, win, binom: full.binom };
}

module.exports = { createGeom, buildBasis, buildWindowBasis, makeEvaluator, evalSeg };
