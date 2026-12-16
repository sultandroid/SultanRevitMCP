import fs from 'fs';
const fam = JSON.parse(fs.readFileSync('fam.json', 'utf8')); const parts = JSON.parse(fs.readFileSync('parts.json', 'utf8'));
export const GZ0 = 720, GZ1 = 2887;
export const TYPES = {
  A: {rep: 2654749, ids: [2654749, 2658790], code: 'SC-W200', desc: 'Wall showcase 2.0 m'},
  B: {rep: 2810505, ids: [2810505, 2810706, 2846318, 2851209], code: 'SC-T210', desc: 'Table showcase 2.1 m'},
  C: {rep: 2479751, ids: [2479751, 2781540], code: 'SC-W242L', desc: 'Low wall showcase 2.42 m'},
  D: {rep: 2227890, ids: [2227890, 2227974], code: 'SC-W280', desc: 'Wall showcase 2.8 m'},
  E: {rep: 2223445, ids: [2223445, 2859558], code: 'SC-W122', desc: 'Wall showcase 1.22 m'},
  F: {rep: 2705303, ids: [2705303, 2705957], code: 'SC-B650G2', desc: 'Angled bay showcase 6.5 m, 2 glazed faces'},
  G: {rep: 2705246, ids: [2705246, 2705925], code: 'SC-B650G1', desc: 'Angled bay showcase 6.5 m, 1 glazed face'},
  H: {rep: 2768677, ids: [2768677], code: 'SC-U590', desc: 'U-shaped showcase group 5.9 m'},
};
// rect = {u:[ux,uy], s0,s1,t0,t1, z0,z1}; v = (-uy, ux); point = s*u + t*v
const aabb = (x0, x1, y0, y1, z0, z1) => ({u: [1, 0], s0: x0, s1: x1, t0: y0, t1: y1, z0, z1});
const fromObb = (o, z0, z1) => ({u: [o.ux, o.uy], s0: o.mn[0], s1: o.mx[0], t0: o.mn[1], t1: o.mx[1], z0, z1});
export function corners(r) { const [ux, uy] = r.u, vx = -uy, vy = ux; return [[r.s0, r.t0], [r.s1, r.t0], [r.s1, r.t1], [r.s0, r.t1]].map(([s, t]) => [s * ux + t * vx, s * uy + t * vy]); }
export function inFrame(r, B) { // r's corners expressed in B's (s,t)
  const [ux, uy] = B.u, vx = -uy, vy = ux; const c = corners(r).map(([x, y]) => [x * ux + y * uy, x * vx + y * vy]);
  return {s0: Math.min(...c.map(p => p[0])), s1: Math.max(...c.map(p => p[0])), t0: Math.min(...c.map(p => p[1])), t1: Math.max(...c.map(p => p[1]))};
}
const parallel = (a, b) => Math.abs(Math.abs(a.u[0] * b.u[0] + a.u[1] * b.u[1]) - 1) < 1e-3 || Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) > 1 - 1e-3;
function subtract(B, G) { // B minus G (both parallel), only inside G's z range
  if (!parallel(B, G) || G.z1 <= B.z0 || G.z0 >= B.z1) return [B];
  const g = inFrame(G, B); const s0 = Math.max(B.s0, g.s0), s1 = Math.min(B.s1, g.s1), t0 = Math.max(B.t0, g.t0), t1 = Math.min(B.t1, g.t1);
  if (s1 - s0 < 5 || t1 - t0 < 5) return [B];
  const out = [], zA = Math.max(B.z0, G.z0), zB = Math.min(B.z1, G.z1);
  if (zA > B.z0) out.push({...B, z1: zA});
  if (zB < B.z1) out.push({...B, z0: zB});
  const mid = {...B, z0: zA, z1: zB};
  if (s0 - B.s0 > 5) out.push({...mid, s1: s0});
  if (B.s1 - s1 > 5) out.push({...mid, s0: s1});
  if (t0 - B.t0 > 5) out.push({...mid, s0, s1, t1: t0});
  if (B.t1 - t1 > 5) out.push({...mid, s0, s1, t0: t1});
  return out;
}
const contains = (a, b) => b.s0 >= a.s0 - 1 && b.s1 <= a.s1 + 1 && b.t0 >= a.t0 - 1 && b.t1 <= a.t1 + 1 && b.z0 >= a.z0 - 1 && b.z1 <= a.z1 + 1;

export function partsFor(key) {
  const rep = TYPES[key].rep; let bodies = [], glass = [];
  if (key === 'F' || key === 'G') {
    for (const p of parts[rep]) {
      if (p.mat === 'Fabric 12' && p.h > 2000 && Math.min(p.w, p.d) > 100) glass.push(fromObb(p.o, GZ0, GZ1));
      else if (p.h >= 2500) bodies.push(fromObb(p.o, p.z0, p.z1));
    }
  } else {
    const S = fam[rep].filter(s => s.min && s.c !== 'Void Extrusion' && s.n !== 'Void Extrusion');
    const box = s => aabb(s.min.x, s.max.x, s.min.y, s.max.y, s.min.z, s.max.z);
    const dims = s => [s.max.x - s.min.x, s.max.y - s.min.y, s.max.z - s.min.z];
    const glas = S.filter(s => /glas/i.test(s.m || ''));
    if (key === 'C' || key === 'B') {
      const g = glas.map(box); glass.push({u: [1, 0], s0: Math.min(...g.map(r => r.s0)), s1: Math.max(...g.map(r => r.s1)), t0: Math.min(...g.map(r => r.t0)), t1: Math.max(...g.map(r => r.t1)), z0: Math.min(...g.map(r => r.z0)), z1: Math.max(...g.map(r => r.z1))});
    } else {
      for (const f of S.filter(s => s.m === 'Fabric 12' && Math.abs(dims(s)[2] - 2167) < 5 && Math.min(dims(s)[0], dims(s)[1]) > 100)) {
        const z = box(f); for (const g of glas.map(box)) { const f0 = box(f), gw = g.s1 - g.s0, gt = g.t1 - g.t0, alongS = gw >= gt;
          const ov = alongS ? Math.min(g.s1, f0.s1) - Math.max(g.s0, f0.s0) : Math.min(g.t1, f0.t1) - Math.max(g.t0, f0.t0);
          const gap = alongS ? Math.max(f0.t0 - g.t1, g.t0 - f0.t1) : Math.max(f0.s0 - g.s1, g.s0 - f0.s1);
          const near = ov >= 0.5 * Math.max(gw, gt) && gap <= 30; if (near && Math.min(gw, gt) <= 25) { z.s0 = Math.min(z.s0, g.s0); z.s1 = Math.max(z.s1, g.s1); z.t0 = Math.min(z.t0, g.t0); z.t1 = Math.max(z.t1, g.t1); } }
        z.z0 = GZ0; z.z1 = GZ1; glass.push(z);
      }
    }
    bodies = S.filter(s => !/glas|fabric|led|wood/i.test(s.m || '') && dims(s)[0] * dims(s)[1] * dims(s)[2] > 3e5).map(box);
    bodies = bodies.filter((b, i) => !bodies.some((a, j) => j !== i && contains(a, b) && !(contains(b, a) && j > i)));
    if (key === 'C') bodies = bodies.map(b => ({...b, z1: Math.min(b.z1, 2960)}));
  }
  for (const G of glass) bodies = bodies.flatMap(B => subtract(B, G));
  bodies = bodies.filter(b => b.s1 - b.s0 > 5 && b.t1 - b.t0 > 5 && b.z1 - b.z0 > 5);
  return {bodies, glass};
}

