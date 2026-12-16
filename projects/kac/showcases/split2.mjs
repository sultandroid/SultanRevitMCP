// SHOWCASE = the glazed case only: plinth under the glass, glass zone, case head, along the glass length.
// SETWORK  = everything else: end bays beside the glass, piers, solid bays, upper bulkhead, columns.
import {TYPES, partsFor, inFrame} from './geom.mjs';
export const HEAD = 200, MINEND = 150, SLIVER = 30, ALIGN = 400;
const par = (a, b) => Math.abs(Math.abs(a.u[0] * b.u[0] + a.u[1] * b.u[1]) - 1) < 1e-3 || Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) > 1 - 1e-3;
const vOf = r => [-r.u[1], r.u[0]];
const corners = r => { const [ux, uy] = r.u, [vx, vy] = vOf(r); return [[r.s0, r.t0], [r.s1, r.t0], [r.s1, r.t1], [r.s0, r.t1]].map(([s, t]) => [s * ux + t * vx, s * uy + t * vy]); };
const proj = (r, d) => { const p = corners(r).map(([x, y]) => x * d[0] + y * d[1]); return [Math.min(...p), Math.max(...p)]; };

// a point in a module frame: l along the length from the P edge, d in from the front face
export function lpOf(m, x, y) { const P = m.P, v = vOf(P), s_ = x * P.u[0] + y * P.u[1], t_ = x * v[0] + y * v[1];
  const L = m.front[0] === 't' ? P.s1 - P.s0 : P.t1 - P.t0, D = m.front[0] === 't' ? P.t1 - P.t0 : P.s1 - P.s0;
  const l = m.front[0] === 't' ? s_ - P.s0 : t_ - P.t0, d = m.front === 't0' ? t_ - P.t0 : m.front === 't1' ? P.t1 - t_ : m.front === 's0' ? s_ - P.s0 : P.s1 - s_; return {l, d, L, D}; }
const inside = (B, x, y) => { const v = vOf(B), s_ = x * B.u[0] + y * B.u[1], t_ = x * v[0] + y * v[1]; return s_ > B.s0 + 1 && s_ < B.s1 - 1 && t_ > B.t0 + 1 && t_ < B.t1 - 1; };
const xyOf = (m, l, d) => { const P = m.P, v = vOf(P); let s_, t_; if (m.front[0] === 't') { s_ = P.s0 + l; t_ = m.front === 't0' ? P.t0 + d : P.t1 - d; } else { t_ = P.t0 + l; s_ = m.front === 's0' ? P.s0 + d : P.s1 - d; }
  return [s_ * P.u[0] + t_ * v[0], s_ * P.u[1] + t_ * v[1]]; };
// SC-17 (H) made symmetric about its middle back case (x = 12.5): outer back cases 1376 each (design 1356 / 1396), arms moved with them
const symH = x => (x > 1500 || x < -1500) ? x - 20 : x;
function partsForX(key) { const p = partsFor(key); if (key !== 'H') return p;
  const fix = B => { if (Math.abs(B.u[0]) < 0.999) return B; const sg = B.u[0] > 0 ? 1 : -1; const xs = [B.s0 * sg, B.s1 * sg].map(symH).map(x => x * sg); return {...B, s0: Math.min(...xs), s1: Math.max(...xs)}; };
  return {...p, bodies: p.bodies.map(fix), glass: p.glass.map(fix)}; }
