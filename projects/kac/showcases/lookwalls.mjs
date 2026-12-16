import fs from 'fs'; import {call} from './rpc.mjs';
const z = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')); const SC = z.H.fitSC.placed[0].id, SW = z.H.fitSW.placed[0].id; const W = [2209604, 2428607, 2443602];
const D = 'C:/Users/user/OneDrive - SAMAYA INVESTMENT/Samaya/Technical Office/Bim Unit/King Abdullah Center project/Design Files/Steel';
const views = await call('list_views', {}); const old = (views.views || views).filter(v => v.name.startsWith('3D - SC-17 in alcove')).map(v => v.id); if (old.length) await call('delete_elements', {element_ids: old});
const c = {x: 15308, y: -20277, z: 1800}, bm = {x: 11800, y: -21700, z: -20}, bx = {x: 18800, y: -18500, z: 4800};
for (const [nm, eye] of [['visitor side', {x: c.x - 4000, y: c.y + 11000, z: 6500}], ['from above', {x: c.x - 3000, y: c.y + 3000, z: 14000}]]) {
  const v = await call('create_3d_view', {name: `3D - SC-17 in alcove ${nm}`, eye, target: c, box_min: bm, box_max: bx});
  await call('isolate_in_view', {view_id: v.id, element_ids: [SC, SW, ...W]}); await call('set_view_display', {view_id: v.id, style: 'ShadingWithEdges'});
  await call('set_element_overrides', {view_id: v.id, element_ids: [SC], surface_fill_color: {r: 70, g: 130, b: 200}});
  await call('set_element_overrides', {view_id: v.id, element_ids: [SW], surface_fill_color: {r: 165, g: 165, b: 165}});
  await call('set_element_overrides', {view_id: v.id, element_ids: W, surface_fill_color: {r: 225, g: 215, b: 195}, surface_transparency: 35});
  const img = await call('export_view_image', {view_id: v.id, pixel_size: 1400}); const f = `${D}/SC_17_in_alcove_${nm.replace(' ', '_')}.png`; fs.writeFileSync(f, Buffer.from(img.data_base64, 'base64')); console.log(f); }
