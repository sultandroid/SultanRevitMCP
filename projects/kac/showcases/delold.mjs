import fs from 'fs'; import {call} from './rpc.mjs';
const L = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')); const ks = process.argv.slice(2);
const del = ks.flatMap(k => L[k].old || []); let n = 0;
for (const id of del) { try { await call('delete_elements', {element_ids: [id]}); n++; } catch (e) {} }
console.log('deleted', n, 'of', del.length);
