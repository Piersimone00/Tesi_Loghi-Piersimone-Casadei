'use strict';
process.env.G_QUIET = '1';
const { buildStripModel } = require('./g-strip-clean.js');

const N_SEC = +(process.argv[2] || 128), K1 = +(process.argv[3] || 18);
const m = buildStripModel({ N_SEC, K1 });
const NB = m.NB;

function label(v) {
  // layout: 0: pin[0]; 1..3 cap0; 4..4+N_SEC: pout[k] k=0..N_SEC; b0=5+N_SEC..7+N_SEC: cap1; bP=8+N_SEC..: pin[k] k=N_SEC-i
  if (v === 0) return 'pin0';
  if (v >= 1 && v <= 3) return 'cap0_' + v;
  if (v >= 4 && v <= 4 + N_SEC) return 'pout[' + (v - 4) + ']';
  if (v >= 5 + N_SEC && v <= 7 + N_SEC) return 'cap1_' + (v - (4 + N_SEC));
  const i = v - (8 + N_SEC);
  return 'pin[' + (N_SEC - i) + ']';
}

function properCrosses(poly) {
  const n = poly.length / 2;
  const out = [];
  function cross(ax, ay, bx, by, cx, cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }
  function segProper(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1 = cross(ax, ay, bx, by, cx, cy), d2 = cross(ax, ay, bx, by, dx, dy);
    const d3 = cross(cx, cy, dx, dy, ax, ay), d4 = cross(cx, cy, dx, dy, bx, by);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    for (let j = i + 1; j < n; j++) {
      const j2 = (j + 1) % n;
      if (i === j || i2 === j || j2 === i) continue;
      if (i === 0 && j2 === 0 || j === 0 && i2 === 0) continue;
      if (segProper(poly[2 * i], poly[2 * i + 1], poly[2 * i2], poly[2 * i2 + 1], poly[2 * j], poly[2 * j + 1], poly[2 * j2], poly[2 * j2 + 1])) {
        out.push(label(i) + ' x ' + label(j));
      }
    }
  }
  return out;
}

for (const t of [0.131, 0.132, 0.133, 0.136, 0.14, 0.15, 0.16, 0.18, 0.2, 0.22, 0.25, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.39, 0.393, 0.394, 0.395, 0.40]) {
  const poly = m.evalAtP(t, false);
  const cr = properCrosses(poly);
  console.log(`t=${t.toFixed(3)} nProper=${cr.length}: ${cr.slice(0, 6).join(' | ')}`);
}

function ascii(ts) {
  const W = 38, H = 20, xmin = -12, xmax = 88, ymin = -10, ymax = 80;
  for (const t of ts) {
    const poly = m.evalAtP(t, false);
    const grid = Array.from({ length: H }, () => new Array(W).fill(' '));
    // point-in-poly scanline via sample center
    for (let r = 0; r < H; r++) {
      const ym = ymin + (ymax - ymin) * ((r + 0.5) / H);
      for (let c = 0; c < W; c++) {
        const xm = xmin + (xmax - xmin) * ((c + 0.5) / W);
        let inside = false;
        const n = poly.length / 2;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = poly[2 * i], yi = poly[2 * i + 1], xj = poly[2 * j], yj = poly[2 * j + 1];
          if ((yi > ym) !== (yj > ym) && xm < (xj - xi) * (ym - yi) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) grid[r][c] = '#';
      }
    }
    console.log(`--- t=${t} ---`);
    for (let r = 0; r < H; r++) console.log(grid[r].join(''));
  }
}
ascii([0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45]);
