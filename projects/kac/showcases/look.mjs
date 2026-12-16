import fs from 'fs'; import {call} from './rpc.mjs';
const z=JSON.parse(fs.readFileSync('zone_log.json','utf8')); const key=process.argv[2]; const e=z[key];
const SC=e.fitSC.placed[0].id, SW=e.fitSW?.placed[0]?.id; const ids=[SC,SW].filter(Boolean);
const bb={}; for(const id of ids) bb[id]=(await call('get_element',{element_id:id})).bounding_box;
const b={min:{},max:{}}; for(const q of ['x','y','z']){b.min[q]=Math.min(...ids.map(i=>bb[i].min[q]));b.max[q]=Math.max(...ids.map(i=>bb[i].max[q]));}
const el=await call('get_element',{element_id:SC}); const r=el.location.rotation_deg*Math.PI/180, nx=-Math.cos(r), ny=-Math.sin(r);
const c={x:(b.min.x+b.max.x)/2,y:(b.min.y+b.max.y)/2,z:(b.min.z+b.max.z)/2}, d=12000; const tag=process.argv[3]||'';
const views=await call('list_views',{}); const old=(views.views||views).filter(v=>v.name.startsWith('3D - Look '+key)).map(v=>v.id); if(old.length) await call('delete_elements',{element_ids:old});
const out=[];
for(const [nm,eye] of [['front',{x:c.x+nx*d+ny*d*0.6,y:c.y+ny*d-nx*d*0.6,z:c.z+d*0.45}],['top',{x:c.x+nx*d*0.3,y:c.y+ny*d*0.3,z:c.z+d*1.2}],['back',{x:c.x-nx*d+ny*d*0.6,y:c.y-ny*d-nx*d*0.6,z:c.z+d*0.6}]]){
 const v=await call('create_3d_view',{name:`3D - Look ${key} ${nm}`,eye,target:c,box_min:{x:b.min.x-100,y:b.min.y-100,z:-20},box_max:{x:b.max.x+100,y:b.max.y+100,z:b.max.z+100}});
 await call('isolate_in_view',{view_id:v.id,element_ids:ids}); await call('set_view_display',{view_id:v.id,style:'ShadingWithEdges'});
 await call('set_element_overrides',{view_id:v.id,element_ids:[SC],surface_fill_color:{r:70,g:130,b:200}}); if(SW) await call('set_element_overrides',{view_id:v.id,element_ids:[SW],surface_fill_color:{r:165,g:165,b:165}});
 const img=await call('export_view_image',{view_id:v.id,pixel_size:1200}); const f=`look_${key}_${nm}${tag}.png`; fs.writeFileSync(f,Buffer.from(img.data_base64,'base64')); out.push(f); }
console.log(e.fitSC.placed[0].mark, out.join(' '));
