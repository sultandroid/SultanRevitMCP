// Clash check: every solid as an oriented box (z-vertical), separating axes in plan + z. Penetration > 1 mm in every axis = clash.
import {TYPES} from './geom.mjs'; import {buildType} from './zones.mjs';
function obb(s) {
  const P = [...s.profile, ...s.profile.map(p => ({x: p.x + s.direction.x * s.length_mm, y: p.y + s.direction.y * s.length_mm, z: p.z + (s.direction.z || 0) * s.length_mm}))];
  let u = null; for (let i = 0; i < s.profile.length; i++) { const a = s.profile[i], b = s.profile[(i + 1) % s.profile.length]; const dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy); if (l > 0.5) { u = [dx / l, dy / l]; break; } }
  if (!u) { const dx = s.direction.x, dy = s.direction.y, l = Math.hypot(dx, dy); u = l > 1e-6 ? [dx / l, dy / l] : [1, 0]; }
  if (s.profile.length > 4) u = [1, 0];   // cylinders: axis-aligned box
  const v = [-u[1], u[0]]; const su = P.map(p => p.x * u[0] + p.y * u[1]), sv = P.map(p => p.x * v[0] + p.y * v[1]), sz = P.map(p => p.z);
  const axes = s.profile.length === 3 ? s.profile.map((a, i) => { const b = s.profile[(i + 1) % 3], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); return [-dy / l, dx / l]; }) : [u, v];
  return {u, v, P, axes, z: [Math.min(...sz), Math.max(...sz)]};
}
const rng = (o, ax) => { const p = o.P.map(q => q.x * ax[0] + q.y * ax[1]); return [Math.min(...p), Math.max(...p)]; };
function pen(a, b) { let m = Math.min(a.z[1], b.z[1]) - Math.max(a.z[0], b.z[0]); if (!(m > 1)) return 0;
  for (const ax of [...a.axes, ...b.axes]) { const ra = rng(a, ax), rb = rng(b, ax); const o = Math.min(ra[1], rb[1]) - Math.max(ra[0], rb[0]); if (o <= 1) return 0; m = Math.min(m, o); } return m; }
export function clashes(key, verbose = 0) {
  const o = buildType(key); const steel = [...o.stSC.map(s => ({s, g: 'SC'})), ...o.stSW.map(s => ({s, g: 'SW'}))], fit = [...o.fitSC.map(s => ({s, g: 'fitSC'})), ...o.fitSW.map(s => ({s, g: 'fitSW'}))];
  const B = x => ({...x, o: obb(x.s)}); const S = steel.map(B), Fi = fit.map(B); const list = [];
  for (let i = 0; i < S.length; i++) { for (const f of Fi) { const p = pen(S[i].o, f.o); if (p > 0) list.push({a: S[i], b: f, p}); }
    for (let j = i + 1; j < S.length; j++) { const p = pen(S[i].o, S[j].o); if (p > 0) list.push({a: S[i], b: S[j], p}); } }
  return {o, list};
}
if ((process.argv[1] || '').endsWith('clash.mjs')) {
  const keys = process.argv.slice(2).filter(a => /^[A-H]$/.test(a)); let total = 0;
  for (const k of (keys.length ? keys : Object.keys(TYPES))) { const {o, list} = clashes(k); total += list.length;
    const n = x => `${x.g}:${x.s._sec}`; const grp = {}; for (const c of list) { const key = [n(c.a), n(c.b)].sort().join(' x '); grp[key] = (grp[key] || 0) + 1; }
    console.log(`${k} ${TYPES[k].code}: fit ${o.fitSC.length + o.fitSW.length}, steel ${o.stSC.length + o.stSW.length}, clashes ${list.length}`);
    for (const [g, c] of Object.entries(grp).sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log('     ', c, g); }
  console.log('TOTAL clashes', total);
}
