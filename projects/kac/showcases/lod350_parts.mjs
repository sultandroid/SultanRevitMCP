import {partsFor, corners, inFrame, GZ0} from './geom.mjs';
const K = 18, KICK = 60, KICK_IN = 40, RHS = 40, WALL = 2, GL = 12, PANE = 1500, JOINT = 3, LIN = 12, DECK = 18;
// solid of a box in rect frame r (u,v); axis = extrusion axis; hollow = wall thickness of a tube
function box(r, s0, s1, t0, t1, z0, z1, mat, axis = 'z', hollow = 0) {
  const [ux, uy] = r.u, vx = -uy, vy = ux;
  const P = (s, t, z) => ({x: s * ux + t * vx, y: s * uy + t * vy, z});
  let prof, hole, dir, len;
  if (axis === 'z') { prof = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => P(s, t, z0)); dir = {x: 0, y: 0, z: 1}; len = z1 - z0;
    if (hollow) hole = [[s0 + hollow, t0 + hollow], [s1 - hollow, t0 + hollow], [s1 - hollow, t1 - hollow], [s0 + hollow, t1 - hollow]].map(([s, t]) => P(s, t, z0)); }
  else if (axis === 's') { prof = [[t0, z0], [t1, z0], [t1, z1], [t0, z1]].map(([t, z]) => P(s0, t, z)); dir = {x: ux, y: uy, z: 0}; len = s1 - s0;
    if (hollow) hole = [[t0 + hollow, z0 + hollow], [t1 - hollow, z0 + hollow], [t1 - hollow, z1 - hollow], [t0 + hollow, z1 - hollow]].map(([t, z]) => P(s0, t, z)); }
  else { prof = [[s0, z0], [s1, z0], [s1, z1], [s0, z1]].map(([s, z]) => P(s, t0, z)); dir = {x: vx, y: vy, z: 0}; len = t1 - t0;
    if (hollow) hole = [[s0 + hollow, z0 + hollow], [s1 - hollow, z0 + hollow], [s1 - hollow, z1 - hollow], [s0 + hollow, z1 - hollow]].map(([s, z]) => P(s, t0, z)); }
  if (len <= 0.5 || s1 - s0 <= 0.5 || t1 - t0 <= 0.5 || z1 - z0 <= 0.5) return null;
  return {profile: prof, hole, direction: dir, length_mm: len, _mat: mat};
}

export function cladBox(B, out) {
  const ds = B.s1 - B.s0, dt = B.t1 - B.t0, dz = B.z1 - B.z0;
  if (Math.min(ds, dt) < 150 || dz < 200) { out.push(box(B, B.s0, B.s1, B.t0, B.t1, B.z0, B.z1, 'clad')); return; }
  const floor = B.z0 <= 10, zb = floor ? B.z0 + KICK : B.z0, zt = B.z1 - K;
  if (floor) out.push(box(B, B.s0 + KICK_IN, B.s1 - KICK_IN, B.t0 + KICK_IN, B.t1 - KICK_IN, B.z0, zb, 'kick'));
  out.push(box(B, B.s0, B.s1, B.t0, B.t1, zt, B.z1, 'clad'));                        // top
  out.push(box(B, B.s0, B.s0 + K, B.t0, B.t1, zb, zt, 'clad'));                       // end s0
  out.push(box(B, B.s1 - K, B.s1, B.t0, B.t1, zb, zt, 'clad'));                       // end s1
  out.push(box(B, B.s0 + K, B.s1 - K, B.t0, B.t0 + K, zb, zt, 'clad'));               // face t0
  out.push(box(B, B.s0 + K, B.s1 - K, B.t1 - K, B.t1, zb, zt, 'clad'));               // face t1
  if (floor) out.push(box(B, B.s0 + K, B.s1 - K, B.t0 + K, B.t1 - K, zb, zb + K, 'clad')); // base board
  // RHS 40x40x2 welded frame inside the skin
  const a0 = B.s0 + K, a1 = B.s1 - K, b0 = B.t0 + K, b1 = B.t1 - K, f0 = zb + (floor ? K : 0), f1 = zt;
  if (a1 - a0 < 2 * RHS + 20 || b1 - b0 < 2 * RHS + 20 || f1 - f0 < 2 * RHS + 20) return;
  const nS = Math.max(1, Math.ceil((a1 - a0) / 1200)), nT = Math.max(1, Math.ceil((b1 - b0) / 1200));
  const sx = [...Array(nS + 1).keys()].map(i => a0 + (a1 - a0 - RHS) * i / nS), tx = [...Array(nT + 1).keys()].map(i => b0 + (b1 - b0 - RHS) * i / nT);
  for (const s of sx) for (const t of [b0, b1 - RHS]) out.push(box(B, s, s + RHS, t, t + RHS, f0, f1, 'rhs', 'z', WALL));
  for (const t of tx.slice(1, -1)) for (const s of [a0, a1 - RHS]) out.push(box(B, s, s + RHS, t, t + RHS, f0, f1, 'rhs', 'z', WALL));
  for (const z of [f0, f1 - RHS]) {
    for (const t of [b0, b1 - RHS]) out.push(box(B, a0 + RHS, a1 - RHS, t, t + RHS, z, z + RHS, 'rhs', 's', WALL));
    for (const s of [a0, a1 - RHS]) out.push(box(B, s, s + RHS, b0 + RHS, b1 - RHS, z, z + RHS, 'rhs', 't', WALL));
  }
}

