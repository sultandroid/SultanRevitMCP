import fs from 'fs';
const U = JSON.parse(fs.readFileSync('units.json', 'utf8')), d = JSON.parse(fs.readFileSync('plandata.json', 'utf8'));
const Cx = -9740.5, topFace = -10809 - 101.5, botFace = -17835 + 101.5, Cy = (topFace + botFace) / 2, midTop = -11693 - 101.5, midBot = 2 * Cy - midTop;
const fy = m => U[m].fronts[U[m].fronts.length - 1].a[1]; const mv = {};
const set = (m, dx, dy) => mv[m] = [Math.round(dx * 10) / 10, Math.round(dy * 10) / 10];
const cx = {}; for (const [a, b] of [['SC-01', 'SC-04'], ['SC-02', 'SC-03'], ['SC-05', 'SC-06']]) { const mx = (U[a].cen[0] + U[b].cen[0]) / 2; cx[a] = cx[b] = Cx - mx; }
set('SC-01', cx['SC-01'], topFace - fy('SC-01')); set('SC-02', cx['SC-02'], topFace - fy('SC-02')); set('SC-03', cx['SC-03'], botFace - fy('SC-03')); set('SC-04', cx['SC-04'], botFace - fy('SC-04'));
set('SC-05', cx['SC-05'], midTop - fy('SC-05')); set('SC-06', cx['SC-06'], midBot - fy('SC-06'));
{ const mx = (U['SC-07'].cen[0] + U['SC-08'].cen[0]) / 2; set('SC-07', Cx - mx, Cy - U['SC-07'].cen[1]); set('SC-08', Cx - mx, Cy - U['SC-08'].cen[1]); }
for (const m of ['SC-09', 'SC-10']) { const n = U[m].fronts[0].n; set(m, n[0] * 81, n[1] * 81); }
{ const f = (U['SC-11'].fronts[0].a[1] + U['SC-12'].fronts[0].a[1]) / 2; set('SC-11', 38.5, f - U['SC-11'].fronts[0].a[1]); set('SC-12', -39, f - U['SC-12'].fronts[0].a[1]); }
set('SC-13', -64.5, 0); set('SC-14', -40.5, 0); set('SC-17', (12098 + 18429) / 2 - U['SC-17'].cen[0], 32);
console.log('hall Cx', Cx, 'Cy', Cy, 'top face', topFace, 'bottom face', botFace, 'mid partitions', midTop, midBot, '(bottom mid partition now', -17084 + 101.5, ')');
for (const [m, v] of Object.entries(mv)) console.log(m, v.join(', '));
fs.writeFileSync('setout_moves.json', JSON.stringify(mv, null, 1));
