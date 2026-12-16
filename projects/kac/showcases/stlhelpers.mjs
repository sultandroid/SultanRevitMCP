import {TYPES, partsFor, inFrame, GZ0, GZ1} from './geom.mjs';
export const K = 18;
// ---------- geometry helpers (rect frame r: u axis, v = (-uy, ux)) ----------
export function rawBox(r, s0, s1, t0, t1, z0, z1, axis, hollow) {
  const [ux, uy] = r.u, vx = -uy, vy = ux; const P = (s, t, z) => ({x: s * ux + t * vx, y: s * uy + t * vy, z});
  const H = hollow || 0; let prof, hole, dir, len;
  if (axis === 'z') { prof = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => P(s, t, z0)); hole = H && [[s0 + H, t0 + H], [s1 - H, t0 + H], [s1 - H, t1 - H], [s0 + H, t1 - H]].map(([s, t]) => P(s, t, z0)); dir = {x: 0, y: 0, z: 1}; len = z1 - z0; }
  else if (axis === 's') { prof = [[t0, z0], [t1, z0], [t1, z1], [t0, z1]].map(([t, z]) => P(s0, t, z)); hole = H && [[t0 + H, z0 + H], [t1 - H, z0 + H], [t1 - H, z1 - H], [t0 + H, z1 - H]].map(([t, z]) => P(s0, t, z)); dir = {x: ux, y: uy, z: 0}; len = s1 - s0; }
  else { prof = [[s0, z0], [s1, z0], [s1, z1], [s0, z1]].map(([s, z]) => P(s, t0, z)); hole = H && [[s0 + H, z0 + H], [s1 - H, z0 + H], [s1 - H, z1 - H], [s0 + H, z1 - H]].map(([s, z]) => P(s, t0, z)); dir = {x: vx, y: vy, z: 0}; len = t1 - t0; }
  if (len < 1 || s1 - s0 < 1 || t1 - t0 < 1 || z1 - z0 < 1) return null;
  return {profile: prof, hole: H ? hole : undefined, direction: dir, length_mm: len};
}
export function rawCyl(r, s, t, d, z0, z1) {
  const [ux, uy] = r.u, vx = -uy, vy = ux;
  return {profile: [...Array(12).keys()].map(k => { const a = Math.PI * 2 * k / 12, ss = s + d / 2 * Math.cos(a), tt = t + d / 2 * Math.sin(a); return {x: ss * ux + tt * vx, y: ss * uy + tt * vy, z: z0}; }), direction: {x: 0, y: 0, z: 1}, length_mm: z1 - z0};
}
// module frame: l along the length, d from the front face inwards
export function frameOf(P, front) {
  const L = front[0] === 't' ? P.s1 - P.s0 : P.t1 - P.t0, D = front[0] === 't' ? P.t1 - P.t0 : P.s1 - P.s0;
  const map = (l0, l1, d0, d1) => front === 't0' ? [P.s0 + l0, P.s0 + l1, P.t0 + d0, P.t0 + d1] : front === 't1' ? [P.s0 + l0, P.s0 + l1, P.t1 - d1, P.t1 - d0]
    : front === 's0' ? [P.s0 + d0, P.s0 + d1, P.t0 + l0, P.t0 + l1] : [P.s1 - d1, P.s1 - d0, P.t0 + l0, P.t0 + l1];
  const axL = front[0] === 't' ? 's' : 't', axD = front[0] === 't' ? 't' : 's';
  return {L, D, P, map, axL, axD};
}
export function make(out, F, what, sec, l0, l1, d0, d1, z0, z1, axis, hollow) {
  const [s0, s1, t0, t1] = F.map(l0, l1, d0, d1); const ax = axis === 'L' ? F.axL : axis === 'D' ? F.axD : 'z';
  const b = rawBox(F.P, s0, s1, t0, t1, z0, z1, ax, hollow); if (!b) return;
  const len = axis === 'L' ? l1 - l0 : axis === 'D' ? d1 - d0 : z1 - z0;
  out.push({...b, _mat: what, _sec: sec, _len: len});
}
export const spaced = (a, b, w, max) => { const n = Math.max(1, Math.ceil((b - a - w) / max)); return [...Array(n + 1).keys()].map(i => a + (b - a - w) * i / n); };

