// Glass panel check for showcase hoods: rectangular pane, simply supported on four edges (bottom edge in the ring, the
// other edges bonded glass to glass), out-of-plane patch, line and uniform loads. Kirchhoff plate by finite differences,
// Marcus split for simply supported edges: lap(M) = -q, lap(w) = -M/D, M = 0 and w = 0 on every edge.
// Laminate: plies share the load by stiffness with no shear transfer through the interlayer (omega = 0, conservative),
// so each ply is solved alone with its share of the load. Design strength to EN 16612:2019:
//   f_gd = ke kmod ksp f_gk / gM,A,  kmod = 0.663 t^(-1/16) (t in hours)
// Usage: import { panel, kmod, fgd } from "./showcase_glass.mjs"
export const kmod = hours => Math.min(1, 0.663 * Math.pow(hours, -1 / 16));
export const fgd = (k, { fgk = 45, gM = 1.8, ksp = 1.0, ke = 1.0 } = {}) => ke * k * ksp * fgk / gM;

// a: width (x), b: height (y), mm. plies: [t1, t2, ...] mm. loads: [{type:'patch', x, y, w, h, P} (N),
// {type:'line', y, q} (N/mm across the full width at height y), {type:'uniform', q} (N/mm2)]. Returns per-ply peak
// principal stress (MPa), deflection (mm), and edge line reactions (N/mm) on each edge.
export function panel({ a, b, plies, loads, E = 70000, nu = 0.22, h = 10 }) {
  const nx = Math.round(a / h), ny = Math.round(b / h), dx = a / nx, dy = b / ny;
  const idx = (i, j) => j * (nx + 1) + i, n = (nx + 1) * (ny + 1);
  const q = new Float64Array(n);
  const cell = dx * dy;
  for (const L of loads) {
    if (L.type === 'uniform') for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) q[idx(i, j)] += L.q;
    if (L.type === 'line') { const j = Math.min(ny - 1, Math.max(1, Math.round(L.y / dy))); for (let i = 1; i < nx; i++) q[idx(i, j)] += L.q / dy; }
    if (L.type === 'patch') {
      const i0 = Math.max(1, Math.round((L.x - L.w / 2) / dx)), i1 = Math.min(nx - 1, Math.round((L.x + L.w / 2) / dx));
      const j0 = Math.max(1, Math.round((L.y - L.h / 2) / dy)), j1 = Math.min(ny - 1, Math.round((L.y + L.h / 2) / dy));
      const cnt = (i1 - i0 + 1) * (j1 - j0 + 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) q[idx(i, j)] += L.P / (cnt * cell);
    }
  }
  const poisson = rhs => {   // solve lap(u) = rhs, u = 0 on the boundary (SOR)
    const u = new Float64Array(n), cx = 1 / (dx * dx), cy = 1 / (dy * dy), d = 2 * (cx + cy);
    const w = 2 / (1 + Math.sin(Math.PI / Math.max(nx, ny)));
    for (let it = 0; it < 20000; it++) {
      let err = 0;
      for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
        const k = idx(i, j), nv = (cx * (u[k - 1] + u[k + 1]) + cy * (u[k - nx - 1] + u[k + nx + 1]) - rhs[k]) / d;
        const du = nv - u[k]; u[k] += w * du; err = Math.max(err, Math.abs(du));
      }
      if (err < 1e-12 * (1 + Math.abs(u[idx(nx >> 1, ny >> 1)]))) break;
    }
    return u;
  };
  const tot = plies.reduce((s, t) => s + t ** 3, 0);
  const out = { plies: [], a, b };
  for (const t of plies) {
    const share = t ** 3 / tot, D = E * t ** 3 / (12 * (1 - nu * nu));
    const M = poisson(q.map(v => -v * share));          // Marcus moment sum, N mm / mm
    const w = poisson(M.map(v => -v / D));               // deflection, mm
    let sMax = 0, at = null, wMax = 0;
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
      const k = idx(i, j);
      const wxx = (w[k - 1] - 2 * w[k] + w[k + 1]) / (dx * dx), wyy = (w[k - nx - 1] - 2 * w[k] + w[k + nx + 1]) / (dy * dy);
      const wxy = (w[k + nx + 2] - w[k + nx] - w[k - nx] + w[k - nx - 2]) / (4 * dx * dy);
      const mx = -D * (wxx + nu * wyy), my = -D * (wyy + nu * wxx), mxy = -D * (1 - nu) * wxy;
      const m1 = (mx + my) / 2 + Math.hypot((mx - my) / 2, mxy);
      const s = 6 * Math.abs(m1) / (t * t);
      if (s > sMax) { sMax = s; at = { x: +(i * dx).toFixed(0), y: +(j * dy).toFixed(0) }; }
      wMax = Math.max(wMax, Math.abs(w[k]));
    }
    // edge reactions (shear Q = dM/dn of the Marcus sum, all plies together), N/mm
    out.plies.push({ t, share: +share.toFixed(3), sigma: +sMax.toFixed(2), at, w: +wMax.toFixed(3), M, W: w, D });
  }
  // edge line reaction, all plies together: Kirchhoff shear V_n = Q_n + dM_nt/dt, with Q_n = dM/dn (Marcus sum, one-sided,
  // second order) and M_nt = -D (1 - nu) w_nt from the first ply, both scaled back by its load share
  const p0 = out.plies[0], sc = 1 / p0.share, Mm = p0.M, Wp = p0.W, Dp = p0.D;
  const edge = (side) => {
    let mx = 0;
    const horiz = side === 'bottom' || side === 'top';
    const m = horiz ? nx : ny, dn = horiz ? dy : dx, dt = horiz ? dx : dy;
    const at = (s, k) => horiz ? idx(s, side === 'bottom' ? k : ny - k) : idx(side === 'left' ? k : nx - k, s);   // k: steps in from the edge
    const Mnt = s => -Dp * (1 - nu) * (Wp[at(s + 1, 1)] - Wp[at(s - 1, 1)]) / (2 * dt * dn);
    for (let s = 2; s < m - 1; s++) {
      const Q = (4 * Mm[at(s, 1)] - Mm[at(s, 2)]) / (2 * dn);
      const T = (Mnt(s + 1) - Mnt(s - 1)) / (2 * dt);
      mx = Math.max(mx, Math.abs(Q + T) * sc, Math.abs(Q - T) * sc);
    }
    return +mx.toFixed(3);
  };
  out.edges = { bottom: edge('bottom'), top: edge('top'), left: edge('left'), right: edge('right') };
  for (const p of out.plies) { delete p.M; delete p.W; delete p.D; }
  out.sigma = Math.max(...out.plies.map(p => p.sigma));
  out.w = Math.max(...out.plies.map(p => p.w));
  return out;
}
