'use strict';
const fs = require('fs');
const G = require('./g-exact-geom.js');
const C = require('./g-fast-check.js');
const checker = C.makeChecker(264);

const ss = G.ss;
const cubicAt = G.cubicAt;
const lerp = (a, b, t) => a + (b - a) * t;
const lerpPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

const O = [35.29, 41.41], A = [35.29, 32], B = [67, 32], H = [58.9, 9.96], I = [52.26, 16.6], N = [57.78, 41.4];
const T0 = [35.29, 8], T1 = [67, 8], T2 = [67, 68], T3 = [58, 68], T4 = [58, 18], T5 = [35.29, 18];

function sampleCubics(segs, perSeg) {
    const pts = [];
    for (const s of segs) {
        for (let k = 0; k < perSeg; k++) pts.push(cubicAt(s, k / perSeg));
    }
    pts.push(segs[segs.length - 1].p3.slice());
    return pts;
}

function buildRailTable(segs, perSeg) {
    const pts = sampleCubics(segs, perSeg);
    const n = pts.length;
    const cum = new Float64Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const total = cum[n - 1];
    // angolo tangente svolto (unwrap continuo)
    const th = new Float64Array(n);
    const ang = i0 => Math.atan2(pts[i0][1] - pts[Math.max(0, i0 - 1)][1], pts[i0][0] - pts[Math.max(0, i0 - 1)][0]);
    let prev = ang(1);
    th[0] = prev;
    for (let i = 1; i < n; i++) {
        let a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
        if (i === n - 1) a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
        let d = a - prev;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        prev = prev + d;
        th[i] = prev;
    }
    // monotonizza leggermente th per ricerca binaria (se ci sono micro-nonmonotonie)
    for (let i = 1; i < n; i++) if (th[i] < th[i - 1]) th[i] = th[i - 1];
    return { pts, cum, total, th, n };
}

function pointAtArcFrac(tab, f) {
    f = Math.max(0, Math.min(1, f));
    const target = f * tab.total;
    let lo = 0, hi = tab.n - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (tab.cum[mid] < target) lo = mid; else hi = mid; }
    const segL = tab.cum[hi] - tab.cum[lo] || 1;
    const lam = (target - tab.cum[lo]) / segL;
    return lerpPt(tab.pts[lo], tab.pts[hi], lam);
}

function fracAtAngle(tab, theta) {
    if (theta <= tab.th[0]) return 0;
    if (theta >= tab.th[tab.n - 1]) return 1;
    let lo = 0, hi = tab.n - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (tab.th[mid] < theta) lo = mid; else hi = mid; }
    const a = tab.th[hi] - tab.th[lo] || 1;
    const lam = (theta - tab.th[lo]) / a;
    const s = lerp(tab.cum[lo], tab.cum[hi], lam);
    return s / tab.total;
}

const outerTab = buildRailTable(ss.slice(2, 8), 3000);
const innerSegsFwd = ss.slice(9, 14).map(s => ({ type: s.type, p0: s.p3, c1: s.c2, c2: s.c1, p3: s.p0 })).reverse();
const innerTab = buildRailTable(innerSegsFwd, 3000);

