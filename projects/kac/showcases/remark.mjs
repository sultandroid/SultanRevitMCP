import fs from 'fs'; import {call} from './rpc.mjs';
const z = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')), M = JSON.parse(fs.readFileSync('marks_map.json', 'utf8')); const only = process.argv.slice(2);
const sfx = {fitSC: '', fitSW: '-SW', stSC: '-SC-STL', stSW: '-SW-STL'}, cm = {fitSC: 'showcase fit-out, zone model', fitSW: 'setwork fit-out, zone model', stSC: 'showcase steel SHS 50x50x3, zone model', stSW: 'setwork steel SHS 80x80x3 / SHS 50x50x3, zone model'};
let n = 0; for (const [k, e] of Object.entries(z)) { if (only.length && !only.includes(k)) continue; for (const g of Object.keys(sfx)) for (const p of (e[g]?.placed || [])) { const old = p.mark.replace(/-(SW|SC-STL|SW-STL)$/, '');
  await call('set_parameter', {element_id: p.id, parameter_name: 'Mark', value: (M[old] || old) + sfx[g]}); await call('set_parameter', {element_id: p.id, parameter_name: 'Comments', value: `${cm[g]} | ${M[old] || old} | design ref ${old}`}); n++; } }
console.log('re-marked', n);
