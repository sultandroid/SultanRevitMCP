import {TYPES} from './geom.mjs'; import {buildType} from './zones.mjs';
import {clashes} from './clash.mjs';
const obbMod = await import('./clash.mjs');
for (const k of Object.keys(TYPES)) { const o = buildType(k); const fit = [...o.fitSC.map(s => ({s, g: 'SC'})), ...o.fitSW.map(s => ({s, g: 'SW'}))];
  // reuse the steel checker by treating fit-out as "steel" against fit-out
  const P = s => { const pts = [...s.profile, ...s.profile.map(p => ({x: p.x + s.direction.x * s.length_mm, y: p.y + s.direction.y * s.length_mm, z: p.z + (s.direction.z || 0) * s.length_mm}))]; return pts; };
  const box = s => { const pts = P(s); let u = null; for (let i = 0; i < s.profile.length; i++) { const a = s.profile[i], b = s.profile[(i + 1) % s.profile.length]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l > 0.5) { u = [dx / l, dy / l]; break; } } if (!u || s.profile.length > 4) u = [1, 0]; return {u, v: [-u[1], u[0]], axes: s.profile.length === 3 ? s.profile.map((a, i) => { const b = s.profile[(i + 1) % 3], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); return [-dy / l, dx / l]; }) : [u, [-u[1], u[0]]], pts, z: [Math.min(...pts.map(p => p.z)), Math.max(...pts.map(p => p.z))]}; };
  const rng = (o, ax) => { const p = o.pts.map(q => q.x * ax[0] + q.y * ax[1]); return [Math.min(...p), Math.max(...p)]; };
  const pen = (a, b) => { let m = Math.min(a.z[1], b.z[1]) - Math.max(a.z[0], b.z[0]); if (m <= 1) return 0; for (const ax of [...a.axes, ...b.axes]) { const ra = rng(a, ax), rb = rng(b, ax), ov = Math.min(ra[1], rb[1]) - Math.max(ra[0], rb[0]); if (ov <= 1) return 0; m = Math.min(m, ov); } return m; };
  const B = fit.map(f => ({...f, o: box(f.s)})); const grp = {}; let n = 0;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { if (pen(B[i].o, B[j].o) > 0) { n++; const key = [B[i].g + ':' + (B[i].s._sec || B[i].s._mat), B[j].g + ':' + (B[j].s._sec || B[j].s._mat)].sort().join(' x '); grp[key] = (grp[key] || 0) + 1; } }
  console.log(k, TYPES[k].code, 'fit-out vs fit-out clashes', n, JSON.stringify(grp)); }