// Costruisce il modello per dati parametri di layout
function buildStripModel(opts = {}) {
    const N_SEC = opts.N_SEC || 128;         // intervalli di sezione: N_SEC+1 punti per binario
    const K1 = opts.K1 || 18;                // indice della sezione N—B (fine dritto)
    const s1 = K1 / N_SEC;
    const NB = 3 + (N_SEC + 1) + 3 + (N_SEC + 1); // 264 per N_SEC=128

    // Mappa phi(s_out) monotona tramite ancore di angolo di tangente
    const deg = Math.PI / 180;
    const anchorsDeg = opts.anchorsDeg || [110, 140, 170, 200, 230, 260, 290, 320, 350, 380, 397];
    const pairs = [[0, 0]];
    for (const ad of anchorsDeg) {
        const so = fracAtAngle(outerTab, ad * deg), si = fracAtAngle(innerTab, ad * deg);
        if (so > pairs[pairs.length - 1][0] + 1e-6 && si > pairs[pairs.length - 1][1] + 1e-6 && so < 0.999 && si < 0.999) pairs.push([so, si]);
    }
    pairs.push([1, 1]);
    function phi(x) {
        if (x <= 0) return 0; if (x >= 1) return 1;
        for (let i = 0; i < pairs.length - 1; i++) {
            const [x0, y0] = pairs[i], [x1, y1] = pairs[i + 1];
            if (x >= x0 && x <= x1) return lerp(y0, y1, (x - x0) / (x1 - x0 || 1));
        }
        return x;
    }

    // Funzioni bordo sorgente/target in funzione di k sezione (0..N_SEC)
    function srcOuterAtS(s) {
        if (s <= s1) return lerpPt(A, B, s / s1);
        const u = (s - s1) / (1 - s1);
        return pointAtArcFrac(outerTab, u);
    }
    function srcInnerAtS(s) {
        if (s <= s1) return lerpPt(O, N, s / s1);
        const u = (s - s1) / (1 - s1);
        return pointAtArcFrac(innerTab, phi(u));
    }
    function tgtOuterAtS(s) {
        if (s <= s1) return lerpPt(T0, T1, s / s1);
        const mu = (s - s1) / (1 - s1);
        return lerpPt(T1, T2, mu);
    }
    function tgtInnerAtS(s) {
        if (s <= s1) return lerpPt(T5, T4, s / s1);
        const mu = (s - s1) / (1 - s1);
        return lerpPt(T4, T3, mu);
    }

    // Costruisce tabelle discrete su griglia uniforme nei due tratti [0,s1] e [s1,1] (s1 nodo esatto di griglia)
    const G1 = K1 * 40, G2 = (N_SEC - K1) * 40; // s passo = 1/(N_SEC*40)
    const NG = G1 + G2;
    const sGrid = new Float64Array(NG + 1);
    for (let j = 0; j <= NG; j++) sGrid[j] = j < G1 ? (j / G1) * s1 : s1 + ((j - G1) / G2) * (1 - s1);
    sGrid[G1] = s1; sGrid[NG] = 1;

    const Ms = new Array(NG + 1), Mt = new Array(NG + 1);
    const PsO_s = new Array(NG + 1), PsI_s = new Array(NG + 1), PtO_s = new Array(NG + 1), PtI_s = new Array(NG + 1);
    for (let j = 0; j <= NG; j++) {
        const s = sGrid[j];
        PsO_s[j] = srcOuterAtS(s); PsI_s[j] = srcInnerAtS(s);
        PtO_s[j] = tgtOuterAtS(s); PtI_s[j] = tgtInnerAtS(s);
        Ms[j] = [0.5 * (PsO_s[j][0] + PsI_s[j][0]), 0.5 * (PsO_s[j][1] + PsI_s[j][1])];
        Mt[j] = [0.5 * (PtO_s[j][0] + PtI_s[j][0]), 0.5 * (PtO_s[j][1] + PtI_s[j][1])];
    }
    // Velocita' L = |dM/ds| e angolo tangente th (unwrap) calcolati su micro-passi centrali
    function derivFields(M) {
        const L = new Float64Array(NG + 1), th = new Float64Array(NG + 1);
        let prev = 0;
        for (let j = 0; j <= NG; j++) {
            const a = Math.max(0, j - 1), b = Math.min(NG, j + 1);
            const dx = M[b][0] - M[a][0], dy = M[b][1] - M[a][1];
            const ds = sGrid[b] - sGrid[a] || 1e-9;
            L[j] = Math.hypot(dx, dy) / ds;
            let t = Math.atan2(dy, dx);
            if (j === 0) prev = t;
            else { let d = t - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; t = prev + d; }
            prev = t; th[j] = t;
        }
        return { L, th };
    }
    const fS = derivFields(Ms), fT = derivFields(Mt);
    // Allinea ramo angolare target a quello sorgente: th_t inizia vicino a th_s(0) (stesso ~0) e sale a +pi/2
    // Integrale cumulato del vettore velocita' (L*cos th, L*sin th) rispetto a s, con trapezi:
    function cumIntegral(L, th) {
        const cx = new Float64Array(NG + 1), cy = new Float64Array(NG + 1);
        for (let j = 1; j <= NG; j++) {
            const ds = sGrid[j] - sGrid[j - 1];
            const vx0 = L[j - 1] * Math.cos(th[j - 1]), vy0 = L[j - 1] * Math.sin(th[j - 1]);
            const vx1 = L[j] * Math.cos(th[j]), vy1 = L[j] * Math.sin(th[j]);
            cx[j] = cx[j - 1] + 0.5 * (vx0 + vx1) * ds;
            cy[j] = cy[j - 1] + 0.5 * (vy0 + vy1) * ds;
        }
        return { cx, cy };
    }
    const intS = cumIntegral(fS.L, fS.th);
    const intT = cumIntegral(fT.L, fT.th);

    // Dati sezione per indice j della griglia: w e alpha_U (angolo di W = Pout - Pin, unwrap continuo)
    function wAlphaArrays(PO, PI) {
        const w = new Float64Array(NG + 1), al = new Float64Array(NG + 1);
        let prev = 0;
        for (let j = 0; j <= NG; j++) {
            const dx = PO[j][0] - PI[j][0], dy = PO[j][1] - PI[j][1];
            w[j] = Math.hypot(dx, dy);
            let a = Math.atan2(dy, dx);
            if (j === 0) prev = a; else { let d = a - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a = prev + d; }
            prev = a; al[j] = a;
        }
        return { w, al };
    }
    const wsA = wAlphaArrays(PsO_s, PsI_s), wtA = wAlphaArrays(PtO_s, PtI_s);

    const S0s = Ms[0], S1s = Ms[NG], S0t = Mt[0], S1t = Mt[NG];
    const NBout = 2 * N_SEC + 8;
    const cx = new Float64Array(NG + 1), cy = new Float64Array(NG + 1);
    const pinX = new Float64Array(NG + 1), pinY = new Float64Array(NG + 1), poutX = new Float64Array(NG + 1), poutY = new Float64Array(NG + 1);

    function evalAtP(p, fixed = false) {
        const S0x = lerp(S0s[0], S0t[0], p), S0y = lerp(S0s[1], S0t[1], p);
        const S1x = lerp(S1s[0], S1t[0], p), S1y = lerp(S1s[1], S1t[1], p);
        for (let j = 1; j <= NG; j++) {
            const ds = sGrid[j] - sGrid[j - 1];
            const th0 = (1 - p) * fS.th[j - 1] + p * fT.th[j - 1], th1 = (1 - p) * fS.th[j] + p * fT.th[j];
            const L0 = (1 - p) * fS.L[j - 1] + p * fT.L[j - 1], L1 = (1 - p) * fS.L[j] + p * fT.L[j];
            cx[j] = cx[j - 1] + 0.5 * (L0 * Math.cos(th0) + L1 * Math.cos(th1)) * ds;
            cy[j] = cy[j - 1] + 0.5 * (L0 * Math.sin(th0) + L1 * Math.sin(th1)) * ds;
        }
        const corrX = S1x - (S0x + cx[NG]), corrY = S1y - (S0y + cy[NG]);
        for (let j = 0; j <= NG; j++) {
            const s = sGrid[j];
            const Sx = S0x + cx[j] + s * corrX, Sy = S0y + cy[j] + s * corrY;
            const w = (1 - p) * wsA.w[j] + p * wtA.w[j];
            const al = (1 - p) * wsA.al[j] + p * wtA.al[j];
            const ux = Math.cos(al), uy = Math.sin(al);
            const hw = 0.5 * w;
            pinX[j] = Sx - hw * ux; pinY[j] = Sy - hw * uy;
            poutX[j] = Sx + hw * ux; poutY[j] = Sy + hw * uy;
        }
        const res = new Float64Array(2 * NBout);
        let q = 0;
        const put = (x, y) => {
            if (fixed) { x = Math.round(x * 100) / 100; y = Math.round(y * 100) / 100; }
            res[2 * q] = x; res[2 * q + 1] = y; q++;
        };
        put(pinX[0], pinY[0]);
        for (let m = 1; m <= 3; m++) {
            put(lerp(lerp(O[0], A[0], m / 4), lerp(T5[0], T0[0], m / 4), p),
                lerp(lerp(O[1], A[1], m / 4), lerp(T5[1], T0[1], m / 4), p));
        }
        for (let k = 0; k <= N_SEC; k++) { const j = k * 40; put(poutX[j], poutY[j]); }
        for (let m = 1; m <= 3; m++) {
            put(lerp(lerp(H[0], I[0], m / 4), lerp(T2[0], T3[0], m / 4), p),
                lerp(lerp(H[1], I[1], m / 4), lerp(T2[1], T3[1], m / 4), p));
        }
        for (let k = N_SEC; k >= 1; k--) { const j = k * 40; put(pinX[j], pinY[j]); }
        return res;
    }

    function evalRailsAtP(p, outPinX, outPinY, outPoutX, outPoutY) {
        const S0x = lerp(S0s[0], S0t[0], p), S0y = lerp(S0s[1], S0t[1], p);
        const S1x = lerp(S1s[0], S1t[0], p), S1y = lerp(S1s[1], S1t[1], p);
        for (let j = 1; j <= NG; j++) {
            const ds = sGrid[j] - sGrid[j - 1];
            const th0 = (1 - p) * fS.th[j - 1] + p * fT.th[j - 1], th1 = (1 - p) * fS.th[j] + p * fT.th[j];
            const L0 = (1 - p) * fS.L[j - 1] + p * fT.L[j - 1], L1 = (1 - p) * fS.L[j] + p * fT.L[j];
            cx[j] = cx[j - 1] + 0.5 * (L0 * Math.cos(th0) + L1 * Math.cos(th1)) * ds;
            cy[j] = cy[j - 1] + 0.5 * (L0 * Math.sin(th0) + L1 * Math.sin(th1)) * ds;
        }
        const corrX = S1x - (S0x + cx[NG]), corrY = S1y - (S0y + cy[NG]);
        for (let k = 0; k <= N_SEC; k++) {
            const j = k * 40;
            const Sx = S0x + cx[j] + sGrid[j] * corrX, Sy = S0y + cy[j] + sGrid[j] * corrY;
            const w = (1 - p) * wsA.w[j] + p * wtA.w[j];
            const al = (1 - p) * wsA.al[j] + p * wtA.al[j];
            const hw = 0.5 * w;
            outPinX[k] = Sx - hw * Math.cos(al); outPinY[k] = Sy - hw * Math.sin(al);
            outPoutX[k] = Sx + hw * Math.cos(al); outPoutY[k] = Sy + hw * Math.sin(al);
        }
    }

    return { evalAtP, evalRailsAtP, NB: NBout, N_SEC, s1, K1, outerTab, innerTab, phi, _f: { sGrid, fS, fT, wsA, wtA, Ms, Mt, NG } };
}

