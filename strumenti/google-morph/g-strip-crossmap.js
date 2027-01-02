'use strict';
process.env.G_QUIET = '1';
const C = require('./g-fast-check.js');
const { buildStripModel } = require('./g-strip-clean.js');

const N_SEC = +(process.argv[2] || 128), K1 = +(process.argv[3] || 18);
const m = buildStripModel({ N_SEC, K1 });
const chk = C.makeChecker(m.NB);

const N = 20000;
const badRanges = [];
let cur = null;
let maxNcross = 0, minArea = 1e9, maxArea = -1e9, minEdgeAll = 1e9, minEdgeBad = 1e9, minWidAll = 1e9;
const badTs = [];
for (let i = 1; i < N; i++) {
  const t = i / N;
  const poly = m.evalAtP(t, false);
  const r = chk.evalPoly(poly, { penalty: false });
  if (r.area < minArea) minArea = r.area;
  if (r.area > maxArea) maxArea = r.area;
  if (r.minEdge < minEdgeAll) minEdgeAll = r.minEdge;
  if (r.nCross > maxNcross) maxNcross = r.nCross;
  const bad = r.nCross > 0;
  if (bad) {
    badTs.push(t);
    if (r.minEdge < minEdgeBad) minEdgeBad = r.minEdge;
    if (!cur || cur.end < t - 2 / N) { cur = { start: t, end: t, maxCross: r.nCross }; badRanges.push(cur); }
    else { cur.end = t; if (r.nCross > cur.maxCross) cur.maxCross = r.nCross; }
  }
}
console.log(`N_SEC=${N_SEC} K1=${K1} NB=${m.NB} nBad=${badTs.length}/${N - 1} maxNcross=${maxNcross} areaRange=[${minArea.toFixed(1)},${maxArea.toFixed(1)}] minEdgeAll=${minEdgeAll.toFixed(3)} minEdgeBad=${minEdgeBad === 1e9 ? '-' : minEdgeBad.toFixed(3)}`);
for (const r of badRanges) {
  console.log(`  bad [${r.start.toFixed(4)}, ${r.end.toFixed(4)}] maxNcross=${r.maxCross}`);
}
