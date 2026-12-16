// Build the zone model in Revit: 4 families per type, placed at the LOD 200 origin, old instances kept for deletion after the check.
import fs from 'fs'; import {call} from './rpc.mjs'; import {TYPES} from './geom.mjs'; import {buildType} from './zones.mjs';
const GF = 1243357, TEMPLATE = 'C:/ProgramData/Autodesk/RVT 2026/Family Templates/English/Metric Generic Model.rft';
const SAVE = 'C:/Users/user/OneDrive - SAMAYA INVESTMENT/Samaya/Technical Office/Bim Unit/King Abdullah Center project/Revit Files/Families';
const log200 = JSON.parse(fs.readFileSync('lod200_log.json', 'utf8')), sp2 = JSON.parse(fs.readFileSync('split2_log.json', 'utf8')), s5 = JSON.parse(fs.readFileSync('steel5_log.json', 'utf8'));
const M = {...JSON.parse(fs.readFileSync('lod350_log.json', 'utf8'))._mats, ...JSON.parse(fs.readFileSync('steel2_log.json', 'utf8'))._mats};
const log = fs.existsSync('zone_log.json') ? JSON.parse(fs.readFileSync('zone_log.json', 'utf8')) : {};
const MV = JSON.parse(fs.readFileSync('mv.json', 'utf8'));   // LOD 200 location corrections + set-out moves (17 Dec 2026)
const MARKS = JSON.parse(fs.readFileSync('marks_map.json', 'utf8'));   // type-and-size marks (17 Dec 2026); design numbers kept in Comments
const KG = {'SHS 50x50x3': 4.25, 'SHS 80x80x3': 7.07};
const keys = process.argv.slice(2).filter(a => /^[A-H]$/.test(a));
for (const key of (keys.length ? keys : Object.keys(TYPES))) {
  const T = TYPES[key]; const o = buildType(key);
  const Q = [-60000, -40000 - Object.keys(TYPES).indexOf(key) * 9000, 0], toW = q => ({x: Q[0] + q.x, y: Q[1] + q.y, z: Q[2] + q.z});
  const sol = a => a.map(s => ({profile: s.profile.map(toW), ...(s.hole ? {hole: s.hole.map(toW)} : {}), direction: s.direction, length_mm: s.length_mm, material_id: M[s._mat]}));
  const prev = JSON.parse(fs.readFileSync('zone_log_prev.json', 'utf8'))[key]; const base = prev.fitSC.placed;   // marks + rotation from the current zone instances
  const old = ['fitSC', 'fitSW', 'stSC', 'stSW'].flatMap(g => (prev[g]?.placed || []).map(p => p.id));
  const placeAll = async (solids, famName, suffix, comment) => {
    if (!solids.length) return null;
    const ds = await call('create_direct_shape', {category: 'OST_GenericModel', name: famName, solids: sol(solids)}, 590000);
    const mk = await call('make_unit_family', {element_ids: [ds.id], family_name: famName, template_path: TEMPLATE, save_dir: SAVE, level_id: GF, comments: comment}, 590000);
    const mm = [mk.origin_mm[0] - Q[0], mk.origin_mm[1] - Q[1], mk.origin_mm[2] - Q[2]], m2 = log200[key].origin_local, d = [mm[0] - m2[0], mm[1] - m2[1], mm[2] - m2[2]];
    await call('delete_elements', {element_ids: [mk.id]}); const placed = [];
    for (const q of base) {
      const L0 = log200[key].placed.find(p => p.mark === q.mark).loc, mv = MV[q.mark] || [0, 0]; const L2 = {x: L0.x + mv[0], y: L0.y + mv[1], z: L0.z};
      const e = await call('get_element', {element_id: q.id}); const r = e.location.rotation_deg * Math.PI / 180;
      const loc = {x: L2.x + d[0] * Math.cos(r) - d[1] * Math.sin(r), y: L2.y + d[0] * Math.sin(r) + d[1] * Math.cos(r), z: L2.z + d[2]};
      const n = await call('place_family_instance', {family_type_id: mk.type_id, location: loc, rotation_deg: e.location.rotation_deg, level_id: GF});
      await call('set_parameter', {element_id: n.id, parameter_name: 'Mark', value: (MARKS[q.mark] || q.mark) + suffix});
      await call('set_parameter', {element_id: n.id, parameter_name: 'Comments', value: `${comment} | ${MARKS[q.mark] || q.mark} | design ref ${q.mark}`});
      placed.push({mark: q.mark + suffix, id: n.id});
    }
    return {type_id: mk.type_id, placed};
  };
  const tally = a => { const t = {}; for (const s of a) { const k = s._sec; t[k] = t[k] || {n: 0, m: 0}; t[k].n++; t[k].m += (s._len || 0) / 1000; } return t; };
  const entry = {code: T.code, old, tally: {sc: tally(o.stSC), sw: tally(o.stSW)}};
  entry.fitSC = await placeAll(o.fitSC, `SF-SC-${T.code}_Showcase_LOD350`, '', 'showcase fit-out, zone model');
  entry.fitSW = await placeAll(o.fitSW, `SF-SC-${T.code}_Setwork_LOD350`, '-SW', 'setwork fit-out, zone model');
  entry.stSC = await placeAll(o.stSC, `SF-SC-${T.code}_SC-Steel_LOD350`, '-SC-STL', 'showcase steel SHS 50x50x3, zone model');
  entry.stSW = await placeAll(o.stSW, `SF-SC-${T.code}_SW-Steel_LOD350`, '-SW-STL', 'setwork steel SHS 80x80x3 / SHS 50x50x3, zone model');
  log[key] = entry; fs.writeFileSync('zone_log.json', JSON.stringify(log, null, 1));
  console.log(`${key} ${T.code}: placed fit SC ${entry.fitSC?.placed.length || 0}, fit SW ${entry.fitSW?.placed.length || 0}, steel SC ${entry.stSC?.placed.length || 0}, steel SW ${entry.stSW?.placed.length || 0}`);
}
// delete the previous zone instances once all types are placed
const L = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')); const keep = new Set(Object.values(L).flatMap(e => ['fitSC','fitSW','stSC','stSW'].flatMap(g => (e[g]?.placed || []).map(p => p.id))));
const del = Object.entries(L).filter(([k]) => !keys.length || keys.includes(k)).flatMap(([, e]) => e.old || []).filter(id => !keep.has(id));
for (let i = 0; i < del.length; i += 50) { try { await call('delete_elements', {element_ids: del.slice(i, i + 50)}); } catch (e) { console.log('delete', e.message.slice(0, 200)); } }
console.log('deleted old', del.length);
