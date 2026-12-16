import fs from 'fs'; import {call} from './rpc.mjs';
const views=(await call('list_views',{})); const vv=(views.views||views).filter(v=>/^3D - Boxes /.test(v.name)).map(v=>v.id); if(vv.length) await call('delete_elements',{element_ids:vv}); console.log('old views',vv.length);
const z=JSON.parse(fs.readFileSync('zone_log.json','utf8')); const dir='C:/Users/user/OneDrive - SAMAYA INVESTMENT/Samaya/Technical Office/Bim Unit/King Abdullah Center project/Design Files/Steel';
const BLUE={r:70,g:130,b:200}, GRAY={r:165,g:165,b:165};
const SC=[],SW=[],byMark={};
for(const k of Object.keys(z)){ for(const p of (z[k].fitSC?.placed||[])){SC.push(p.id);byMark[p.mark]=p.id;} for(const p of (z[k].fitSW?.placed||[])){SW.push(p.id);byMark[p.mark]=p.id;} }
const bb={}; for(const id of [...SC,...SW]){ bb[id]=(await call('get_element',{element_id:id})).bounding_box; }
const union=ids=>{const b={min:{x:1e12,y:1e12,z:1e12},max:{x:-1e12,y:-1e12,z:-1e12}}; for(const id of ids)for(const q of ['x','y','z']){b.min[q]=Math.min(b.min[q],bb[id].min[q]);b.max[q]=Math.max(b.max[q],bb[id].max[q]);} return b;};
const out=[];
async function shot(name, ids, eye, target, bm, bx, px=1400){
 const v=await call('create_3d_view',{name,eye,target,box_min:bm,box_max:bx});
 await call('isolate_in_view',{view_id:v.id,element_ids:ids}); await call('set_view_display',{view_id:v.id,style:'ShadingWithEdges'});
 const s=ids.filter(i=>SC.includes(i)), w=ids.filter(i=>SW.includes(i));
 if(s.length) await call('set_element_overrides',{view_id:v.id,element_ids:s,surface_fill_color:BLUE});
 if(w.length) await call('set_element_overrides',{view_id:v.id,element_ids:w,surface_fill_color:GRAY});
 const img=await call('export_view_image',{view_id:v.id,pixel_size:px}); const f=`${dir}/${name.replace(/^3D - /,'').replace(/[^A-Za-z0-9]+/g,'_')}.png`;
 fs.writeFileSync(f,Buffer.from(img.data_base64,'base64')); out.push(f); console.log(v.id,f); }
const all=[...SC,...SW], b=union(all), c={x:(b.min.x+b.max.x)/2,y:(b.min.y+b.max.y)/2,z:1500}, D=Math.max(b.max.x-b.min.x,b.max.y-b.min.y);
const pad=v=>({min:{x:v.min.x-100,y:v.min.y-100,z:-20},max:{x:v.max.x+100,y:v.max.y+100,z:v.max.z+100}});
let P=pad(b); await shot("3D - Boxes All Showcases",all,{x:c.x-D*0.7,y:c.y-D*0.9,z:D*0.8},c,P.min,P.max,1800);
for(const m of ['SC-01','SC-11']){ const ids=[byMark[m],byMark[m+'-SW']].filter(Boolean); const e=await call('get_element',{element_id:byMark[m]}); const bb2=union(ids);
 const r=e.location.rotation_deg*Math.PI/180, nx=-Math.cos(r), ny=-Math.sin(r), cc={x:(bb2.min.x+bb2.max.x)/2,y:(bb2.min.y+bb2.max.y)/2,z:(bb2.min.z+bb2.max.z)/2}, d=11000;
 const P2=pad(bb2); await shot(`3D - Boxes ${m}`,ids,{x:cc.x+nx*d+ny*d*0.6,y:cc.y+ny*d-nx*d*0.6,z:cc.z+d*0.45},cc,P2.min,P2.max,1200); }

fs.writeFileSync('boxes.json',JSON.stringify(out));
