'use strict';
// Checker geometrico rapido per poligoni chiusi di NB vertici (flat Float64Array length 2*NB).
// Predicato di intersezione: incroci propri + tocchi non adiacenti + sovrapposizioni collineari.
// Distanze non locali calcolate con margini di bbox (nessuna sqrt nel caso generale).

function makeChecker(NB) {
    const XS = new Float64Array(NB), YS = new Float64Array(NB);
    const MNX = new Float64Array(NB), MXX = new Float64Array(NB), MNY = new Float64Array(NB), MXY = new Float64Array(NB);
    const EDX = new Float64Array(NB), EDY = new Float64Array(NB), L2 = new Float64Array(NB);

    // distanza al quadrato punto-segmento
    function ptSegD2(px, py, ax, ay, l2, dx, dy) {
        let t = l2 > 1e-24 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const qx = ax + t * dx - px, qy = ay + t * dy - py;
        return qx * qx + qy * qy;
    }

    function prepare(pts) {
        for (let i = 0; i < NB; i++) {
            const x = pts[2 * i], y = pts[2 * i + 1];
            XS[i] = x; YS[i] = y;
            const j = i + 1 === NB ? 0 : i + 1;
            const x2 = pts[2 * j], y2 = pts[2 * j + 1];
            MNX[i] = x < x2 ? x : x2; MXX[i] = x > x2 ? x : x2;
            MNY[i] = y < y2 ? y : y2; MXY[i] = y > y2 ? y : y2;
            const dx = x2 - x, dy = y2 - y;
            EDX[i] = dx; EDY[i] = dy; L2[i] = dx * dx + dy * dy;
        }
    }

    // Stesso identico predicato di nCross/minEdge con uscita anticipata (true = NON valido)
    function hasCross(pts, minEdgeLimit = 0.5) {
        prepare(pts);
        const mE2 = minEdgeLimit * minEdgeLimit;
        for (let i = 0; i < NB; i++) {
            if (L2[i] < mE2) return true;
            const j = i + 1 === NB ? 0 : i + 1;
            const j2 = j + 1 === NB ? 0 : j + 1;
            const bx = XS[j], by = YS[j];
            const ux = XS[i] - bx, uy = YS[i] - by, vx = XS[j2] - bx, vy = YS[j2] - by;
            const crossUV = ux * vy - uy * vx, dotUV = ux * vx + uy * vy;
            const lu2 = L2[i], lv2 = L2[j];
            if (lu2 >= 1e-18 && lv2 >= 1e-18 && dotUV > 0 && crossUV * crossUV < 1e-10 * lu2 * lv2) return true;
        }
        for (let i = 0; i < NB; i++) {
            const ax = XS[i], ay = YS[i], dx = EDX[i], dy = EDY[i];
            const bx = ax + dx, by = ay + dy;
            const nMin = i + 2, nMax = NB - (i === 0 ? 1 : 0);
            for (let j = nMin; j < nMax; j++) {
                const gap0 = j - i, wrap = NB - gap0, gap = gap0 < wrap ? gap0 : wrap;
                if (gap < 2) continue;
                if (MXX[j] < MNX[i] || MNX[j] > MXX[i] || MXY[j] < MNY[i] || MNY[j] > MXY[i]) continue;
                const cx = XS[j], cy = YS[j], d2x = EDX[j], d2y = EDY[j];
                const o1 = dx * (cy - ay) - dy * (cx - ax);
                const o2 = dx * (cy + d2y - ay) - dy * (cx + d2x - ax);
                if ((o1 > 0 && o2 > 0) || (o1 < 0 && o2 < 0)) continue;
                const o3 = d2x * (ay - cy) - d2y * (ax - cx);
                const o4 = d2x * (ay + dy - cy) - d2y * (ax + dx - cx);
                if ((o3 > 0 && o4 > 0) || (o3 < 0 && o4 < 0)) continue;
                if (o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0) return true;
                const ddx = cx + d2x, ddy = cy + d2y;
                if ((o1 === 0 && cx >= (ax < bx ? ax : bx) && cx <= (ax > bx ? ax : bx) && cy >= (ay < by ? ay : by) && cy <= (ay > by ? ay : by)) ||
                    (o2 === 0 && ddx >= (ax < bx ? ax : bx) && ddx <= (ax > bx ? ax : bx) && ddy >= (ay < by ? ay : by) && ddy <= (ay > by ? ay : by)) ||
                    (o3 === 0 && ax >= (cx < ddx ? cx : ddx) && ax <= (cx > ddx ? cx : ddx) && ay >= (cy < ddy ? cy : ddy) && ay <= (cy > ddy ? cy : ddy)) ||
                    (o4 === 0 && bx >= (cx < ddx ? cx : ddx) && bx <= (cx > ddx ? cx : ddx) && by >= (cy < ddy ? cy : ddy) && by <= (cy > ddy ? cy : ddy))) return true;
            }
        }
        return false;
    }

    // Restituisce statistiche complete e penalita'
    function evalPoly(pts, opts = {}) {
        const nlTarget = opts.nlTarget !== undefined ? opts.nlTarget : 4.0;
        const gapNL = opts.gapNL !== undefined ? opts.gapNL : 24;
        const gapNear = opts.gapNear !== undefined ? opts.gapNear : 14;
        const nlNearTarget = opts.nlNearTarget !== undefined ? opts.nlNearTarget : 1.0;
        const minEdge = opts.minEdge !== undefined ? opts.minEdge : 0.8;
        const doPenalty = opts.penalty !== false;

        prepare(pts);
        const mNL2 = nlTarget * nlTarget, mNear2 = nlNearTarget * nlNearTarget, mE2 = minEdge * minEdge;
        let nCross = 0, minEdge2 = 1e30, minNLd2 = 1e30, pen = 0;
        // pieghe piatte adjacenti sovrapposte
        for (let i = 0; i < NB; i++) {
            const j = i + 1 === NB ? 0 : i + 1;
            const j2 = j + 1 === NB ? 0 : j + 1;
            const bx = XS[j], by = YS[j];
            const ux = XS[i] - bx, uy = YS[i] - by, vx = XS[j2] - bx, vy = YS[j2] - by;
            const crossUV = ux * vy - uy * vx, dotUV = ux * vx + uy * vy;
            const lu2 = L2[i], lv2 = L2[j];
            if (lu2 < 1e-18 || lv2 < 1e-18) continue;
            if (dotUV > 0 && crossUV * crossUV < 1e-10 * lu2 * lv2) { nCross++; pen += 1e8; }
        }

        for (let i = 0; i < NB; i++) {
            const ax = XS[i], ay = YS[i], dx = EDX[i], dy = EDY[i], l2 = L2[i];
            if (l2 < minEdge2) minEdge2 = l2;
            if (doPenalty && l2 < mE2) pen += (mE2 - l2) * 2e4;
            const nMin = Math.max(i + 2, 0), nMax = NB - (i === 0 ? 1 : 0);
            for (let j = nMin; j < nMax; j++) {
                const gap0 = j - i, wrap = NB - gap0, gap = gap0 < wrap ? gap0 : wrap;
                if (gap < 2) continue;
                const margin = gap > gapNL ? nlTarget + 0.5 : (gap > gapNear ? nlNearTarget + 0.3 : 0);
                if (MXX[j] < MNX[i] - margin || MNX[j] > MXX[i] + margin || MXY[j] < MNY[i] - margin || MNY[j] > MXY[i] + margin) continue;

                const cx = XS[j], cy = YS[j], d2x = EDX[j], d2y = EDY[j], l22 = L2[j];
                const o1 = (dx) * (cy - ay) - (dy) * (cx - ax);
                const o2 = (dx) * (cy + d2y - ay) - (dy) * (cx + d2x - ax);
                const sepAB = (o1 > 0 && o2 > 0) || (o1 < 0 && o2 < 0);
                const o3 = d2x * (ay - cy) - d2y * (ax - cx);
                const o4 = d2x * (ay + dy - cy) - d2y * (ax + dx - cx);
                const sepCD = (o3 > 0 && o4 > 0) || (o3 < 0 && o4 < 0);
                let inter = false;
                if (!sepAB && !sepCD) {
                    if ((o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0)) {
                        inter = true;
                    } else {
                        const bx = ax + dx, by = ay + dy, ddx = cx + d2x, ddy = cy + d2y;
                        const onSeg = (px, py, x1, y1, x2, y2) => px >= (x1 < x2 ? x1 : x2) && px <= (x1 > x2 ? x1 : x2) && py >= (y1 < y2 ? y1 : y2) && py <= (y1 > y2 ? y1 : y2);
                        if ((o1 === 0 && onSeg(cx, cy, ax, ay, bx, by)) || (o2 === 0 && onSeg(ddx, ddy, ax, ay, bx, by)) || (o3 === 0 && onSeg(ax, ay, cx, cy, ddx, ddy)) || (o4 === 0 && onSeg(bx, by, cx, cy, ddx, ddy))) inter = true;
                    }
                }
                if (inter) {
                    nCross++;
                    if (doPenalty) pen += 1e8;
                    continue;
                }
                // distanza non locale
                const needDist = (gap > gapNL && doPenalty) || (gap > gapNear && doPenalty);
                if (!needDist && gap <= 8) {
                    // solo per minNL diagnostico se richiesto
                    if (opts.measureAll) {
                        // calcola dist2
                    } else continue;
                }
                if (!doPenalty && !opts.measureAll) continue;
                const d2a = ptSegD2(ax, ay, cx, cy, l22, d2x, d2y);
                const d2b = ptSegD2(ax + dx, ay + dy, cx, cy, l22, d2x, d2y);
                const d2c = ptSegD2(cx, cy, ax, ay, l2, dx, dy);
                const d2d = ptSegD2(cx + d2x, cy + d2y, ax, ay, l2, dx, dy);
                let d2 = d2a < d2b ? d2a : d2b;
                if (d2c < d2) d2 = d2c;
                if (d2d < d2) d2 = d2d;
                if (opts.measureAll && gap > gapNL && d2 < minNLd2) minNLd2 = d2;
                if (doPenalty) {
                    if (gap > gapNL && d2 < mNL2) pen += (mNL2 - d2) * 150;
                    else if (gap > gapNear && d2 < mNear2) pen += (mNear2 - d2) * 4000;
                }
            }
        }
        let area2 = 0;
        for (let i = 0; i < NB; i++) { const j = i + 1 === NB ? 0 : i + 1; area2 += XS[i] * YS[j] - XS[j] * YS[i]; }
        return {
            nCross,
            pen,
            area: area2 / 2,
            minEdge: Math.sqrt(minEdge2),
            minNL: minNLd2 < 1e29 ? Math.sqrt(minNLd2) : 99
        };
    }

    // Solo conteggio incroci (per verifica veloce) - identico criterio
    function countCross(pts) {
        return evalPoly(pts, { doPenalty: false, measureAll: false }).nCross;
    }

    // Penalita' continua di avvicinamento fra lati non adiacenti (campione ogni step vertici) + lunghezza minima lati
    function repelPen(pts, step = 3, minD = 5.0, minGap = 18, minEdgeT = 0.6) {
        prepare(pts);
        const m2 = minD * minD, me2 = minEdgeT * minEdgeT;
        let pen = 0;
        for (let i = 0; i < NB; i++) {
            if (L2[i] < me2) pen += (me2 - L2[i]) * 2000;
        }
        for (let i = 0; i < NB; i += step) {
            const ax = XS[i], ay = YS[i], dx = EDX[i], dy = EDY[i], l2 = L2[i];
            const bx = ax + dx, by = ay + dy;
            for (let j = i + minGap; j < NB; j += step) {
                if (NB - (j - i) < minGap) continue; // circolare
                if (MXX[j] < MNX[i] - minD || MNX[j] > MXX[i] + minD || MXY[j] < MNY[i] - minD || MNY[j] > MXY[i] + minD) continue;
                const cx = XS[j], cy = YS[j], d2x = EDX[j], d2y = EDY[j], l22 = L2[j];
                const da = ptSegD2(ax, ay, cx, cy, l22, d2x, d2y);
                const db = ptSegD2(bx, by, cx, cy, l22, d2x, d2y);
                const dc = ptSegD2(cx, cy, ax, ay, l2, dx, dy);
                const dd = ptSegD2(cx + d2x, cy + d2y, ax, ay, l2, dx, dy);
                let q = da < db ? da : db;
                if (dc < q) q = dc;
                if (dd < q) q = dd;
                if (q < m2) pen += (m2 - q) * (m2 - q) * 0.5;
            }
        }
        return pen;
    }

    return { evalPoly, countCross, hasCross, repelPen, prepare, ptSegD2 };
}