module.exports = { buildStripModel };

if (require.main === module) {
    const N_SEC = +(process.argv[2] || 128), K1 = +(process.argv[3] || 18);
    const m = buildStripModel({ N_SEC, K1 });
    const C2 = C.makeChecker(m.NB);
    const roundCopy = raw => { const r = new Float64Array(raw.length); for (let i = 0; i < r.length; i++) r[i] = Math.round(raw[i] * 100) / 100; return r; };
    const p0 = m.evalAtP(0, true), p1 = m.evalAtP(1, true);
    console.log('NB', m.NB, 'eval len', p0.length / 2);
    console.log('p=0 cross:', C2.evalPoly(p0, { penalty: false }).nCross, 'minE:', C2.evalPoly(p0, { penalty: false }).minEdge.toFixed(3), 'area:', C2.evalPoly(p0, { penalty: false }).area.toFixed(2), 'hasCross(0.5):', C2.hasCross(p0, 0.5));
    console.log('p=1 cross:', C2.evalPoly(p1, { penalty: false }).nCross, 'minE:', C2.evalPoly(p1, { penalty: false }).minEdge.toFixed(3), 'area:', C2.evalPoly(p1, { penalty: false }).area.toFixed(2), 'hasCross(0.5):', C2.hasCross(p1, 0.5));
    const N = 20000;
    let bad = 0, badFixed = 0, minE = Infinity, firstBad = null, worst = [];
    for (let i = 1; i < N; i++) {
        const t = i / N;
        const raw = m.evalAtP(t, false), fx = roundCopy(raw);
        const e = C2.evalPoly(raw, { penalty: false }).minEdge;
        if (e < minE) minE = e;
        if (C2.hasCross(raw, 0.5)) { bad++; if (!firstBad) firstBad = t; }
        if (C2.hasCross(fx, 0.5)) { badFixed++; if (worst.length < 20) worst.push(+t.toFixed(4)); }
    }
    console.log(`DENSE (N=${N}): bad=${bad} badFixed=${badFixed} minE=${minE.toFixed(4)} firstBad=${firstBad} badFixedTs=${JSON.stringify(worst)}`);
}
