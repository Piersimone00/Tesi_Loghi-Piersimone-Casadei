function parsePath(d) {
    const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
    let i = 0;
    const segs = [];
    let cx = 0, cy = 0, startX = 0, startY = 0, cmd = null;
    while (i < tokens.length) {
        if (/[a-zA-Z]/.test(tokens[i])) { cmd = tokens[i]; i++; }
        const rel = cmd === cmd.toLowerCase();
        const C = cmd.toUpperCase();
        if (C === 'M') {
            const x = parseFloat(tokens[i++]), y = parseFloat(tokens[i++]);
            cx = rel ? cx + x : x; cy = rel ? cy + y : y;
            startX = cx; startY = cy;
            cmd = rel ? 'l' : 'L';
        } else if (C === 'L') {
            const x = parseFloat(tokens[i++]), y = parseFloat(tokens[i++]);
            const nx = rel ? cx + x : x, ny = rel ? cy + y : y;
            segs.push({ type: 'L', p0: [cx, cy], c1: [cx + (nx - cx) / 3, cy + (ny - cy) / 3], c2: [cx + 2 * (nx - cx) / 3, cy + 2 * (ny - cy) / 3], p3: [nx, ny] });
            cx = nx; cy = ny;
        } else if (C === 'H') {
            const x = parseFloat(tokens[i++]);
            const nx = rel ? cx + x : x;
            segs.push({ type: 'L', p0: [cx, cy], c1: [cx + (nx - cx) / 3, cy], c2: [cx + 2 * (nx - cx) / 3, cy], p3: [nx, cy] });
            cx = nx;
        } else if (C === 'V') {
            const y = parseFloat(tokens[i++]);
            const ny = rel ? cy + y : y;
            segs.push({ type: 'L', p0: [cx, cy], c1: [cx, cy + (ny - cy) / 3], c2: [cx, cy + 2 * (ny - cy) / 3], p3: [cx, ny] });
            cy = ny;
        } else if (C === 'C') {
            const x1 = parseFloat(tokens[i++]), y1 = parseFloat(tokens[i++]);
            const x2 = parseFloat(tokens[i++]), y2 = parseFloat(tokens[i++]);
            const x = parseFloat(tokens[i++]), y = parseFloat(tokens[i++]);
            const c1 = rel ? [cx + x1, cy + y1] : [x1, y1];
            const c2 = rel ? [cx + x2, cy + y2] : [x2, y2];
            const p3 = rel ? [cx + x, cy + y] : [x, y];
            segs.push({ type: 'C', p0: [cx, cy], c1, c2, p3 });
            cx = p3[0]; cy = p3[1];
        } else if (C === 'Z') {
            if (Math.hypot(startX - cx, startY - cy) > 1e-9) {
                segs.push({ type: 'L', p0: [cx, cy], c1: [cx + (startX - cx) / 3, cy + (startY - cy) / 3], c2: [cx + 2 * (startX - cx) / 3, cy + 2 * (startY - cy) / 3], p3: [startX, startY] });
            }
            cx = startX; cy = startY;
        } else throw new Error('Unsupported cmd ' + cmd);
    }
    return segs;
}

function cubicAt(s, t) {
    const mt = 1 - t;
    const a = mt * mt * mt, b = 3 * mt * mt * t, c = 3 * mt * t * t, d = t * t * t;
    return [
        a * s.p0[0] + b * s.c1[0] + c * s.c2[0] + d * s.p3[0],
        a * s.p0[1] + b * s.c1[1] + c * s.c2[1] + d * s.p3[1]
    ];
}

function polyArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
    return a / 2;
}

function sampleSegs(segs, per = 60) {
    const pts = [];
    for (const s of segs) for (let k = 0; k < per; k++) pts.push(cubicAt(s, k / per));
    return pts;
}

const sourceD = 'M35.29 41.41V32H67c.31 1.64.47 3.58.47 5.68 0 7.06-1.93 15.79-8.15 22.01-6.05 6.3-13.78 9.66-24.02 9.66C16.32 69.35.36 53.89.36 34.91.36 15.93 16.32.47 35.3.47c10.5 0 17.98 4.12 23.6 9.49l-6.64 6.64c-4.03-3.78-9.49-6.72-16.97-6.72-13.86 0-24.7 11.17-24.7 25.03 0 13.86 10.84 25.03 24.7 25.03 8.99 0 14.11-3.61 17.39-6.89 2.66-2.66 4.41-6.46 5.1-11.65l-22.49.01z';
const targetD = 'M58 68 H67 V8 H35.29 V18 H58 Z';
const ss = parsePath(sourceD), ts = parsePath(targetD);

if (!process.env.G_QUIET) {
    console.log('SOURCE segments:');
    ss.forEach((s, i) => console.log(i, s.type, 'p0=', s.p0.map(v => +v.toFixed(2)), 'c1=', s.c1.map(v => +v.toFixed(2)), 'c2=', s.c2.map(v => +v.toFixed(2)), 'p3=', s.p3.map(v => +v.toFixed(2))));
    console.log('TARGET segments:');
    ts.forEach((s, i) => console.log(i, s.type, 'p0=', s.p0, 'p3=', s.p3));
    console.log('area src=', polyArea(sampleSegs(ss, 200)).toFixed(2), 'area tgt=', polyArea(sampleSegs(ts, 50)).toFixed(2));
}

module.exports = { parsePath, cubicAt, sourceD, targetD, ss, ts, polyArea, sampleSegs };