module.exports = { makeChecker };

if (require.main === module) {
    // Test equivalenza con forza bruta su poligoni casuali
    const NB = 142;
    const C = makeChecker(NB);
    function brute(pts) {
        let cnt = 0;
        for (let i = 0; i < NB; i++) {
            const ax = pts[2 * i], ay = pts[2 * i + 1], bx = pts[2 * ((i + 1) % NB)], by = pts[2 * ((i + 1) % NB) + 1];
            for (let j = i + 2; j < NB; j++) {
                if (i === 0 && j === NB - 1) continue;
                const cx = pts[2 * j], cy = pts[2 * j + 1], dx = pts[2 * ((j + 1) % NB)], dy = pts[2 * ((j + 1) % NB) + 1];
                const o1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), o2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
                const o3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), o4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
                if (o1 * o2 < 0 && o3 * o4 < 0) cnt++;
                else if (o1 * o2 <= 0 && o3 * o4 <= 0) {
                    const on = (px, py, x1, y1, x2, y2) => px >= Math.min(x1, x2) && px <= Math.max(x1, x2) && py >= Math.min(y1, y2) && py <= Math.max(y1, y2);
                    if ((o1 === 0 && on(cx, cy, ax, ay, bx, by)) || (o2 === 0 && on(dx, dy, ax, ay, bx, by)) || (o3 === 0 && on(ax, ay, cx, cy, dx, dy)) || (o4 === 0 && on(bx, by, cx, cy, dx, dy))) cnt++;
                }
            }
        }
        return cnt;
    }
    let mism = 0;
    const t0 = Date.now();
    for (let t = 0; t < 500; t++) {
        const pts = new Float64Array(2 * NB);
        const phase = Math.random() * 6.28;
        for (let i = 0; i < NB; i++) {
            const a = phase + i / NB * 6.283 + (t % 3 === 0 ? (Math.random() - 0.5) * 0.9 : 0);
            const r = 30 + 18 * Math.sin(3 * a + t) + (Math.random() - 0.5) * (t % 5 === 0 ? 45 : 8);
            pts[2 * i] = 50 + r * Math.cos(a);
            pts[2 * i + 1] = 50 + r * Math.sin(a);
        }
        const b = brute(pts);
        const c = C.evalPoly(pts, { doPenalty: false }).nCross;
        if (b !== c) { mism++; if (mism < 5) console.log(`mismatch t=${t}: brute=${b} fast=${c}`); }
    }
    // benchmark velocita'
    const pts = new Float64Array(2 * NB);
    for (let i = 0; i < NB; i++) { pts[2 * i] = 40 + 20 * Math.cos(i * 0.04); pts[2 * i + 1] = 40 + 20 * Math.sin(i * 0.04); }
    const tb = Date.now();
    for (let k = 0; k < 20000; k++) C.evalPoly(pts, { doPenalty: true });
    console.log(`mismatches=${mism}/500, 20000 evalPoly in ${Date.now() - tb} ms`);
}
