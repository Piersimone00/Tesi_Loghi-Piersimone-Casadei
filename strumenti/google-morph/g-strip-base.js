'use strict';
const { buildStripModel } = require('./g-strip-clean.js');

function createStripBase(K, K1, pGridN = 2001) {
  const model = buildStripModel({ N_SEC: K, K1 });
  const n = K + 1;
  const pinXT = new Float64Array(pGridN * n), pinYT = new Float64Array(pGridN * n);
  const poutXT = new Float64Array(pGridN * n), poutYT = new Float64Array(pGridN * n);
  const px = new Float64Array(n), py = new Float64Array(n), qx = new Float64Array(n), qy = new Float64Array(n);
  for (let g = 0; g < pGridN; g++) {
    const p = g / (pGridN - 1);
    model.evalRailsAtP(p, px, py, qx, qy);
    for (let k = 0; k < n; k++) {
      const idx = g * n + k;
      pinXT[idx] = px[k]; pinYT[idx] = py[k]; poutXT[idx] = qx[k]; poutYT[idx] = qy[k];
    }
  }
  // stima errore di interpolazione lineare in p sulla griglia (seconda differenza / 8)
  let maxLerpErr = 0;
  for (let g = 1; g < pGridN - 1; g++) {
    for (let k = 0; k < n; k++) {
      const i0 = (g - 1) * n + k, i1 = g * n + k, i2 = (g + 1) * n + k;
      const ex = Math.abs(pinXT[i0] - 2 * pinXT[i1] + pinXT[i2]) * 0.25;
      const ey = Math.abs(pinYT[i0] - 2 * pinYT[i1] + pinYT[i2]) * 0.25;
      const fx = Math.abs(poutXT[i0] - 2 * poutXT[i1] + poutXT[i2]) * 0.25;
      const fy = Math.abs(poutYT[i0] - 2 * poutYT[i1] + poutYT[i2]) * 0.25;
      const m = Math.max(ex, ey, fx, fy);
      if (m > maxLerpErr) maxLerpErr = m;
    }
  }

  function baseFill(p, pinX, pinY, poutX, poutY) {
    const fp = Math.max(0, Math.min(1, p)) * (pGridN - 1);
    let g = Math.floor(fp);
    if (g >= pGridN - 1) g = pGridN - 2;
    const lam = fp - g;
    const b0 = g * n, b1 = (g + 1) * n;
    for (let k = 0; k < n; k++) {
      pinX[k] = pinXT[b0 + k] + (pinXT[b1 + k] - pinXT[b0 + k]) * lam;
      pinY[k] = pinYT[b0 + k] + (pinYT[b1 + k] - pinYT[b0 + k]) * lam;
      poutX[k] = poutXT[b0 + k] + (poutXT[b1 + k] - poutXT[b0 + k]) * lam;
      poutY[k] = poutYT[b0 + k] + (poutYT[b1 + k] - poutYT[b0 + k]) * lam;
    }
  }
  return { baseFill, maxLerpErr, model };
}

module.exports = { createStripBase };
