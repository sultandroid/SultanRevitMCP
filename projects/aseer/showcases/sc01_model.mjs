// Builds the Robot model JSON for 11.03_SC_01 to the showcase design basis Rev 01.
// Geometry: Glasbau Hahn frame as in the Rev 1 draft report (Table 3.1 nodes, Table 3.2 bars).
// Usage: node sc01_model.mjs <rev1 text> <out model.json>
import fs from 'fs';
const raw = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map(s => s.replace(/^\s*\|\s*/, '').trim()).filter(s => s && s !== '|');
const find = (re, from = 0) => { for (let i = from; i < raw.length; i++) if (re.test(raw[i])) return i; return -1; };
let i = find(/^SUPPORT$/, find(/^Table 3\.1/)) + 1;
const nodes = [];
while (/^\d+$/.test(raw[i])) { const n = { id: +raw[i], x: +raw[i + 1] / 1000, y: +raw[i + 2] / 1000, z: +raw[i + 3] / 1000 }; i += 4; if (raw[i] === 'Pinned') { n.sup = true; i++; } nodes.push(n); }
i = find(/^MATERIAL$/, find(/^Table 3\.2/)) + 1;
const bars = [];
while (/^\d+$/.test(raw[i]) && /^\d+$/.test(raw[i + 1])) { bars.push({ id: +raw[i], n1: +raw[i + 1], n2: +raw[i + 2], len: +raw[i + 3] / 1000, grp: raw[i + 4], sec: 'SHS 40x40x3' }); i += 7; }
const N = Object.fromEntries(nodes.map(n => [n.id, n]));
const g = 9.80665;
const groups = [...new Set(bars.map(b => b.grp))];
const by = f => bars.filter(f);
const zdeck = 0.195;
const xmin = Math.min(...nodes.map(n => n.x)), xmax = Math.max(...nodes.map(n => n.x));
const ymin = Math.min(...nodes.map(n => n.y)), ymax = Math.max(...nodes.map(n => n.y));
const horiz = b => Math.abs(N[b.n1].z - N[b.n2].z) < 1e-6;
const atZ = (b, z) => horiz(b) && Math.abs(N[b.n1].z - z) < 1e-6;
const alongX = b => Math.abs(N[b.n1].y - N[b.n2].y) < 1e-6;
const alongY = b => Math.abs(N[b.n1].x - N[b.n2].x) < 1e-6;
const deckPerim = by(b => atZ(b, zdeck) && ((alongX(b) && (Math.abs(N[b.n1].y - ymin) < 1e-6 || Math.abs(N[b.n1].y - ymax) < 1e-6)) || (alongY(b) && (Math.abs(N[b.n1].x - xmin) < 1e-6 || Math.abs(N[b.n1].x - xmax) < 1e-6))));
const deckAll = by(b => atZ(b, zdeck));
const zTop = Math.max(...nodes.map(n => n.z));
const pedTop = by(b => atZ(b, zTop));
const sum = a => a.reduce((s, b) => s + b.len, 0);
const Lperim = sum(deckPerim), Ldeck = sum(deckAll), LpedTop = sum(pedTop);
const kN = kg => kg * g; // N
// ---- itemised permanent loads (kg), from the Rev 1 mass table split into items
const items = {
  deckPlateCorian: 176.9,      // 4 mm steel deck plate + 12 mm Corian deck + 12 mm Corian base sides (266.8 - 89.9)
  pedestalCorian: 89.9,        // 12 mm Corian on pedestal sides and top
  glassNet: 539.4,             // laminated 11.52 mm low-iron, 28.8 kg/m2 (582.5 / 1.08)
  glassFittings: 43.1,         // glass clamps, door hinges and lock hardware (was the 8 % in Rev 1; listed item)
  lightboxTop: 0.177e3 / g,    // lightbox and top cover through the glass to the deck perimeter
  equipment: 53.0,             // lighting, drivers, mounts, locks, silica cassettes
};
const payloadKg = 250;         // basis Rev 01 Section 3: 6b target 250 kg (higher than OB211 116 kg)
const line = (list, totalN, dir = 'PZ', sign = -1) => list.map(b => [b.id, dir === 'PX' ? sign * totalN / sum(list) : 0, dir === 'PY' ? sign * totalN / sum(list) : 0, dir === 'PZ' ? sign * totalN / sum(list) : 0]);
// glass eccentricity: glass centre line 5.8 mm in from the case face; deck perimeter member centreline 20 mm in -> e = 14.2 mm outward
const eGlass = 0.0142;
const wGlass = kN(items.glassNet + items.glassFittings + items.lightboxTop) / Lperim; // N/m on the perimeter
// torque about each perimeter bar's own axis; sign set so the glass tips outwards (driver applies MX in local x)
const torque = deckPerim.map(b => {
  const a = N[b.n1], c = N[b.n2];
  // outward normal of this edge
  let nx = 0, ny = 0;
  if (alongX(b)) ny = Math.abs(a.y - ymin) < 1e-6 ? -1 : 1; else nx = Math.abs(a.x - xmin) < 1e-6 ? -1 : 1;
  const tx = (c.x - a.x) / b.len, ty = (c.y - a.y) / b.len;
  // moment vector of a downward load offset outward by e: M = r x F, r = e*n, F = -w*z  ->  M = e*w*(n x -z) = e*w*(-ny, nx, 0)
  const mx = eGlass * wGlass * (-ny), my = eGlass * wGlass * nx;
  return [b.id, mx, my, mx * tx + my * ty]; // global MX, MY (N m/m) and the part along the bar axis (torsion)
});
const loads = {
  G2: [...line(deckAll, kN(items.deckPlateCorian)), ...line(pedTop, kN(items.pedestalCorian))],
  G3: line(deckPerim, kN(items.glassNet + items.glassFittings + items.lightboxTop)),
  G4: line(deckAll, kN(items.equipment)),
  Q: line(pedTop, kN(payloadKg)),
};
const moments = { G3: torque };
// visitor: horizontal at 1100 mm, carried by the glass to the deck edge as a force + couple
const hArm = 1.100 - zdeck, depth = ymax - ymin, length = xmax - xmin;
const edge = (side) => deckPerim.filter(b => side === 'y0' ? alongX(b) && Math.abs(N[b.n1].y - ymin) < 1e-6 : side === 'y1' ? alongX(b) && Math.abs(N[b.n1].y - ymax) < 1e-6 : side === 'x0' ? alongY(b) && Math.abs(N[b.n1].x - xmin) < 1e-6 : alongY(b) && Math.abs(N[b.n1].x - xmax) < 1e-6);
const visitor = (F, axis, s) => {
  const push = axis === 'Y' ? edge(s > 0 ? 'y0' : 'y1') : edge(s > 0 ? 'x0' : 'x1');
  const lee = axis === 'Y' ? edge(s > 0 ? 'y1' : 'y0') : edge(s > 0 ? 'x1' : 'x0');
  const arm = axis === 'Y' ? depth : length, M = F * hArm;
  return [...line(push, F, axis === 'Y' ? 'PY' : 'PX', s), ...line(push, M / arm, 'PZ', 1), ...line(lee, M / arm, 'PZ', -1)];
};
const FvY = Math.max(890, 730 * (length + 0.04)), FvX = Math.max(890, 730 * (depth + 0.04));
loads.LpX = visitor(FvX, 'X', 1); loads.LmX = visitor(FvX, 'X', -1); loads.LpY = visitor(FvY, 'Y', 1); loads.LmY = visitor(FvY, 'Y', -1);
// maintenance 1.5 kN at the deck node nearest the middle, objects removed
const mid = nodes.filter(n => Math.abs(n.z - zdeck) < 1e-6).sort((a, b) => Math.hypot(a.x - (xmin + xmax) / 2, a.y - (ymin + ymax) / 2) - Math.hypot(b.x - (xmin + xmax) / 2, b.y - (ymin + ymax) / 2))[0];
const nodal = { M: [[mid.id, 0, 0, -1500]] };
// seismic, basis Rev 01 Section 6: Fp = 0.025 Wp (z/h = 0, basement slab), Ev = 0.017 D in the combinations
const kh = 0.025, ev = 0.017;
const seis = (dir) => {
  const out = [];
  for (const k of ['G2', 'G3', 'G4', 'Q']) for (const r of loads[k]) { const w = Math.abs(r[3]); out.push([r[0], dir === 'X' ? kh * w : 0, dir === 'Y' ? kh * w : 0, 0]); }
  return out;
};
loads.EX = seis('X'); loads.EY = seis('Y');
const cases = [
  { no: 1, key: 'G1', name: 'G1 Steel frame self weight (actual, no factor)', nature: 'perm', dead: [0, 0, -1] },
  { no: 2, key: 'G2', name: 'G2 Deck plate, Corian deck, base sides and pedestal Corian', nature: 'perm' },
  { no: 3, key: 'G3', name: 'G3 Glass, glass fittings and lightbox on the deck perimeter, with eccentricity torque', nature: 'perm' },
  { no: 4, key: 'G4', name: 'G4 Equipment: lighting, drivers, mounts, locks, silica', nature: 'perm' },
  { no: 5, key: 'Q', name: 'Q Payload 250 kg on the pedestal top', nature: 'live' },
  { no: 6, key: 'LpX', name: `L Visitor ${(FvX / 1000).toFixed(2)} kN +X at 1100`, nature: 'live' },
  { no: 7, key: 'LmX', name: `L Visitor ${(FvX / 1000).toFixed(2)} kN -X at 1100`, nature: 'live' },
  { no: 8, key: 'LpY', name: `L Visitor ${(FvY / 1000).toFixed(2)} kN +Y at 1100`, nature: 'live' },
  { no: 9, key: 'LmY', name: `L Visitor ${(FvY / 1000).toFixed(2)} kN -Y at 1100`, nature: 'live' },
  { no: 10, key: 'M', name: 'M Maintenance 1.5 kN on the deck, objects removed', nature: 'live' },
  { no: 11, key: 'EX', name: 'Eh X: Fp = 0.025 Wp', nature: 'seis', dead: [kh, 0, 0] },
  { no: 12, key: 'EY', name: 'Eh Y: Fp = 0.025 Wp', nature: 'seis', dead: [0, kh, 0] },
];
const G = f => [[1, f], [2, f], [3, f], [4, f]];
const combos = [
  { no: 20, name: 'SLS D', type: 'SLS', f: G(1) },
  { no: 21, name: 'SLS D + Q', type: 'SLS', f: [...G(1), [5, 1]] },
  { no: 22, name: 'SLS D + M', type: 'SLS', f: [...G(1), [10, 1]] },
  { no: 23, name: 'SLS D + Q + L+Y', type: 'SLS', f: [...G(1), [5, 1], [8, 1]] },
  { no: 30, name: '1.4D', type: 'ULS', f: G(1.4) },
  { no: 31, name: '1.2D + 1.6Q', type: 'ULS', f: [...G(1.2), [5, 1.6]] },
  { no: 32, name: '1.2D + 1.6Q + 1.6L+X', type: 'ULS', f: [...G(1.2), [5, 1.6], [6, 1.6]] },
  { no: 33, name: '1.2D + 1.6Q + 1.6L-X', type: 'ULS', f: [...G(1.2), [5, 1.6], [7, 1.6]] },
  { no: 34, name: '1.2D + 1.6Q + 1.6L+Y', type: 'ULS', f: [...G(1.2), [5, 1.6], [8, 1.6]] },
  { no: 35, name: '1.2D + 1.6Q + 1.6L-Y', type: 'ULS', f: [...G(1.2), [5, 1.6], [9, 1.6]] },
  { no: 36, name: '1.2D + 1.6M', type: 'ULS', f: [...G(1.2), [10, 1.6]] },
  { no: 40, name: '1.217D + Q + EX', type: 'ULS', f: [...G(1.2 + ev), [5, 1], [11, 1]] },
  { no: 41, name: '1.217D + Q - EX', type: 'ULS', f: [...G(1.2 + ev), [5, 1], [11, -1]] },
  { no: 42, name: '1.217D + Q + EY', type: 'ULS', f: [...G(1.2 + ev), [5, 1], [12, 1]] },
  { no: 43, name: '1.217D + Q - EY', type: 'ULS', f: [...G(1.2 + ev), [5, 1], [12, -1]] },
  { no: 44, name: '0.883D + EX', type: 'ULS', f: [...G(0.9 - ev), [11, 1]] },
  { no: 45, name: '0.883D - EX', type: 'ULS', f: [...G(0.9 - ev), [11, -1]] },
  { no: 46, name: '0.883D + EY', type: 'ULS', f: [...G(0.9 - ev), [12, 1]] },
  { no: 47, name: '0.883D - EY', type: 'ULS', f: [...G(0.9 - ev), [12, -1]] },
];
const model = { units: 'm, N', material: { name: 'S235', E: 2.0e11, fy: 2.35e8, fu: 3.6e8, rho: 7850 }, nodes, bars, supports: nodes.filter(n => n.sup).map(n => n.id), loads, moments, nodal, cases, combos,
  meta: { items, payloadKg, eGlass, wGlass, FvX, FvY, hArm, kh, ev, maintNode: mid.id, Lperim, Ldeck, LpedTop, groups, zTop } };
fs.writeFileSync(process.argv[3], JSON.stringify(model, null, 1));
console.log(`nodes ${nodes.length}, bars ${bars.length}, supports ${model.supports.length}, groups ${groups.join(', ')}`);
console.log(`perimeter ${Lperim.toFixed(3)} m, deck bars ${Ldeck.toFixed(3)} m, pedestal top ${LpedTop.toFixed(3)} m at z ${zTop}`);
console.log(`glass line load ${(wGlass / 1000).toFixed(3)} kN/m, torque ${(eGlass * wGlass).toFixed(1)} N m/m; visitor X ${FvX.toFixed(0)} N, Y ${FvY.toFixed(0)} N; maint node ${mid.id}`);
