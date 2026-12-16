import fs from 'fs'; import {call} from './rpc.mjs'; import {splitParts} from './split2.mjs'; import {TYPES} from './geom.mjs';
const z = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')), L2 = JSON.parse(fs.readFileSync('lod200_log.json', 'utf8')); const MV = JSON.parse(fs.readFileSync('mv.json', 'utf8'));   // LOD 200 location corrections + set-out moves (17 Dec 2026)
const MARKS = JSON.parse(fs.readFileSync('marks_map.json', 'utf8'));
const vOf = r => [-r.u[1], r.u[0]]; const cor = r => { const v = vOf(r); return [[r.s0, r.t0], [r.s1, r.t0], [r.s1, r.t1], [r.s0, r.t1]].map(([s, t]) => [s * r.u[0] + t * v[0], s * r.u[1] + t * v[1]]); };
const out = {boxes: [], glass: [], labels: [], walls: [], cols: [], grids: []};
for (const k of Object.keys(TYPES)) { const p = splitParts(k), o2 = L2[k].origin_local;
  for (const q of z[k].fitSC.placed) { const e = await call('get_element', {element_id: q.id}); const r = e.location.rotation_deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const base = L2[k].placed.find(x => x.mark === q.mark).loc, mv = MV[q.mark] || [0, 0]; const W = ([x, y]) => [base.x + mv[0] + c * (x - o2[0]) - s * (y - o2[1]), base.y + mv[1] + s * (x - o2[0]) + c * (y - o2[1])];
    // footprint: every box at its plan outline; setwork first, showcase on top
    for (const B of p.setwork.bodies) if (B.z0 < 3200) out.boxes.push({g: 'SW', pts: cor(B).map(W)});
    for (const B of p.setwork.bodies) if (B.z0 >= 3200) out.boxes.push({g: 'SWH', pts: cor(B).map(W)});
    for (const B of p.showcase.bodies) if (B.z0 < 10) out.boxes.push({g: 'SC', pts: cor(B).map(W)});
    for (const G of p.showcase.glass) { const P = cor(G).map(W); out.glass.push(P); }
    // label on the visitor side: from the plinth centre toward the glass-zone centre, 900 mm out past the case front
    const cen = P => [P.reduce((t, q) => t + q[0], 0) / P.length, P.reduce((t, q) => t + q[1], 0) / P.length];
    const pl = p.showcase.bodies.filter(B => B.z0 < 10).map(B => cor(B).map(W)), gl = p.showcase.glass.map(G => cor(G).map(W));
    if (k !== 'B' && pl.length && gl.length) { const all = pl.flat(), c0 = cen(all), g0 = cen(gl.flat()); let dx = g0[0] - c0[0], dy = g0[1] - c0[1], n = Math.hypot(dx, dy);
      if (n < 1) { out.labels.push({t: (MARKS[q.mark] || q.mark) + String.fromCharCode(10) + '(' + q.mark + ')', x: c0[0], y: c0[1], ax: c0[0], ay: c0[1]}); } else { dx /= n; dy /= n; const reach = Math.max(...all.map(([x, y]) => (x - c0[0]) * dx + (y - c0[1]) * dy));
        out.labels.push({t: (MARKS[q.mark] || q.mark) + String.fromCharCode(10) + '(' + q.mark + ')', x: c0[0] + dx * (reach + 1100), y: c0[1] + dy * (reach + 1100), ax: c0[0] + dx * reach, ay: c0[1] + dy * reach}); } }
    else { const bb = e.bounding_box; out.labels.push({t: (MARKS[q.mark] || q.mark) + String.fromCharCode(10) + '(' + q.mark + ')', x: (bb.min.x + bb.max.x) / 2, y: (bb.min.y + bb.max.y) / 2}); } } }
const ids = async cat => { const o = []; let off = 0; for (;;) { const r = await call('query_elements', {category: cat, limit: 500, offset: off}); o.push(...r.elements); off += r.returned; if (!r.returned || off >= r.total) break; } return o; };
for (const w of await ids('OST_Walls')) { const e = await call('get_element', {element_id: w.id}); const l = e.location; if (!l?.start) continue; const m = /(\d+)mm/.exec(w.name), wd = m ? +m[1] : /8"/.test(w.name) ? 203 : 150; out.walls.push({a: [l.start.x, l.start.y], b: [l.end.x, l.end.y], w: wd}); }
for (const cl of [...await ids('OST_Columns'), ...await ids('OST_StructuralColumns')]) { const e = await call('get_element', {element_id: cl.id}); if (e.bounding_box) out.cols.push(e.bounding_box); }
const g = await call('inspect_datums', {}); out.grids = g.grids_in_host_coordinates.map(x => ({n: x.name, a: [x.start.x, x.start.y], b: [x.end.x, x.end.y]}));
out.axes = [{a: [-17596, -14322], b: [-271, -14322], t: 'CL hall'}, {a: [-9740.5, -10600], b: [-9740.5, -18000], t: 'CL hall'}, {a: [5766, -8879], b: [5766, -12700], t: 'CL lobby'}, {a: [18500, -8879], b: [18500, -11000], t: 'CL'}, {a: [15352.5, -18300], b: [15352.5, -21347], t: 'CL columns'}];
fs.writeFileSync('plandata.json', JSON.stringify(out)); console.log('boxes', out.boxes.length, 'glass', out.glass.length, 'walls', out.walls.length, 'cols', out.cols.length, 'grids', out.grids.length);
