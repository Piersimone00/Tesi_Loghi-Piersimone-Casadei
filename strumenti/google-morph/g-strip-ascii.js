'use strict';
const M = require('./g-strip-clean.js');
const model = M.buildStripModel({ N_SEC: +(process.argv[3] || 128), K1: +(process.argv[4] || 18) });
const NB = model.NB;

function asciiPanel(flat, W, H, xmin = -20, xmax = 90, ymin = -15, ymax = 85) {
    const rows = [];
    for (let r = 0; r < H; r++) {
        const ym = ymin + (ymax - ymin) * ((r + 0.5) / H);
        const hits = [];
        for (let i = 0; i < NB; i++) {
            const j = (i + 1) % NB;
            const ax = flat[2 * i], ay = flat[2 * i + 1], bx = flat[2 * j], by = flat[2 * j + 1];
            if ((ay <= ym && by > ym) || (by <= ym && ay > ym)) hits.push(ax + (ym - ay) * (bx - ax) / (by - ay));
        }
        hits.sort((p, q) => p - q);
        const line = new Array(W).fill(' ');
        for (let h = 0; h + 1 < hits.length; h += 2) {
            const c0 = Math.max(0, Math.ceil((hits[h] - xmin) / (xmax - xmin) * W - 0.5));
            const c1 = Math.min(W - 1, Math.floor((hits[h + 1] - xmin) / (xmax - xmin) * W - 0.5));
            for (let c = c0; c <= c1; c++) line[c] = '#';
        }
        rows.push(line.join(''));
    }
    return rows;
}

const ts = (process.argv[2] || '0,0.05,0.1,0.13,0.2,0.3,0.5,0.7,0.85,0.95,0.98,1').split(',').map(Number);
for (let i = 0; i < ts.length; i += 4) {
    const ch = ts.slice(i, i + 4);
    const panels = ch.map(t => asciiPanel(model.evalAtP(t, false), 30, 18));
    console.log(ch.map(t => ('t=' + t).padEnd(32)).join(''));
    for (let r = 0; r < 18; r++) console.log(panels.map(p => p[r]).join('  '));
    console.log('');
}
