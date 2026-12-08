// Robot model JSON for 12.04_SC_01 (Type 4-A, G12 large, 1400 x 800 x 2000) to the showcase design basis Rev 01.
// Geometry: GBH structural assembly 12.04_SC_03 Rev 0 (19.10.2026; same Type 4 frame as SC_01): tube frame 1384 x 780 outer,
// 931 high, SHS 40x40x2 S235; supports X 100 / 1284, Y 80 / 680 from the outer corner; mid-height level Z 485 (section C-C).
// Hood, actuators, levellers and floor fixings: GBH A-1809 sheets 1 and 2 (31.10.2026).
// Usage: node t4a_model.mjs <out model.json>
import fs from 'fs';
const g = 9.80665, kN = kg => kg * g;
const t = 0.040;                       // SHS 40
const Lx = 1.384 - t, Ly = 0.780 - t;  // centreline 1.344 x 0.740 (outer 1384 x 780 minus one tube)
const zb = 0.015 + t / 2;              // bottom tube centreline: 15 mm leveller gap (A-1809) + 20
const zt = 0.015 + 0.931 - t / 2;      // top tube centreline: frame 931 high (GBH), top at 946 above floor
const zm = 0.480;                      // mid-height rail, GBH section C-C at Z 485 from the 20 mm stack -> 480 above floor
const xs = [0, Lx / 4, Lx / 2, 3 * Lx / 4, Lx];
const fx = [0.100 - t / 2, 1.284 - t / 2];   // foot lines in centreline coords (outer 100 / 1284)
const fy = [0.080 - t / 2, 0.680 - t / 2];   // (outer 80 / 680)
const nodes = []; const key = {}; let nid = 0;
const node = (x, y, z, sup = false) => { const k = [x, y, z].map(v => v.toFixed(4)).join(','); if (key[k]) return key[k]; nodes.push({ id: ++nid, x: +x.toFixed(4), y: +y.toFixed(4), z: +z.toFixed(4), ...(sup ? { sup: true } : {}) }); return key[k] = nid; };
const bars = []; let bid = 0;
// Rev 04: SHS 40x40x3 throughout (same outside size as the GBH 40x40x2; the 2 mm wall failed with the payload on the rim, review comments 1, 9, 11, 12)
const SEC = 'SHS 40x40x3', SEC_KGM = 3.30;
const bar = (a, b, grp) => bars.push({ id: ++bid, n1: a, n2: b, grp, sec: SEC });
const chain = (pts, grp) => { for (let i = 0; i < pts.length - 1; i++) bar(pts[i], pts[i + 1], grp); };
// top (deck) frame: perimeter with nodes at quarter points, cross members at the quarter points, longitudinal at mid-depth
const ym = Ly / 2;
const yAct = [0.780 - 0.020 - 0.090 - 0.550, 0.780 - 0.020 - 0.090].map(v => +v.toFixed(3)); // hydraulic units: 90 / 550 / 160 on the base plan
chain(xs.map(x => node(x, 0, zt)), 'top perimeter');
chain(xs.map(x => node(x, Ly, zt)), 'top perimeter');
for (const x of [0, Lx]) chain([0, yAct[0], ym, yAct[1], Ly].map(y => node(x, y, zt)), 'top perimeter');
for (const x of xs.slice(1, 4)) chain([0, ym, Ly].map(y => node(x, y, zt)), 'deck');
chain(xs.map(x => node(x, ym, zt)).slice(0), 'deck');
// mid rail
chain([0, Lx / 2, Lx].map(x => node(x, 0, zm)), 'mid rail');
chain([0, Lx / 2, Lx].map(x => node(x, Ly, zm)), 'mid rail');
for (const x of [0, Lx]) chain([0, Ly].map(y => node(x, y, zm)), 'mid rail');
// bottom frame with the two transverse foot members
chain([0, fx[0], Lx / 2, fx[1], Lx].map(x => node(x, 0, zb)), 'bottom');
chain([0, fx[0], Lx / 2, fx[1], Lx].map(x => node(x, Ly, zb)), 'bottom');
for (const x of [0, Lx]) chain([0, Ly].map(y => node(x, y, zb)), 'bottom');
for (const x of fx) chain([0, fy[0], fy[1], Ly].map(y => node(x, y, zb, Math.abs(y - fy[0]) < 1e-9 || Math.abs(y - fy[1]) < 1e-9)), 'bottom');
// posts: corners and mid front / back, through the mid rail
for (const [x, y] of [[0, 0], [Lx, 0], [Lx, Ly], [0, Ly], [Lx / 2, 0], [Lx / 2, Ly]]) chain([zb, zm, zt].map(z => node(x, y, z)), 'post');
const N = Object.fromEntries(nodes.map(n => [n.id, n]));
const len = b => Math.hypot(N[b.n2].x - N[b.n1].x, N[b.n2].y - N[b.n1].y, N[b.n2].z - N[b.n1].z);
bars.forEach(b => b.len = +len(b).toFixed(4));
const sum = a => a.reduce((s, b) => s + b.len, 0);
const by = f => bars.filter(f);
const isZ = (b, z) => Math.abs(N[b.n1].z - z) < 1e-6 && Math.abs(N[b.n2].z - z) < 1e-6;
const topPer = by(b => b.grp === 'top perimeter'), deckAll = by(b => isZ(b, zt)), botPer = by(b => b.grp === 'bottom' && (Math.abs(N[b.n1].y - N[b.n2].y) < 1e-9 ? (N[b.n1].y === 0 || N[b.n1].y === +Ly.toFixed(4)) : (N[b.n1].x === 0 || N[b.n1].x === +Lx.toFixed(4))));
const tubeLen = sum(bars), tubeKgEN = tubeLen * SEC_KGM, tubeKg2 = tubeLen * 2.31;   // tubeKg2: the GBH 2 mm tubes inside its frame mass
// ---- itemised permanent loads (kg)
const glassArea = 1.392 * 0.792 + 2 * 1.392 * 0.9935 + 2 * 0.769 * 0.9935;             // hood top + long sides + short sides (A-1809 sheet 2)
const glassKgM2 = 2 * 5 * 2500 / 1000 + 1.52 * 1070 / 1000;                             // 11.52 = 2 x 5 mm glass + 1.52 mm PVB
const items = {
  frameGBH: 170.3,                       // GBH Inventor model mass of the welded frame (incl. top plate and plates), 12.04_SC_03 Rev 0
  tubesModelled: +tubeKgEN.toFixed(1),   // SHS 40x40x3 modelled bars at 3.30 kg/m (Robot self weight, case G1)
  // Rev 04: 6 mm deck plate (the GBH 4 mm plate failed L/480 under the 500 kg payload, review comment 14), 1224 x 624
  topPlate: +(1.224 * 0.624 * 0.006 * 7850).toFixed(1),
  corianDeck: +(1.400 * 0.800 * 0.012 * 1750).toFixed(1),
  corianSides: +((1.400 * 0.995 + 2 * 0.800 * 0.995) * 0.006 * 1750).toFixed(1),      // back + two ends, 6 mm (A-1809 detail)
  revisionDoor: +(1.400 * 0.995 * (0.0015 * 7850 + 0.006 * 1750)).toFixed(1),          // front: 1.5 mm powder-coated steel + 6 mm Corian
  hoodGlass: +(glassArea * glassKgM2).toFixed(1),
  hoodRing: 0,                           // set below: GBH Force 2 (1,700 N hood with its steel substructure) less the glass
  motorPump: 15, electrical: 6,          // on the bottom frame
  actuators: 14,                         // 4 Tandem linear units on the end frames
  silicaLockLights: 14,                  // silica box and tray, Abloy lock and T-handle, 2 precision spots (deck)
};
// the GBH frame mass includes its 4 mm plate: the rest of the frame is that mass less the tubes and the 4 mm plate
const plate4 = 1.224 * 0.624 * 0.004 * 7850;
items.unmodelledSteel = +(items.frameGBH - tubeKg2 - plate4).toFixed(1);
const deckPlateT = 6;
items.hoodRing = +(1700 / g - items.hoodGlass).toFixed(1);
const hood = items.hoodGlass + items.hoodRing;
const payloadKg = 500;                   // basis Rev 02 Section 3: Type 4 is load category L, 500 kg (OB237 413.5 kg in 12.04_SC_03; OB238 180 kg here)
const line = (list, totalN, dir = 'PZ', sign = -1) => list.map(b => [b.id, dir === 'PX' ? sign * totalN / sum(list) : 0, dir === 'PY' ? sign * totalN / sum(list) : 0, dir === 'PZ' ? sign * totalN / sum(list) : 0]);
// glass eccentricity (closed hood on the deck rim): glass outer face 1392 x 792, centre 5.76 mm in -> 690.2 / 390.2 from the case centre;
// top bar centrelines at 672 / 370 -> e = 18.2 mm on the long sides, 20.2 mm on the ends
const eX = 0.6902 - Lx / 2, eY = 0.3902 - Ly / 2;
const wHood = kN(hood) / sum(topPer);
const alongX = b => Math.abs(N[b.n1].y - N[b.n2].y) < 1e-9;
const torque = topPer.map(b => {
  const a = N[b.n1], c = N[b.n2];
  let nx = 0, ny = 0; if (alongX(b)) ny = a.y === 0 ? -1 : 1; else nx = a.x === 0 ? -1 : 1;
  const e = alongX(b) ? eY : eX;
  return [b.id, e * wHood * (-ny), e * wHood * nx];
});
const nodeAt = (x, y, z) => nodes.find(n => Math.abs(n.x - x) < 1e-3 && Math.abs(n.y - y) < 1e-3 && Math.abs(n.z - z) < 1e-6).id;
const actNodes = [[0, yAct[0]], [0, yAct[1]], [Lx, yAct[0]], [Lx, yAct[1]]].map(([x, y]) => nodeAt(x, y, zt));
const endTop = by(b => b.grp === 'top perimeter' && !alongX(b));
const loads = {
  G1b: [...line(bars, kN(items.unmodelledSteel)), ...line(deckAll, kN(items.topPlate))],
  G2: [...line(deckAll, kN(items.corianDeck)), ...line([...topPer, ...botPer], kN(items.corianSides + items.revisionDoor))],
  G3: line(topPer, kN(hood)),
  G4: [...line(botPer, kN(items.motorPump + items.electrical)), ...line(deckAll, kN(items.silicaLockLights)), ...line(endTop, kN(items.actuators))],
};
const moments = { G3: torque };
const cNode = nodeAt(Lx / 2, ym, zt), qNode = nodeAt(Lx / 4, ym, zt);
const nodal = {
  Q1: [[cNode, 0, 0, -kN(payloadKg)]],                    // 500 kg at the deck centre
  Q2: [[qNode, 0, 0, -kN(payloadKg)]],                    // 500 kg at mid-span of the quarter cross member (most flexible point)
  // Rev 04 (review comment 9): eccentric payload positions on the rim
  Q3: [[nodeAt(Lx / 4, 0, zt), 0, 0, -kN(payloadKg)]],    // 500 kg at mid-span of the long-side rim, between posts (front edge)
  Q4: [[nodeAt(0, ym, zt), 0, 0, -kN(payloadKg)]],        // 500 kg at mid-span of the end rim member
  M: [[cNode, 0, 0, -1500]],
  G3o: actNodes.map(n => [n, 0, 0, -kN(hood) / 4]),       // hood raised: its weight on the 4 actuator brackets
};
// visitor: horizontal at 1100 mm, through the hood to the deck rim as a force + couple
const hArm = 1.100 - zt;
const edge = s => topPer.filter(b => s === 'y0' ? alongX(b) && N[b.n1].y === 0 : s === 'y1' ? alongX(b) && N[b.n1].y > 0 : s === 'x0' ? !alongX(b) && N[b.n1].x === 0 : !alongX(b) && N[b.n1].x > 0);
const visitor = (F, axis, s) => {
  const push = axis === 'Y' ? edge(s > 0 ? 'y0' : 'y1') : edge(s > 0 ? 'x0' : 'x1');
  const lee = axis === 'Y' ? edge(s > 0 ? 'y1' : 'y0') : edge(s > 0 ? 'x1' : 'x0');
  const M = F * hArm, arm = axis === 'Y' ? Ly : Lx;
  return [...line(push, F, axis === 'Y' ? 'PY' : 'PX', s), ...line(push, M / arm, 'PZ', 1), ...line(lee, M / arm, 'PZ', -1)];
};
const FvY = Math.max(890, 730 * 1.384), FvX = Math.max(890, 730 * 0.780);
loads.LpX = visitor(FvX, 'X', 1); loads.LmX = visitor(FvX, 'X', -1); loads.LpY = visitor(FvY, 'Y', 1); loads.LmY = visitor(FvY, 'Y', -1);
// seismic: model run with Fp = 0.0378 Wp (Ip 1.5); the code value is Ip 1.0, 0.0252 Wp, so the model is on the safe side at each mass (z = 0, basement); Ev = 0.017 D in the combinations
const kh = 0.0378, ev = 0.017, omega = 2.5;
const seis = dir => {
  const bl = [], nl = [];
  for (const k of ['G1b', 'G2', 'G3', 'G4']) for (const r of loads[k]) bl.push([r[0], dir === 'X' ? kh * -r[3] : 0, dir === 'Y' ? kh * -r[3] : 0, 0]);
  for (const r of nodal.Q2) nl.push([r[0], dir === 'X' ? kh * -r[3] : 0, dir === 'Y' ? kh * -r[3] : 0, 0]);
  return { bl, nl };
};
const sx = seis('X'), sy = seis('Y');
loads.EX = sx.bl; loads.EY = sy.bl; nodal.EX = sx.nl; nodal.EY = sy.nl;
// hood raised (basis Rev 02 Section 4, lifting hoods): it lifts by about its own height. A push in any direction at the hood
// bottom edge is shared by the 4 linear units, each a cantilever from its bracket on the end top tube: shear H/4 and moment H/4 x arm
const travel = 1.005, hoodPush = 500, armHo = 0.070 + travel;   // hood seat 70 mm above the rim tube centreline, plus the travel
nodal.HoX = actNodes.map(n => [n, hoodPush / 4, 0, 0, 0, hoodPush / 4 * armHo, 0]);
nodal.HoY = actNodes.map(n => [n, 0, hoodPush / 4, 0, -hoodPush / 4 * armHo, 0, 0]);
// Rev 04 (review comment 25): 1 g sideways on the permanent masses (hood closed) and on the payload, for the first frequency of
// the empty and the loaded case (f = 1 / 2pi x sqrt(g / sway)); these cases enter no combination
const lat1g = dir => { const bl = []; for (const k of ['G1b', 'G2', 'G3', 'G4']) for (const r of loads[k]) bl.push([r[0], dir === 'X' ? -r[3] : 0, dir === 'Y' ? -r[3] : 0, 0]); return bl; };
loads.RX = lat1g('X'); loads.RY = lat1g('Y');
nodal.RQX = [[cNode, kN(payloadKg), 0, 0]]; nodal.RQY = [[cNode, 0, kN(payloadKg), 0]];
const cases = [
  { no: 1, key: 'G1', name: `G1 Modelled ${SEC} frame, self weight`, nature: 'perm', dead: [0, 0, -1] },
  { no: 2, key: 'G1b', name: `G1b Rest of the GBH frame: deck plate ${deckPlateT} mm, flats, angles, 35x35 and 50x30 tubes, plates`, nature: 'perm' },
  { no: 3, key: 'G2', name: 'G2 Corian deck 12 mm, Corian sides 6 mm, front revision door', nature: 'perm' },
  { no: 4, key: 'G3', name: 'G3 Glass hood closed on the deck rim, with eccentricity torque', nature: 'perm' },
  { no: 5, key: 'G4', name: 'G4 Equipment: motor and pump, electrics, 4 linear units, silica box, lock, spots', nature: 'perm' },
  { no: 6, key: 'Q1', name: 'Q1 Payload 500 kg at the deck centre', nature: 'live' },
  { no: 7, key: 'Q2', name: 'Q2 Payload 500 kg at the quarter cross member', nature: 'live' },
  { no: 8, key: 'LpX', name: `L Visitor ${(FvX / 1000).toFixed(2)} kN +X at 1100`, nature: 'live' },
  { no: 9, key: 'LmX', name: `L Visitor ${(FvX / 1000).toFixed(2)} kN -X at 1100`, nature: 'live' },
  { no: 10, key: 'LpY', name: `L Visitor ${(FvY / 1000).toFixed(2)} kN +Y at 1100`, nature: 'live' },
  { no: 11, key: 'LmY', name: `L Visitor ${(FvY / 1000).toFixed(2)} kN -Y at 1100`, nature: 'live' },
  { no: 12, key: 'M', name: 'M Maintenance 1.5 kN at the deck centre, objects removed', nature: 'live' },
  { no: 13, key: 'EX', name: 'Eh X: Fp = 0.038 Wp', nature: 'seis', dead: [kh, 0, 0] },
  { no: 14, key: 'EY', name: 'Eh Y: Fp = 0.038 Wp', nature: 'seis', dead: [0, kh, 0] },
  { no: 15, key: 'G3o', name: 'G3 open: hood raised on the 4 linear units (replaces G3)', nature: 'live' },
  { no: 16, key: 'HoX', name: `Ho Push ${hoodPush / 1000} kN X on the raised hood bottom edge (${Math.round(armHo * 1000)} above the brackets)`, nature: 'live' },
  { no: 17, key: 'HoY', name: `Ho Push ${hoodPush / 1000} kN Y on the raised hood bottom edge (${Math.round(armHo * 1000)} above the brackets)`, nature: 'live' },
  { no: 18, key: 'Q3', name: 'Q3 Payload 500 kg at mid-span of the long-side rim (front edge)', nature: 'live' },
  { no: 19, key: 'Q4', name: 'Q4 Payload 500 kg at mid-span of the end rim member', nature: 'live' },
  { no: 80, key: 'RX', name: 'R 1 g sideways X on the permanent masses (frequency only)', nature: 'live', dead: [1, 0, 0] },
  { no: 81, key: 'RY', name: 'R 1 g sideways Y on the permanent masses (frequency only)', nature: 'live', dead: [0, 1, 0] },
  { no: 82, key: 'RQX', name: 'R 1 g sideways X on the payload at the deck centre (frequency only)', nature: 'live' },
  { no: 83, key: 'RQY', name: 'R 1 g sideways Y on the payload at the deck centre (frequency only)', nature: 'live' },
];
const D = f => [[1, f], [2, f], [3, f], [4, f], [5, f]];
const Do = f => [[1, f], [2, f], [3, f], [5, f], [15, f]];
const combos = [
  { no: 20, name: 'SLS D', type: 'SLS', f: D(1) },
  { no: 21, name: 'SLS D + Q1', type: 'SLS', f: [...D(1), [6, 1]] },
  { no: 22, name: 'SLS D + Q2', type: 'SLS', f: [...D(1), [7, 1]] },
  { no: 23, name: 'SLS D + M', type: 'SLS', f: [...D(1), [12, 1]] },
  { no: 24, name: 'SLS D + Q2 + L+Y', type: 'SLS', f: [...D(1), [7, 1], [10, 1]] },
  { no: 30, name: '1.4D', type: 'ULS', f: D(1.4) },
  { no: 31, name: '1.2D + 1.6Q1', type: 'ULS', f: [...D(1.2), [6, 1.6]] },
  { no: 32, name: '1.2D + 1.6Q2', type: 'ULS', f: [...D(1.2), [7, 1.6]] },
  { no: 33, name: '1.2D + 1.6Q2 + 1.6L+X', type: 'ULS', f: [...D(1.2), [7, 1.6], [8, 1.6]] },
  { no: 34, name: '1.2D + 1.6Q2 + 1.6L-X', type: 'ULS', f: [...D(1.2), [7, 1.6], [9, 1.6]] },
  { no: 35, name: '1.2D + 1.6Q2 + 1.6L+Y', type: 'ULS', f: [...D(1.2), [7, 1.6], [10, 1.6]] },
  { no: 36, name: '1.2D + 1.6Q2 + 1.6L-Y', type: 'ULS', f: [...D(1.2), [7, 1.6], [11, 1.6]] },
  { no: 37, name: '1.2D + 1.6M', type: 'ULS', f: [...D(1.2), [12, 1.6]] },
  { no: 38, name: '1.2D (hood raised) + 1.6Q2', type: 'ULS', f: [...Do(1.2), [7, 1.6]] },
  { no: 39, name: '0.9D + 1.6L+X (uplift)', type: 'ULS', f: [...D(0.9), [8, 1.6]] },
  { no: 40, name: '0.9D + 1.6L-X (uplift)', type: 'ULS', f: [...D(0.9), [9, 1.6]] },
  { no: 41, name: '0.9D + 1.6L+Y (uplift)', type: 'ULS', f: [...D(0.9), [10, 1.6]] },
  { no: 42, name: '0.9D + 1.6L-Y (uplift)', type: 'ULS', f: [...D(0.9), [11, 1.6]] },
  { no: 50, name: '1.217D + Q2 + EX', type: 'ULS', f: [...D(1.2 + ev), [7, 1], [13, 1]] },
  { no: 51, name: '1.217D + Q2 - EX', type: 'ULS', f: [...D(1.2 + ev), [7, 1], [13, -1]] },
  { no: 52, name: '1.217D + Q2 + EY', type: 'ULS', f: [...D(1.2 + ev), [7, 1], [14, 1]] },
  { no: 53, name: '1.217D + Q2 - EY', type: 'ULS', f: [...D(1.2 + ev), [7, 1], [14, -1]] },
  { no: 54, name: '0.883D + EX', type: 'ULS', f: [...D(0.9 - ev), [13, 1]] },
  { no: 55, name: '0.883D - EX', type: 'ULS', f: [...D(0.9 - ev), [13, -1]] },
  { no: 56, name: '0.883D + EY', type: 'ULS', f: [...D(0.9 - ev), [14, 1]] },
  { no: 57, name: '0.883D - EY', type: 'ULS', f: [...D(0.9 - ev), [14, -1]] },
  // hood raised and pushed (lifting hood, basis Rev 02 Section 4)
  { no: 60, name: '1.2D (hood raised) + 1.6Q2 + 1.6Ho+X', type: 'ULS', f: [...Do(1.2), [7, 1.6], [16, 1.6]] },
  { no: 61, name: '1.2D (hood raised) + 1.6Q2 + 1.6Ho-X', type: 'ULS', f: [...Do(1.2), [7, 1.6], [16, -1.6]] },
  { no: 62, name: '1.2D (hood raised) + 1.6Q2 + 1.6Ho+Y', type: 'ULS', f: [...Do(1.2), [7, 1.6], [17, 1.6]] },
  { no: 63, name: '1.2D (hood raised) + 1.6Q2 + 1.6Ho-Y', type: 'ULS', f: [...Do(1.2), [7, 1.6], [17, -1.6]] },
  { no: 64, name: '0.9D (hood raised) + 1.6Ho+X (uplift)', type: 'ULS', f: [...Do(0.9), [16, 1.6]] },
  { no: 65, name: '0.9D (hood raised) + 1.6Ho-X (uplift)', type: 'ULS', f: [...Do(0.9), [16, -1.6]] },
  { no: 66, name: '0.9D (hood raised) + 1.6Ho+Y (uplift)', type: 'ULS', f: [...Do(0.9), [17, 1.6]] },
  { no: 67, name: '0.9D (hood raised) + 1.6Ho-Y (uplift)', type: 'ULS', f: [...Do(0.9), [17, -1.6]] },
  { no: 68, name: 'SLS D (hood raised) + Ho+Y', type: 'SLS', f: [...Do(1), [17, 1]] },
  // Rev 04 (review comment 9): eccentric payload positions Q3 (front rim) and Q4 (end rim)
  { no: 70, name: '1.2D + 1.6Q3', type: 'ULS', f: [...D(1.2), [18, 1.6]] },
  { no: 71, name: '1.2D + 1.6Q3 + 1.6L+Y', type: 'ULS', f: [...D(1.2), [18, 1.6], [10, 1.6]] },
  { no: 72, name: '1.2D + 1.6Q3 + 1.6L-Y', type: 'ULS', f: [...D(1.2), [18, 1.6], [11, 1.6]] },
  { no: 73, name: '1.2D + 1.6Q4', type: 'ULS', f: [...D(1.2), [19, 1.6]] },
  { no: 74, name: '1.2D + 1.6Q4 + 1.6L+X', type: 'ULS', f: [...D(1.2), [19, 1.6], [8, 1.6]] },
  { no: 75, name: '1.2D + 1.6Q4 + 1.6L-X', type: 'ULS', f: [...D(1.2), [19, 1.6], [9, 1.6]] },
  { no: 76, name: '1.217D + Q3 + EY', type: 'ULS', f: [...D(1.2 + ev), [18, 1], [14, 1]] },
  { no: 77, name: '1.217D + Q3 - EY', type: 'ULS', f: [...D(1.2 + ev), [18, 1], [14, -1]] },
  { no: 78, name: 'SLS D + Q3', type: 'SLS', f: [...D(1), [18, 1]] },
  { no: 79, name: 'SLS D + Q4', type: 'SLS', f: [...D(1), [19, 1]] },
];
const model = { units: 'm, N', material: { name: 'S235', E: 2.0e11, fy: 2.35e8, fu: 3.6e8, rho: 7850 }, nodes, bars, supports: nodes.filter(n => n.sup).map(n => n.id), loads, moments, nodal, cases, combos,
  meta: { job: '12.04_SC_01', section: SEC, items, hood, payloadKg, eX, eY, wHood, FvX, FvY, hArm, kh, ev, omega, Lx, Ly, zb, zm, zt, fx, fy, yAct,
    visitorCases: { '+X': 8, '-X': 9, '+Y': 10, '-Y': 11 }, seisCases: { X: 13, Y: 14 }, deflLimit: { 'top perimeter': 175, default: 360 }, absLimit: { rim: 175, rimMax: 19, deck: 360 },
    // basis Rev 02 Section 8: f'c 25 MPa (equivalent strength of the ACES cores). GBH (M. Allitou, 11.11.2026): 4 x M10 Hilti
    // injected (chemical) anchors per case, one per foot; rod taken as grade 5.8 (As 58 mm2, futa 500 MPa), hef 60 mm, cracked concrete
    anchor: { d: 10, hef: 60, fc: 20, kc: 7, phiN: 0.65, phiV: 0.70, kcp: 1.0, As: 58, futa: 500, product: 'Hilti injected anchor, M10 rod 5.8' },
    hoodOpen: { travel, push: hoodPush, arm: +armHo.toFixed(3), cases: { X: 16, Y: 17 }, combos: [60, 61, 62, 63, 64, 65, 66, 67] },
    deckPlate: { t: deckPlateT, bayX: +(Lx / 4 * 1000).toFixed(0), bayY: +(ym * 1000).toFixed(0), base: 400 },
    rayleigh: { D: { X: 80, Y: 81 }, Q: { X: 82, Y: 83 } },
    // position on the building grids, from the NRS layout MOC-ASE-AR-ARC-BF-SD-2801-01 (DWG, block "Type 4Ai-1_4m x 0_8m x 2m-v1"
    // at 172322 / 34517, rotation 270; its outline centre is 108 mm off the insertion point, so the case centre is 172214 / 34520)
    location: { source: 'NRS MOC-ASE-AR-ARC-BF-SD-2801-01', level: 'Basement F.F.L, gallery G12', rot: 270, outer: [1400, 800],
      grids: { x: [{ name: '3', x: 175416.7 }, { name: '4', x: 166416.7 }], y: [{ name: 'د', y: 32961.9 }, { name: 'ج', y: 38961.9 }] },
      centre: { x: 172214, y: 34520 } }, payloadCases: { Q1: 6, Q2: 7, Q3: 18, Q4: 19 },
    anchored: true, tubeLen: +tubeLen.toFixed(3), cNode, qNode, actNodes } };
fs.writeFileSync(process.argv[2], JSON.stringify(model, null, 1));
console.log(`nodes ${nodes.length}, bars ${bars.length}, supports ${model.supports.join(',')}; tubes ${tubeLen.toFixed(2)} m = ${tubeKgEN.toFixed(1)} kg`);
console.log('items', JSON.stringify(items), 'hood', hood.toFixed(1));
const Dkg = items.unmodelledSteel + items.tubesModelled + items.topPlate + items.corianDeck + items.corianSides + items.revisionDoor + hood + items.motorPump + items.electrical + items.actuators + items.silicaLockLights;
console.log(`D = ${Dkg.toFixed(1)} kg = ${(kN(Dkg) / 1000).toFixed(3)} kN; e ${(eX * 1000).toFixed(1)} / ${(eY * 1000).toFixed(1)} mm; hood ${(wHood / 1000).toFixed(3)} kN/m; visitor X ${FvX.toFixed(0)} Y ${FvY.toFixed(0)} N; hArm ${hArm.toFixed(3)}`);
