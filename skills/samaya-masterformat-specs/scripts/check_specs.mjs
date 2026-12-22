#!/usr/bin/env node
// Check specification content before issue. node check_specs.mjs <content.mjs> ["extra banned regex"]     exit 1 on a finding
import path from 'path';import {pathToFileURL} from 'url';
const {S}=await import(pathToFileURL(path.resolve(process.argv[2]))),bad=[],extra=process.argv[3]&&new RegExp(process.argv[3]),nos=new Set(S.map(s=>s.no));let tbc=0;
const ban=[[/[\u2013\u2014]/,'long dash'],[/[\u2190-\u21ff]/,'arrow'],[/\u00a7/,'section sign'],[/\b(ZD|RP)-\d+/,'internal code'],[/\b\d{6}\b/,'unspaced 6-digit number'],[/\bentire building\b|\bwhole building\b/i,'scope too wide'],[/\bas required\b|\bas necessary\b|\bif found defective\b/i,'open-ended duty'],...(extra?[[extra,'project ban']]:[])];
if(nos.size!==S.length)bad.push('duplicate section number');
for(const s of S){const at=(t,w)=>{if((t.match(/TBC/g)||[]).length)tbc++;for(const [r,n] of ban)if(r.test(t))bad.push(`${s.no} ${w}: ${n}: ${t.slice(0,80)}`)};
 if(!/^\d\d \d\d \d\d(\.\d\d)?$/.test(s.no))bad.push('number format '+s.no);if(s.p.length!==3||s.p.some(a=>!a.length))bad.push(s.no+' must have 3 filled parts');if(s.p[0][0][0]!=='SUMMARY')bad.push(s.no+' Part 1 must start with SUMMARY');
 const seen=new Set();for(const [t,items] of s.p.flat()){if(seen.has(t))bad.push(`${s.no} article twice: ${t}`);seen.add(t);if(!items.length)bad.push(`${s.no} empty article ${t}`);
  for(const x of items){if(typeof x==='string')at(x,t);else if(x.w){if(Math.abs(x.w.reduce((a,b)=>a+b,0)-170)>.5)bad.push(`${s.no} ${t}: table widths`);x.r.forEach(q=>{if(q.length!==x.w.length)bad.push(`${s.no} ${t}: row ${q[0]}`);q.forEach(c=>at(c,t))})}else{at(x[0],t);x[1].forEach(q=>at(q,t));if(t==='RELATED SECTIONS')x[1].forEach(q=>{const m=q.match(/^\d\d \d\d \d\d(\.\d\d)?/);if(m&&!nos.has(m[0]))console.log(`note: ${s.no} refers to ${m[0]}, which is not in this set`)})}}}}
console.log(`${S.length} sections, ${tbc} lines with TBC, ${bad.length} findings`);bad.forEach(b=>console.log(' - '+b));process.exit(bad.length?1:0);
