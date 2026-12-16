import fs from 'fs'; import {splitParts, lpOf} from './split2.mjs'; import {TYPES} from './geom.mjs';
const d = JSON.parse(fs.readFileSync('plandata.json', 'utf8')), z = JSON.parse(fs.readFileSync('zone_log.json', 'utf8'));
// ray from a point to wall faces (segments widened by half their width)
const rayHit = (o, n) => { let best = Infinity; for (const w of d.walls) { const ax = w.a[0], ay = w.a[1], bx = w.b[0], by = w.b[1]; const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey); if (L < 1) continue;
  const den = n[0] * ey - n[1] * ex; if (Math.abs(den) < 1e-9) continue; const t = ((ax - o[0]) * ey - (ay - o[1]) * ex) / den, u = ((ax - o[0]) * n[1] - (ay - o[1]) * n[0]) / den;
  if (t > 1 && u >= 0 && u <= 1) { const nx = -ey / L, ny = ex / L, c = Math.abs(n[0] * nx + n[1] * ny) || 1; best = Math.min(best, t - (w.w / 2) / c); } } return best; };
const cases = d.labels.filter(l => l.ax != null);
const rows = [];
for (const l of cases) { const n0 = [l.x - l.ax, l.y - l.ay], nl = Math.hypot(...n0), n = [n0[0] / nl, n0[1] / nl], tg = [-n[1], n[0]];
  const k = Object.keys(z).find(k => z[k].fitSC.placed.some(p => p.mark === l.t)); const p = splitParts(k);
  const L = Math.max(...p.mods.map(m => lpOf(m, 0, 0).L));
  const offs = [-L / 2 + 300, 0, L / 2 - 300]; const dist = offs.map(o => rayHit([l.ax + tg[0] * o + n[0] * 5, l.ay + tg[1] * o + n[1] * 5], n));
  const faces = p.mods.length > 1 ? `${p.mods.length} glazed fronts` : 'front glass'; const ends = TYPES[k].code;
  rows.push({mark: l.t, type: TYPES[k].code, len: Math.round(L), clear: Math.round(Math.min(...dist)), faces}); }
rows.sort((a, b) => a.mark.localeCompare(b.mark)); for (const r of rows) console.log(r.mark, r.type, 'L', r.len, '| clear in front', isFinite(r.clear) ? r.clear + ' mm' : 'open room (>10 m)', '|', r.faces);
