import fs from 'fs'; import {call} from './rpc.mjs'; import {splitParts, lpOf} from './split2.mjs'; import {TYPES} from './geom.mjs';
const z = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')), L2 = JSON.parse(fs.readFileSync('lod200_log.json', 'utf8')); const MV = JSON.parse(fs.readFileSync('mv.json', 'utf8'));   // LOD 200 location corrections + set-out moves (17 Dec 2026)
const vOf = r => [-r.u[1], r.u[0]]; const out = {};
for (const k of Object.keys(TYPES)) { const p = splitParts(k), o2 = L2[k].origin_local;
  for (const q of z[k].fitSC.placed) { const e = await call('get_element', {element_id: q.id}); const rot = e.location.rotation_deg, r = rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const base = L2[k].placed.find(x => x.mark === q.mark).loc, mv = MV[q.mark] || [0, 0]; const W = ([x, y]) => [base.x + mv[0] + c * (x - o2[0]) - s * (y - o2[1]), base.y + mv[1] + s * (x - o2[0]) + c * (y - o2[1])];
    const fronts = p.mods.map(m => { const P = m.P, v = vOf(P), {L} = lpOf(m, 0, 0); const pt = (l, d) => { let s_, t_; if (m.front[0] === 't') { s_ = P.s0 + l; t_ = m.front === 't0' ? P.t0 + d : P.t1 - d; } else { t_ = P.t0 + l; s_ = m.front === 's0' ? P.s0 + d : P.s1 - d; } return W([s_ * P.u[0] + t_ * v[0], s_ * P.u[1] + t_ * v[1]]); };
      const a = pt(0, 0), b = pt(L, 0), f = pt(L / 2, -100), mid = pt(L / 2, 0); return {a: a.map(Math.round), b: b.map(Math.round), n: [(f[0] - mid[0]) / 100, (f[1] - mid[1]) / 100].map(x => +x.toFixed(3)), L: Math.round(L)}; });
    const all = p.all.map(B => { const v = vOf(B); return [[B.s0, B.t0], [B.s1, B.t0], [B.s1, B.t1], [B.s0, B.t1]].map(([s_, t_]) => W([s_ * B.u[0] + t_ * v[0], s_ * B.u[1] + t_ * v[1]])); }).flat();
    const xs = all.map(q => q[0]), ys = all.map(q => q[1]);
    out[q.mark] = {type: k, id: q.id, rot, loc: [Math.round(e.location.x ?? e.location.point?.x ?? 0), Math.round(e.location.y ?? e.location.point?.y ?? 0)], cen: [Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Math.round((Math.min(...ys) + Math.max(...ys)) / 2)], bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round), fronts}; } }
fs.writeFileSync('units.json', JSON.stringify(out, null, 1));
for (const [m, u] of Object.entries(out).sort()) console.log(m, u.type, 'rot', u.rot, 'cen', u.cen.join(','), 'fronts', u.fronts.map(f => `[${f.a}]-[${f.b}] n(${f.n})`).join(' ; '));