export function modulesOf(key) {
  let r = modulesOf0(partsForX(key));
  // each case is one unit: where the strip of a case end sits behind another case (its front looks into that case), the whole stack and its glass stop at that line
  const cut = [];
  for (const M of r.mods) { const {L} = lpOf(M, ...xyOf(M, 0, 0)); const nrm = K => { const v = vOf(K.P); return K.front[0] === 't' ? v : K.P.u; }, cross = (A, B) => { const p = nrm(A), q = nrm(B); return Math.abs(p[0] * q[0] + p[1] * q[1]) < 0.999; };
    const hid = l => r.mods.some(N => N !== M && cross(N, M) && inside(N.P, ...xyOf(M, l, -15)));
    let a = 0, b = L; while (a < L / 2 && hid(a + 2)) a += 5; while (b > L / 2 && hid(b - 2)) b -= 5; if (a > 0 || b < L) cut.push({M, a, b}); }
  if (!cut.length) return r;
  const trimTo = (B, M, a, b) => { if (!par(B, M.P)) return B; const P = M.P, A = inFrame(B, P); const o = M.front[0] === 't' ? Math.min(A.s1, P.s1) - Math.max(A.s0, P.s0) : Math.min(A.t1, P.t1) - Math.max(A.t0, P.t0);
    const dOv = M.front[0] === 't' ? Math.min(A.t1, P.t1) - Math.max(A.t0, P.t0) : Math.min(A.s1, P.s1) - Math.max(A.s0, P.s0); if (o <= 1 || dOv <= 1) return B;
    const own = (Math.min(A.s1, P.s1) - Math.max(A.s0, P.s0)) * (Math.min(A.t1, P.t1) - Math.max(A.t0, P.t0)) / ((A.s1 - A.s0) * (A.t1 - A.t0)); if (own < 0.8) return B;   // only the case's own stack
    const k = M.front[0] === 't' ? ['s0', 's1'] : ['t0', 't1']; const lo = P[k[0]] + a, hi = P[k[0]] + b; const sameU = Math.abs(B.u[0] * P.u[0] + B.u[1] * P.u[1]) > 0.999;
    if (!sameU) return B; const C = {...B}; if (C[k[0]] < lo) C[k[0]] = lo; if (C[k[1]] > hi) C[k[1]] = hi; return C[k[1]] - C[k[0]] > 1 ? C : null; };
  const parts = partsForX(key); for (const {M, a, b} of cut) { parts.bodies = parts.bodies.map(B => trimTo(B, M, a, b)).filter(Boolean); parts.glass = parts.glass.map(G => trimTo(G, M, a, b)).filter(Boolean); }
  r = modulesOf0(parts); r.unitCuts = cut.map(c => ({a: c.a, b: c.b})); return r;
}
function modulesOf0({bodies, glass}) { const mods = [];
  for (const G of glass) {
    let P = null, bo = 0;
    for (const B of bodies) { if (!par(B, G) || B.z0 > 10) continue; const g = inFrame(G, B);
      const ov = Math.max(0, Math.min(B.s1, g.s1) - Math.max(B.s0, g.s0)) * Math.max(0, Math.min(B.t1, g.t1) - Math.max(B.t0, g.t0)); if (ov > bo) { bo = ov; P = B; } }
    if (!P) continue;
    const g = inFrame(G, P);
    const gaps = {s0: g.s0 - P.s0, s1: P.s1 - g.s1, t0: g.t0 - P.t0, t1: P.t1 - g.t1}; const len = s => (s[0] === 's' ? P.t1 - P.t0 : P.s1 - P.s0);
    const front = Object.keys(gaps).filter(s => len(s) >= 0.5 * Math.max(P.s1 - P.s0, P.t1 - P.t0)).sort((a, b) => gaps[a] - gaps[b])[0];
    const dirL = front[0] === 't' ? P.u : vOf(P);
    let [c0, c1] = proj(G, dirL); const [p0, p1] = proj(P, dirL);
    if (c0 - p0 < MINEND) c0 = p0; if (p1 - c1 < MINEND) c1 = p1;
    // case range in the module frame (l from the P edge along the length)
    const cl = front[0] === 't' ? [g.s0 - P.s0, g.s1 - P.s0] : [g.t0 - P.t0, g.t1 - P.t0];
    const Lm = front[0] === 't' ? P.s1 - P.s0 : P.t1 - P.t0;
    const caseL = [cl[0] < MINEND ? 0 : cl[0], Lm - cl[1] < MINEND ? Lm : cl[1]];
    mods.push({G, P, front, dirL, c: [c0, c1], caseL, headTop: G.z1 + HEAD});
  }
  return {bodies, glass, mods};
}
// split a body at projection values along d (returns pieces with their projection range)
function cutAlong(B, d, cuts) {
  const along = Math.abs(B.u[0] * d[0] + B.u[1] * d[1]) > 0.5 ? 's' : 't';
  const k = along === 's' ? (B.u[0] * d[0] + B.u[1] * d[1]) : (vOf(B)[0] * d[0] + vOf(B)[1] * d[1]);   // +1 or -1
  const [a0, a1] = along === 's' ? [B.s0, B.s1] : [B.t0, B.t1];
  const toLoc = p => p / k;   // projection -> local coordinate (parallel boxes)
  const xs = cuts.map(toLoc).filter(x => x > a0 + 1 && x < a1 - 1).sort((x, y) => x - y);
  const edges = [a0, ...xs, a1]; const out = [];
  for (let i = 0; i < edges.length - 1; i++) { const piece = along === 's' ? {...B, s0: edges[i], s1: edges[i + 1]} : {...B, t0: edges[i], t1: edges[i + 1]};
    const pr = proj(piece, d); out.push({piece, mid: (pr[0] + pr[1]) / 2}); }
  return out;
}
// exact overlap of two boxes at any angle: z overlap and plan separating-axis test, penetration > 1 mm
const cor2 = r => { const v = vOf(r); return [[r.s0, r.t0], [r.s1, r.t0], [r.s1, r.t1], [r.s0, r.t1]].map(([s, t]) => [s * r.u[0] + t * v[0], s * r.u[1] + t * v[1]]); };
export function ovl(A, B, tol = 1) { if (Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0) <= tol) return false; const a = cor2(A), b = cor2(B);
  for (const ax of [A.u, vOf(A), B.u, vOf(B)]) { const pa = a.map(p => p[0] * ax[0] + p[1] * ax[1]), pb = b.map(p => p[0] * ax[0] + p[1] * ax[1]); if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) <= tol) return false; } return true; }
