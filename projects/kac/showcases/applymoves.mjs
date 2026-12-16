import fs from 'fs'; import {call} from './rpc.mjs';
const z = JSON.parse(fs.readFileSync('zone_log.json', 'utf8')), mv = JSON.parse(fs.readFileSync('setout_moves.json', 'utf8'));
for (const [mark, [dx, dy]] of Object.entries(mv)) { const ids = [];
  for (const e of Object.values(z)) for (const g of ['fitSC', 'fitSW', 'stSC', 'stSW']) for (const p of (e[g]?.placed || [])) if (p.mark === mark || p.mark.startsWith(mark + '-')) ids.push(p.id);
  if (!ids.length) continue; await call('move_elements', {element_ids: ids, dx_mm: dx, dy_mm: dy}); console.log(mark, ids.length, 'moved', dx, dy); }
