import fs from 'fs'; import {splitParts} from './split2.mjs';
const U = JSON.parse(fs.readFileSync('units.json', 'utf8')), d = JSON.parse(fs.readFileSync('plandata.json', 'utf8'));
const Cx = -9740.5, Cy = -14385; const mv = {};
const add = (m, dx, dy) => { mv[m] = [(mv[m]?.[0] || 0) + dx, (mv[m]?.[1] || 0) + dy]; };
const front = m => U[m].fronts[U[m].fronts.length - 1].a[1];   // straight-face front y
// rows
const Yt = (front('SC-01') + front('SC-02')) / 2, Yb = 2 * Cy - Yt;
add('SC-01', 0, Yt - front('SC-01')); add('SC-02', 0, Yt - front('SC-02')); add('SC-03', 0, Yb - front('SC-03')); add('SC-04', 0, Yb - front('SC-04'));
const half = (front('SC-05') - front('SC-06')) / 2; add('SC-05', 0, Cy + half - front('SC-05')); add('SC-06', 0, Cy - half - front('SC-06'));
// centric pairs in x (same type, 180 deg apart)
for (const [a, b] of [['SC-01', 'SC-04'], ['SC-02', 'SC-03'], ['SC-05', 'SC-06']]) { const mx = (U[a].cen[0] + U[b].cen[0]) / 2; add(a, Cx - mx, 0); add(b, Cx - mx, 0); }
// tables mirrored about the cross axis, on the long axis
{ const a = U['SC-07'].cen, b = U['SC-08'].cen, mx = (a[0] + b[0]) / 2; add('SC-07', Cx - mx, Cy - a[1]); add('SC-08', Cx - mx, Cy - b[1]); }
// SC-11/12: one front line, centred between grids 2 and 4
{ const f = (U['SC-11'].fronts[0].a[1] + U['SC-12'].fronts[0].a[1]) / 2, mx = (U['SC-11'].cen[0] + U['SC-12'].cen[0]) / 2, gx = (12451 + 24451) / 2;
  add('SC-11', gx - mx, f - U['SC-11'].fronts[0].a[1]); add('SC-12', gx - mx, f - U['SC-12'].fronts[0].a[1]); }
// SC-17 centred in its alcove (wall faces 12098 and 18429)
add('SC-17', (12098 + 18429) / 2 - U['SC-17'].cen[0], 0);
for (const m in mv) mv[m] = mv[m].map(v => Math.round(v * 10) / 10);
// wall check: unit footprint boxes vs wall rectangles (SAT), before and after
const rect = w => { const ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], L = Math.hypot(ex, ey), ux = ex / L, uy = ey / L, h = w.w / 2; return [[w.a[0] - uy * h, w.a[1] + ux * h], [w.b[0] - uy * h, w.b[1] + ux * h], [w.b[0] + uy * h, w.b[1] - ux * h], [w.a[0] + uy * h, w.a[1] - ux * h]]; };
const axes = P => P.map((p, i) => { const q = P[(i + 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey) || 1; return [-ey / L, ex / L]; });
const pen = (A, B) => { let m = Infinity; for (const ax of [...axes(A), ...axes(B)]) { const pa = A.map(p => p[0] * ax[0] + p[1] * ax[1]), pb = B.map(p => p[0] * ax[0] + p[1] * ax[1]); const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)); if (o <= 0) return 0; m = Math.min(m, o); } return m; };
const MVX = JSON.parse(fs.readFileSync('setout_moves.json','utf8'));
const W = d.walls.filter(w => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > 10).map(rect);
const boxesOf = m => d.boxes.filter(b => b.mark === m);
// plandata boxes carry no mark: rebuild footprints per unit from the label centre ownership
const owner = b => { const c = [b.pts.reduce((t, p) => t + p[0], 0) / 4, b.pts.reduce((t, p) => t + p[1], 0) / 4]; let best = null, bd = Infinity; for (const [m, u] of Object.entries(U)) { if (c[0] < u.bb[0] - 50 || c[0] > u.bb[2] + 50 || c[1] < u.bb[1] - 50 || c[1] > u.bb[3] + 50) continue; const dd = Math.hypot(c[0] - u.cen[0], c[1] - u.cen[1]); if (dd < bd) { bd = dd; best = m; } } return best; };
const rows = {}; for (const b of d.boxes) { const m = owner(b); if (!m) continue; (rows[m] = rows[m] || []).push(b.pts); }
for (const m of Object.keys(U).sort()) { const v = MVX[m] || [0, 0]; let p0 = 0, p1 = 0;
  for (const P of rows[m] || []) for (const R of W) { p0 = Math.max(p0, pen(P, R)); p1 = Math.max(p1, pen(P.map(q => [q[0] + v[0], q[1] + v[1]]), R)); }
  console.log(m, 'move', v.join(', '), '| into walls before', p0.toFixed(0), 'after', p1.toFixed(0)); }

// which walls, signed front offset to each parallel wall face it touches
console.log('--- walls touched (wall a-b, width) and front-to-face offset along the case normal (+ = face in front of the glass)');
for (const m of ['SC-09','SC-11','SC-12','SC-13','SC-14','SC-17']) { const u = U[m]; for (const [wi, R] of W.entries()) { let p = 0; for (const P of rows[m] || []) p = Math.max(p, pen(P, R)); if (p < 1) continue; const w = d.walls.filter(w => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > 10)[wi];
  const f = u.fronts[0], n = f.n, off = (w.a[0] - f.a[0]) * n[0] + (w.a[1] - f.a[1]) * n[1]; const ex = w.b[0] - w.a[0], ey = w.b[1] - w.a[1], L = Math.hypot(ex, ey), par = Math.abs((ex * n[0] + ey * n[1]) / L) < 0.05;
  console.log(m, 'wall', w.a.map(Math.round).join(','), '>', w.b.map(Math.round).join(','), 'w', w.w, 'pen', p.toFixed(0), par ? `parallel: centre ${off.toFixed(0)} from front, faces ${(off - w.w / 2).toFixed(0)} / ${(off + w.w / 2).toFixed(0)}` : 'crosses the case'); } }
console.log('--- after move, walls still touched');
const WL = d.walls.filter(w => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > 10);
for (const m of ['SC-13', 'SC-14', 'SC-01', 'SC-09']) { const v = MVX[m] || [0, 0]; for (const [wi, R] of W.entries()) { let p = 0; for (const P of rows[m] || []) p = Math.max(p, pen(P.map(q => [q[0] + v[0], q[1] + v[1]]), R)); if (p >= 1) console.log(m, 'wall', WL[wi].a.map(Math.round).join(','), '>', WL[wi].b.map(Math.round).join(','), 'w', WL[wi].w, 'pen', p.toFixed(0)); } }