export function splitParts(key) {
  const {bodies, glass, mods} = modulesOf(key);
  if (key === 'B') return {showcase: {bodies, glass}, setwork: {bodies: []}, all: bodies, mods};
  const sc = [], sw = [];
  for (const B of bodies) {
    // module this body belongs to: parallel and over the module footprint (25 mm contact allowance)
    const m = mods.find(M => { if (!par(B, M.P)) return false; const b = inFrame(B, M.P), P = M.P, e = 25;
      const ov = Math.max(0, Math.min(P.s1 + e, b.s1) - Math.max(P.s0 - e, b.s0)) * Math.max(0, Math.min(P.t1 + e, b.t1) - Math.max(P.t0 - e, b.t0));
      return ov > 0.5 * (b.s1 - b.s0) * (b.t1 - b.t0); });
    if (!m) { sw.push(B); continue; }
    for (const {piece, mid} of cutAlong(B, m.dirL, m.c)) {
      const pr = proj(piece, m.dirL); if ((mid < m.c[0] || mid > m.c[1]) && pr[1] - pr[0] >= MINEND) { sw.push(piece); continue; }   // end bay beside the glass: setwork
      if (piece.z1 <= m.headTop + 150) { sc.push(piece); continue; }
      if (piece.z0 >= m.headTop - 5) { sw.push(piece); continue; }
      sc.push({...piece, z1: m.headTop}); sw.push({...piece, z0: m.headTop});
    }
  }
  // clean the design boxes: where two parallel boxes overlap, cut back the setwork one (or the smaller of two alike) to the other's face
  const vol = b => (b.s1 - b.s0) * (b.t1 - b.t0) * (b.z1 - b.z0);
  const tagged = [...sc.map(b => ({b, g: 1})), ...sw.map(b => ({b, g: 0}))];
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < tagged.length; i++) for (let j = 0; j < tagged.length; j++) {
    if (i === j) continue; const X = tagged[i], Y = tagged[j]; if (!X.b || !Y.b || !par(X.b, Y.b)) continue;
    const lose = X.g < Y.g || (X.g === Y.g && vol(X.b) < vol(Y.b)) ? X : null; if (lose !== X) continue;   // X is trimmed against Y
    const B = X.b, A = inFrame(Y.b, B);
    const ov = [Math.min(B.s1, A.s1) - Math.max(B.s0, A.s0), Math.min(B.t1, A.t1) - Math.max(B.t0, A.t0), Math.min(B.z1, Y.b.z1) - Math.max(B.z0, Y.b.z0)];
    if (ov.some(o => o <= 1)) continue;
    const opts = [{...B, s1: A.s0}, {...B, s0: A.s1}, {...B, t1: A.t0}, {...B, t0: A.t1}, {...B, z1: Y.b.z0}, {...B, z0: Y.b.z1}].filter(c => c.s1 - c.s0 > 1 && c.t1 - c.t0 > 1 && c.z1 - c.z0 > 1);
    const plan = opts.slice(0, 4).filter(c => opts.indexOf(c) < 4 && c.z0 === B.z0 && c.z1 === B.z1).sort((p, q) => vol(q) - vol(p));   // plan cuts first: keep the full height
    X.b = plan.length && vol(plan[0]) > 0.3 * vol(B) ? plan[0] : opts.length ? opts.sort((p, q) => vol(q) - vol(p))[0] : null; }
  sc.length = 0; sw.length = 0; for (const t of tagged) if (t.b) (t.g ? sc : sw).push(t.b);
  // setwork crossing an angled showcase box: cut the setwork back on its own axes until it is clear (largest part kept)
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < sw.length; i++) for (const S of sc) { const B = sw[i]; if (!B || par(B, S) || !ovl(B, S)) continue;
    const A = inFrame(S, B), vol = b => (b.s1 - b.s0) * (b.t1 - b.t0);
    const opts = [{...B, s1: A.s0}, {...B, s0: A.s1}, {...B, t1: A.t0}, {...B, t0: A.t1}].filter(c => c.s1 - c.s0 > 1 && c.t1 - c.t0 > 1);
    // the bounding cut can be generous on an angle: step back from it while still clear
    const tight = c => { for (const k of ['s0', 's1', 't0', 't1']) { if (c[k] === B[k]) continue; const dir = k.endsWith('0') ? -1 : 1; let lo = 0, hi = Math.abs(c[k] - B[k]);
        for (let it = 0; it < 30; it++) { const mid = (lo + hi) / 2, t = {...c, [k]: c[k] + dir * mid}; if (ovl(t, S)) hi = mid; else lo = mid; } c[k] = c[k] + dir * lo; } return c; };
    sw[i] = opts.length ? opts.map(tight).sort((p, q) => vol(q) - vol(p))[0] : null; }
  for (let i = sw.length - 1; i >= 0; i--) if (!sw[i]) sw.splice(i, 1);
  // close slots under SLIVER: stretch a setwork box to the face of its neighbour when nothing else is in the way
  const allB = [...sc, ...sw]; const hit = (C, skip) => allB.some(Y => Y !== skip && ovl(C, Y));
  for (let i = 0; i < sw.length; i++) for (const Y of allB) { const B = sw[i]; if (Y === B || !par(Y, B) || Math.min(B.z1, Y.z1) - Math.max(B.z0, Y.z0) <= 1) continue; const A = inFrame(Y, B);
    const sOv = Math.min(B.s1, A.s1) - Math.max(B.s0, A.s0) > 1, tOv = Math.min(B.t1, A.t1) - Math.max(B.t0, A.t0) > 1; let C = null;
    if (sOv && A.t0 - B.t1 > 0.5 && A.t0 - B.t1 < SLIVER) C = {...B, t1: A.t0}; else if (sOv && B.t0 - A.t1 > 0.5 && B.t0 - A.t1 < SLIVER) C = {...B, t0: A.t1};
    else if (tOv && A.s0 - B.s1 > 0.5 && A.s0 - B.s1 < SLIVER) C = {...B, s1: A.s0}; else if (tOv && B.s0 - A.s1 > 0.5 && B.s0 - A.s1 < SLIVER) C = {...B, s0: A.s1};
    if (C && !hit(C, B)) { allB[allB.indexOf(B)] = C; sw[i] = C; } }
  // glass-zone bands line up with the plinth they stand on (cut back steps under SLIVER)
  for (let i = 0; i < sc.length; i++) { const B = sc[i]; if (B.z0 < 10) continue; const Y = sc.find(Q => Q !== B && Q.z0 < 10 && Math.abs(Q.z1 - B.z0) < 1 && par(Q, B) && (() => { const A = inFrame(Q, B); return Math.min(B.s1, A.s1) - Math.max(B.s0, A.s0) > 1 && Math.min(B.t1, A.t1) - Math.max(B.t0, A.t0) > 1; })()); if (!Y) continue;
    const A = inFrame(Y, B), C = {...B}; for (const [k, out] of [['s0', -1], ['s1', 1], ['t0', -1], ['t1', 1]]) { const d = (B[k] - A[k]) * out; if (d > 0.5 && d < SLIVER) C[k] = A[k]; } sc[i] = C; }
  allB.length = 0; allB.push(...sc, ...sw);
  // corner posts stop at the case head: the bulkhead runs over the corner (no post top between bulkheads)
  for (let i = 0; i < sw.length; i++) { const B = sw[i];
    const heads = sc.filter(S => S.z0 > 10 && par(S, B) && (() => { const A = inFrame(S, B); const o = [Math.min(B.s1, A.s1) - Math.max(B.s0, A.s0), Math.min(B.t1, A.t1) - Math.max(B.t0, A.t0)]; return o.every(v => v > -1) && o.some(v => v > 1); })()).map(S => S.z1);
    const hTop = heads.length ? Math.max(...heads) : 0; if (hTop && B.z1 > hTop + 150 && B.z0 < hTop) { const C = {...B, z1: hTop}; allB[allB.indexOf(B)] = C; sw[i] = C; } }
  // align: grow a setwork box (up to ALIGN) to the face line of a box it touches, when the space is free
  const touch = (X, Y) => { const A = inFrame(Y, X); const o = [Math.min(X.s1, A.s1) - Math.max(X.s0, A.s0), Math.min(X.t1, A.t1) - Math.max(X.t0, A.t0), Math.min(X.z1, Y.z1) - Math.max(X.z0, Y.z0)]; return o.filter(v => v > 1).length === 2 && o.every(v => v > -1); };
  for (let pass = 0; pass < 4; pass++) for (let i = 0; i < sw.length; i++) for (const Y of [...allB]) { const B = sw[i]; if (Y === B || !par(Y, B) || !touch(B, Y)) continue; const A = inFrame(Y, B);
    for (const [k, out] of [['s0', -1], ['s1', 1], ['t0', -1], ['t1', 1]]) { const d = (A[k] - B[k]) * out; if (d > 1 && d <= (B.z0 > 10 ? Math.max(ALIGN, 700) : ALIGN)) { const C = {...sw[i], [k]: A[k]}; if (!hit(C, sw[i])) { allB[allB.indexOf(sw[i])] = C; sw[i] = C; } } } }
  // front line: setwork over or beside a case that stands proud of (or just behind) the case front by less than SLIVER is set on the front line
  for (let i = 0; i < sw.length; i++) { const B = sw[i]; for (const M of mods) { if (!par(B, M.P) || Math.abs(B.u[0] * M.P.u[0] + B.u[1] * M.P.u[1]) < 0.999) continue; const P = M.P, A = inFrame(B, P), k = M.front[0] === 't' ? ['s0', 's1'] : ['t0', 't1'];
    const ov = Math.min(A[k[1]], P[k[1]]) - Math.max(A[k[0]], P[k[0]]); if (ov < 0.5 * (A[k[1]] - A[k[0]])) continue; const f = M.front, sg = f.endsWith('0') ? 1 : -1, off = (A[f] - P[f]) * sg;
    if (Math.abs(off) > 0.5 && Math.abs(off) < SLIVER) { const C = {...B, ...A, z0: B.z0, z1: B.z1, u: P.u, [f]: P[f]}; if (off < 0 || !allB.some(Q => Q !== B && par(Q, C) && (() => { const R = inFrame(Q, C); return Math.min(C.s1, R.s1) - Math.max(C.s0, R.s0) > 1 && Math.min(C.t1, R.t1) - Math.max(C.t0, R.t0) > 1 && Math.min(C.z1, Q.z1) - Math.max(C.z0, Q.z0) > 1; })())) { allB[allB.indexOf(B)] = C; sw[i] = C; } break; } } }
  // same depth on every wall case: the glass zone stops 100 mm short of the back, a back band closes it (add it where the design left it out)
  for (const M of mods) { const P = M.P, f = M.front, D = f[0] === 't' ? P.t1 - P.t0 : P.s1 - P.s0; if (D > 700) continue;
    const band = {...P, z0: M.G.z0, z1: M.G.z1}; if (f === 't0') band.t0 = P.t1 - 100; else if (f === 't1') band.t1 = P.t0 + 100; else if (f === 's0') band.s0 = P.s1 - 100; else band.s1 = P.s0 + 100;
    const A = (b) => (b.s1 - b.s0) * (b.t1 - b.t0); const cov = sc.concat(sw).filter(B => par(B, P) && Math.min(B.z1, band.z1) - Math.max(B.z0, band.z0) > 100).reduce((t, B) => { const R = inFrame(B, P); return t + Math.max(0, Math.min(R.s1, band.s1) - Math.max(R.s0, band.s0)) * Math.max(0, Math.min(R.t1, band.t1) - Math.max(R.t0, band.t0)); }, 0);
    if (cov < 0.5 * A(band)) { sc.push(band); allB.push(band); } }
  // dead corners: a point behind two crossing case fronts (inside both depth bands, past both case ends) is not seen from any case: no setwork there
  const nrmM = K => { const v = vOf(K.P); return K.front[0] === 't' ? v : K.P.u; };
  const dead = (x, y) => { const hits = mods.filter(M => { const q = lpOf(M, x, y); return q.d > 1 && q.d < q.D - 1 && (q.l < -1 || q.l > q.L + 1); });
    return hits.some((A, i) => hits.slice(i + 1).some(B => { const p = nrmM(A), q = nrmM(B); return Math.abs(p[0] * q[0] + p[1] * q[1]) < 0.999; })); };
  const cen = B => { const v = vOf(B), s_ = (B.s0 + B.s1) / 2, t_ = (B.t0 + B.t1) / 2; return [s_ * B.u[0] + t_ * v[0], s_ * B.u[1] + t_ * v[1]]; };
  for (let i = sw.length - 1; i >= 0; i--) { const B = sw[i];
    if (dead(...cen(B))) { sw.splice(i, 1); continue; }
    // a box running into a dead corner is cut at the case end line
    for (const M of mods) { if (!par(B, M.P)) continue; const P = M.P, A = inFrame(B, P), k = M.front[0] === 't' ? ['s0', 's1'] : ['t0', 't1'];
      for (const [e, lim] of [[k[1], P[k[1]]], [k[0], P[k[0]]]]) { const beyond = e === k[1] ? A[e] - lim : lim - A[e]; if (beyond <= 1) continue;
        const C = {...A}; if (e === k[1]) C[k[0]] = Math.max(A[k[0]], lim); else C[k[1]] = Math.min(A[k[1]], lim);   // the part past the end
        if (C[k[1]] - C[k[0]] < 1 || !dead(...cen({...C, u: P.u}))) continue; const D2 = {...B, ...A, z0: B.z0, z1: B.z1, u: P.u}; D2[e] = lim; if (D2[k[1]] - D2[k[0]] > 1) { sw[i] = D2; } } } }
  // join setwork pieces that sit flush on each other into one box
  { const th = b => Math.min(b.s1 - b.s0, b.t1 - b.t0) >= SLIVER; const k = sw.filter(th), q = sc.filter(th); sw.length = 0; sw.push(...k); sc.length = 0; sc.push(...q); }   // slivers out before joining
  allB.length = 0; allB.push(...sc, ...sw);
  const same = (p, q) => Math.abs(p - q) < 1;
  for (let again = true; again;) { again = false;
    for (let i = 0; i < sw.length && !again; i++) for (let j = i + 1; j < sw.length && !again; j++) { const B = sw[i], Y = sw[j]; if (!par(B, Y)) continue; const A = inFrame(Y, B); let U = null;
      const near = (p, q) => Math.abs(p - q) < SLIVER;
      if (near(A.s0, B.s0) && near(A.s1, B.s1) && near(A.t0, B.t0) && near(A.t1, B.t1) && (same(Y.z0, B.z1) || same(Y.z1, B.z0))) { const W = {...B, s0: Math.min(B.s0, A.s0), s1: Math.max(B.s1, A.s1), t0: Math.min(B.t0, A.t0), t1: Math.max(B.t1, A.t1), z0: Math.min(B.z0, Y.z0), z1: Math.max(B.z1, Y.z1)}; if (!allB.some(Q => Q !== B && Q !== Y && ovl(W, Q))) U = W; }
      else if (same(Y.z0, B.z0) && same(Y.z1, B.z1) && same(A.t0, B.t0) && same(A.t1, B.t1) && (same(A.s0, B.s1) || same(A.s1, B.s0))) U = {...B, s0: Math.min(B.s0, A.s0), s1: Math.max(B.s1, A.s1)};
      else if (same(Y.z0, B.z0) && same(Y.z1, B.z1) && same(A.s0, B.s0) && same(A.s1, B.s1) && (same(A.t0, B.t1) || same(A.t1, B.t0))) U = {...B, t0: Math.min(B.t0, A.t0), t1: Math.max(B.t1, A.t1)};
      if (U) { allB.splice(allB.indexOf(Y), 1); allB[allB.indexOf(B)] = U; sw[i] = U; sw.splice(j, 1); again = true; } } }
  const thick = b => Math.min(b.s1 - b.s0, b.t1 - b.t0) >= SLIVER; const sc2 = sc.filter(thick), sw2 = sw.filter(thick);   // drop cut slivers
  return {showcase: {bodies: sc2, glass}, setwork: {bodies: sw2}, all: [...sc2, ...sw2], mods};
}
if ((process.argv[1] || '').endsWith('/split2.mjs') || (process.argv[1] || '').endsWith('\split2.mjs')) for (const k of Object.keys(TYPES)) { const p = splitParts(k);
  console.log(k, TYPES[k].code, 'modules', p.mods.length, p.mods.map(m => `case ${Math.round(m.caseL[0])}-${Math.round(m.caseL[1])} of ${Math.round(m.front[0] === 't' ? m.P.s1 - m.P.s0 : m.P.t1 - m.P.t0)}`).join('; '),
    '| showcase', p.showcase.bodies.length, '| setwork', p.setwork.bodies.length); }