export function glassZone(G, bodies, out) {
  const touches = side => bodies.some(B => {
    if (Math.abs(Math.abs(B.u[0] * G.u[0] + B.u[1] * G.u[1]) - 1) > 1e-3 && Math.abs(B.u[0] * G.u[1] - B.u[1] * G.u[0]) < 1 - 1e-3) return false;
    const zo = Math.min(B.z1, G.z1) - Math.max(B.z0, G.z0); if (side !== 'top' && zo < 0.5 * (G.z1 - G.z0)) return false;
    const b = inFrame(B, G);
    const sov = Math.min(b.s1, G.s1) - Math.max(b.s0, G.s0), tov = Math.min(b.t1, G.t1) - Math.max(b.t0, G.t0);
    if (side === 'top') return Math.abs(B.z0 - G.z1) < 15 && sov > 0.5 * (G.s1 - G.s0) && tov > 0.5 * (G.t1 - G.t0);
    if (side === 's0') return Math.abs(b.s1 - G.s0) < 15 && tov > 0.5 * (G.t1 - G.t0);
    if (side === 's1') return Math.abs(b.s0 - G.s1) < 15 && tov > 0.5 * (G.t1 - G.t0);
    if (side === 't0') return Math.abs(b.t1 - G.t0) < 15 && sov > 0.5 * (G.s1 - G.s0);
    if (side === 't1') return Math.abs(b.t0 - G.t1) < 15 && sov > 0.5 * (G.s1 - G.s0);
  });
  const sides = ['s0', 's1', 't0', 't1'], closed = Object.fromEntries([...sides, 'top'].map(s => [s, touches(s)]));
  const len = s => (s[0] === 's' ? G.t1 - G.t0 : G.s1 - G.s0);
  const open = sides.filter(s => !closed[s]); if (!open.length) open.push('t0');
  const front = open.slice().sort((a, b) => len(b) - len(a))[0];
  const back = {s0: 's1', s1: 's0', t0: 't1', t1: 't0'}[front];
  const zt = closed.top ? G.z1 : G.z1 - GL;
  out.push(box(G, G.s0, G.s1, G.t0, G.t1, G.z0, G.z0 + DECK, 'deck'));                       // display deck
  for (const s of open) {                                                                       // laminated glass panes
    const along = s[0] === 's' ? 't' : 's'; const a0 = along === 's' ? G.s0 : G.t0, a1 = along === 's' ? G.s1 : G.t1;
    const n = Math.max(1, Math.ceil((a1 - a0) / PANE)), w = (a1 - a0 - JOINT * (n - 1)) / n;
    for (let i = 0; i < n; i++) { const p0 = a0 + i * (w + JOINT), p1 = p0 + w;
      if (s === 's0') out.push(box(G, G.s0, G.s0 + GL, p0, p1, G.z0, zt, 'glass'));
      if (s === 's1') out.push(box(G, G.s1 - GL, G.s1, p0, p1, G.z0, zt, 'glass'));
      if (s === 't0') out.push(box(G, p0, p1, G.t0, G.t0 + GL, G.z0, zt, 'glass'));
      if (s === 't1') out.push(box(G, p0, p1, G.t1 - GL, G.t1, G.z0, zt, 'glass')); }
    // stainless glazing channel at the foot of each glass face
    if (s === 's0') out.push(box(G, G.s0 + GL, G.s0 + GL + 25, G.t0, G.t1, G.z0 + DECK, G.z0 + DECK + 25, 'chan'));
    if (s === 's1') out.push(box(G, G.s1 - GL - 25, G.s1 - GL, G.t0, G.t1, G.z0 + DECK, G.z0 + DECK + 25, 'chan'));
    if (s === 't0') out.push(box(G, G.s0, G.s1, G.t0 + GL, G.t0 + GL + 25, G.z0 + DECK, G.z0 + DECK + 25, 'chan'));
    if (s === 't1') out.push(box(G, G.s0, G.s1, G.t1 - GL - 25, G.t1 - GL, G.z0 + DECK, G.z0 + DECK + 25, 'chan'));
  }
  if (!closed.top) out.push(box(G, G.s0, G.s1, G.t0, G.t1, G.z1 - GL, G.z1, 'glass'));     // glass lid (table case)
  if (closed[back]) {                                                                           // fabric-lined back panel
    if (back === 's0') out.push(box(G, G.s0, G.s0 + LIN, G.t0, G.t1, G.z0 + DECK, G.z1, 'fabric'));
    if (back === 's1') out.push(box(G, G.s1 - LIN, G.s1, G.t0, G.t1, G.z0 + DECK, G.z1, 'fabric'));
    if (back === 't0') out.push(box(G, G.s0, G.s1, G.t0, G.t0 + LIN, G.z0 + DECK, G.z1, 'fabric'));
    if (back === 't1') out.push(box(G, G.s0, G.s1, G.t1 - LIN, G.t1, G.z0 + DECK, G.z1, 'fabric'));
  }
  if (closed.top) {                                                                             // LED channel under the header, 60 behind the front glass
    const c = 60 + GL, w = 40;
    if (front === 's0') out.push(box(G, G.s0 + c, G.s0 + c + w, G.t0 + 30, G.t1 - 30, G.z1 - 30, G.z1, 'led'));
    if (front === 's1') out.push(box(G, G.s1 - c - w, G.s1 - c, G.t0 + 30, G.t1 - 30, G.z1 - 30, G.z1, 'led'));
    if (front === 't0') out.push(box(G, G.s0 + 30, G.s1 - 30, G.t0 + c, G.t0 + c + w, G.z1 - 30, G.z1, 'led'));
    if (front === 't1') out.push(box(G, G.s0 + 30, G.s1 - 30, G.t1 - c - w, G.t1 - c, G.z1 - 30, G.z1, 'led'));
  }
  return {front, open, closed};
}

export function lod350Solids(key) {
  const {bodies, glass} = partsFor(key); const out = [];
  for (const B of bodies) cladBox(B, out); for (const G of glass) glassZone(G, bodies, out);
  return out.filter(Boolean);
}
