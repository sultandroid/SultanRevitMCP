// KAC showcase steel study: member roles, loads (Aseer design basis), AISC 360-16 LRFD checks, standard EN 10219 tubes.
import fs from 'fs';
const E = 210000, FY = 235, G0 = 9.81e-3;   // MPa, kN per kg
// ---------- standard EN 10219-2 hollow sections (outer radius 2t, inner t) ----------
// Saudi market list (no SHS 70 / RHS 60x30)
const CAT = [
  ['SHS', 20, 20, 2], ['SHS', 20, 20, 3], ['SHS', 20, 20, 4], ['SHS', 25, 25, 2], ['SHS', 25, 25, 3], ['SHS', 25, 25, 4], ['SHS', 25, 25, 5], ['SHS', 30, 30, 2], ['SHS', 30, 30, 3], ['SHS', 30, 30, 4], ['SHS', 30, 30, 5], ['SHS', 40, 40, 2], ['SHS', 40, 40, 3], ['SHS', 40, 40, 4], ['SHS', 40, 40, 5], ['SHS', 50, 50, 2], ['SHS', 50, 50, 3], ['SHS', 50, 50, 4], ['SHS', 50, 50, 5], ['SHS', 60, 60, 2], ['SHS', 60, 60, 3], ['SHS', 60, 60, 4], ['SHS', 60, 60, 5], ['SHS', 80, 80, 2], ['SHS', 80, 80, 3], ['SHS', 80, 80, 4], ['SHS', 80, 80, 5], ['SHS', 100, 100, 2], ['SHS', 100, 100, 3], ['SHS', 100, 100, 4], ['SHS', 100, 100, 5], ['SHS', 120, 120, 2], ['SHS', 120, 120, 3], ['SHS', 120, 120, 4], ['SHS', 120, 120, 5], ['SHS', 150, 150, 2], ['SHS', 150, 150, 3], ['SHS', 150, 150, 4], ['SHS', 150, 150, 5], ['RHS', 40, 20, 2], ['RHS', 40, 20, 3], ['RHS', 40, 20, 4], ['RHS', 40, 20, 5], ['RHS', 50, 25, 2], ['RHS', 50, 25, 3], ['RHS', 50, 25, 4], ['RHS', 50, 25, 5], ['RHS', 60, 40, 2], ['RHS', 60, 40, 3], ['RHS', 60, 40, 4], ['RHS', 60, 40, 5], ['RHS', 80, 40, 2], ['RHS', 80, 40, 3], ['RHS', 80, 40, 4], ['RHS', 80, 40, 5], ['RHS', 100, 50, 2], ['RHS', 100, 50, 3], ['RHS', 100, 50, 4], ['RHS', 100, 50, 5], ['RHS', 120, 60, 2], ['RHS', 120, 60, 3], ['RHS', 120, 60, 4], ['RHS', 120, 60, 5], ['RHS', 150, 100, 2], ['RHS', 150, 100, 3], ['RHS', 150, 100, 4], ['RHS', 150, 100, 5],
];
function props(h, b, t) {   // h = depth (bending about the strong axis), b = width; numeric integration, 0.1 mm grid
  const ro = 2 * t, ri = t, d = 0.1; let A = 0, Iy = 0, Iz = 0, Sy = 0, Sz = 0;
  const inRR = (x, y, W, H, r) => { const ax = Math.abs(x), ay = Math.abs(y); if (ax > W / 2 || ay > H / 2) return false; const cx = W / 2 - r, cy = H / 2 - r; if (ax > cx && ay > cy) return (ax - cx) ** 2 + (ay - cy) ** 2 <= r * r; return true; };
  for (let x = -b / 2 + d / 2; x < b / 2; x += d) for (let y = -h / 2 + d / 2; y < h / 2; y += d) {
    if (!inRR(x, y, b, h, ro) || inRR(x, y, b - 2 * t, h - 2 * t, ri)) continue;
    const a = d * d; A += a; Iy += a * y * y; Iz += a * x * x; Sy += a * Math.abs(y) / 2; Sz += a * Math.abs(x) / 2;
  }
  return {A, Iy, Iz, Zy: Sy * 2 / 2 * 1, Zz: Sz, Wy: Iy / (h / 2), Wz: Iz / (b / 2), iy: Math.sqrt(Iy / A), iz: Math.sqrt(Iz / A), kg: A * 7.85e-3};
}
// Zplastic = sum |y| dA (both halves) -> computed as 2 * (first moment of a half); Sy above already = sum |y| dA / 2 ... fix:
for (const s of CAT) { const [k, h, b, t] = s; const p = props(h, b, t); p.Zy = p.Zy * 2; p.Zz = p.Zz * 2; s.push(p); }
const name = s => `${s[0]} ${s[1]}x${s[2]}x${s[3]}`;

// ---------- design basis (Aseer Rev 02 adopted for KAC, to be confirmed by the KAC object schedule) ----------
const DB = {
  payloadS: 250, payloadL: 500,           // kg per case (category S default, L sensitivity)
  push: 1.9, maint: 1.0,                   // kN visitor push (horizontal), maintenance point (vertical)
  glassKN: 12e-3 * 25,                     // kN/m2 for 12 mm laminated glass
  mdfKN: 18e-3 * 7.5, fabricKN: 0.05,      // kN/m2
  defl: {frame: 480, glass: 500},
  minWall: 3,
};
// ---------- geometry from the KAC model (worst case over the 8 types) ----------
const GEO = {
  post: 1000,        // case post spacing max (generator: spaced <= 1000)
  tube: 1500,        // wall tube spacing max
  glassH: 2.167, deckD: 0.459, caseH: 3.087, plinth: 0.72, head: 0.2,
  wallTopH: 4.321, bulkH: 4.321 - 3.087, depth: 0.559,
  backStrip: 100 - 18,   // mm available behind the glass zone for steel (100 body strip - 18 skin)
  deckArea: 2.777 * 0.459, // largest single deck (SC-W280)
};
// ---------- checks ----------
const ss = (L, w, P) => ({M: w * L * L / 8 + P * L / 4, V: w * L / 2 + P / 2});
const dss = (L, w, P, I) => (5 * w * L ** 4 / (384 * E * I) + P * 1000 * (L * 1000) ** 3 / (48 * E * I) / (L * 1000) ** 0) ; // not used
function deflSS(Lm, wkNm, PkN, I) { const L = Lm * 1000; return 5 * wkNm * L ** 4 / (384 * E * I) + PkN * 1000 * L ** 3 / (48 * E * I); }
function phiPn(s, KLmm, axis = 'min') { const p = s[4]; const r = Math.min(p.iy, p.iz); const lam = KLmm / r; const Fe = Math.PI ** 2 * E / lam ** 2;
  const Fcr = FY / Fe <= 2.25 ? Math.pow(0.658, FY / Fe) * FY : 0.877 * Fe; return {phiPn: 0.9 * Fcr * p.A / 1000, lam}; }
const phiMn = (s, axis) => 0.9 * FY * (axis === 'y' ? s[4].Zy : s[4].Zz) / 1e6;   // kNm
const roles = [];
function role(id, scope, title, fn, opts = {}) { roles.push({id, scope, title, fn, opts}); }

// R1 deck front rail: glass + deck + payload trib + payload on the rim (point), L/500 (carries glass)
role('deckFront', 'SC', 'Deck front rail (carries the front glass)', (s, cat) => {
  const L = GEO.post / 1000, wD = DB.glassKN * GEO.glassH + DB.mdfKN * GEO.deckD / 2 + 0.05, P = cat * G0;
  const u1 = 1.2 * wD, M = Math.max(ss(L, u1 + 1.6 * P / GEO.deckArea * GEO.deckD / 2, 0).M, ss(L, u1, 1.6 * P).M);
  const d = deflSS(L, wD, P, s[4].Iy); return {M, Mcap: phiMn(s, 'y'), d, dlim: L * 1000 / DB.defl.glass};
});
// R1b deck front rail with pull-and-slide panes (17 Dec 2026): the glass now rides on the rail as moving point loads.
// Worst case: two panes parked over each other at mid-span (2 x 1400 x 2167 x 11.52 laminated, 25 kN/m3 = 0.87 kN each),
// plus deck and payload; torsion from the pane 130 mm in front of the rail centre (pulled out). Track deflection held to L/500 and 2 mm.
role('deckFrontSlide', 'SC', 'Deck front rail with sliding panes (2 panes parked, torsion)', (s, cat) => {
  const L = GEO.post / 1000, wD = DB.mdfKN * GEO.deckD / 2 + 0.05, P = cat * G0, Pg = 2 * 1.4 * 2.167 * 0.01152 * 25, e = 0.13;
  const M = Math.max(ss(L, 1.2 * wD + 1.6 * P / GEO.deckArea * GEO.deckD / 2, 1.2 * Pg).M, ss(L, 1.2 * wD, 1.2 * Pg + 1.6 * P).M);
  const T = 1.2 * Pg * e / 2, bb = s[2], hh = s[1], tt = s[3], Ct = 2 * tt * (bb - tt) * (hh - tt), Tcap = 0.9 * 0.6 * FY * Ct / 1e6;   // kNm, AISC H3 thin-wall
  const Mcap = phiMn(s, 'y'), d = deflSS(L, wD, Pg, s[4].Iy); return {M, Mcap, ratioNM: M / Mcap + T / Tcap, d, dlim: Math.min(L * 1000 / DB.defl.glass, 2), T: +T.toFixed(3), Tcap: +Tcap.toFixed(2)};
});
role('deckRail', 'SC', 'Deck middle / back rails and deck ties', (s, cat) => {
  const L = GEO.post / 1000, wD = DB.mdfKN * GEO.deckD / 2 + 0.03, P = cat * G0;
  const M = Math.max(ss(L, 1.2 * wD + 1.6 * P / GEO.deckArea * GEO.deckD / 2, 0).M, ss(L, 1.2 * wD, 1.6 * P).M);
  const d = deflSS(L, wD, P, s[4].Iy); return {M, Mcap: phiMn(s, 'y'), d, dlim: L * 1000 / DB.defl.frame};
});
role('caseFrame', 'SC', 'Case frame: base rails, plinth posts, back posts, head rails, back-panel rails', (s, cat) => {
  // governing: back post (to the head), braced at deck and head brackets, axial from head + half deck + payload, push bending
  const Lb = (GEO.caseH - GEO.plinth - 0.14 - 0.1) * 1000, N = 1.2 * (DB.mdfKN * GEO.head * GEO.post / 1000 * 3 + 0.15 + DB.fabricKN * GEO.glassH * GEO.post / 1000) + 1.6 * cat * G0 / 2;
  const {phiPn: Pc, lam} = phiPn(s, Lb); const Mpush = 1.6 * DB.push * 0.3;   // push shared through deck/head, local post bending
  const Mc = phiMn(s, 'y'); const r = N / Pc >= 0.2 ? N / Pc + 8 / 9 * Mpush / Mc : N / (2 * Pc) + Mpush / Mc;
  // base rail between feet (<= 1000): post reaction at mid-span
  const Pb = (DB.glassKN * GEO.glassH + 0.3) * GEO.post / 1000 + cat * G0 / 2; const Mb = 1.6 * Pb * 1.0 / 4; const db = deflSS(1.0, 0, Pb, s[4].Iy);
  return {N, Pc, lam, ratioNM: r, M: Mb, Mcap: Mc, d: db, dlim: 1000 / DB.defl.frame};
});
role('headRail', 'SC', 'Head rail over the glass (restrains the glass top)', (s) => {
  // horizontal: half the visitor push at the glass top, minor axis; vertical: head box + maintenance on the major axis
  const L = GEO.post / 1000, Mh = 1.6 * DB.push / 2 * L / 4, Mv = ss(L, 1.2 * (DB.mdfKN * GEO.head + 0.05), 1.6 * DB.maint).M;
  const r = Mh / phiMn(s, 'z') + Mv / phiMn(s, 'y'); const d = deflSS(L, 0, DB.push / 2, s[4].Iz);
  return {M: Math.max(Mh, Mv), Mcap: Math.min(phiMn(s, 'z'), phiMn(s, 'y')), ratioNM: r, d, dlim: L * 1000 / DB.defl.glass};
});
role('caseEnd', 'SC', 'Case end posts and head back rail', (s, cat) => {
  const L = GEO.post / 1000; const M = ss(L, 1.2 * (DB.mdfKN * GEO.head + DB.fabricKN * 0.5), 1.6 * DB.maint).M; const d = deflSS(L, 0, DB.maint, s[4].Iy);
  return {M, Mcap: phiMn(s, 'y'), d, dlim: L * 1000 / DB.defl.frame};
}, {});
role('wallTube', 'SW', 'Setwork wall tube (floor to top, top fixed to the building)', (s) => {
  // pinned base and top, push 1.9 kN at +1100 taken by one tube, axial bulkhead + maintenance
  const L = GEO.wallTopH, a = 1.1, b = L - a, M = 1.6 * DB.push * a * b / L, N = 1.2 * (DB.mdfKN * (GEO.bulkH * 2 + GEO.depth) * GEO.tube / 1000 + 0.3) + 1.6 * DB.maint;
  const {phiPn: Pc, lam} = phiPn(s, L * 1000); const Mc = phiMn(s, 'y'); const r = N / Pc >= 0.2 ? N / Pc + 8 / 9 * M / Mc : N / (2 * Pc) + M / Mc;
  const d = DB.push * 1000 * a * 1000 * b * 1000 * ((L * 1000) ** 2 - (a * 1000) ** 2 - (b * 1000) ** 2) / (6 * E * s[4].Iy * L * 1000) * -1;
  return {N, Pc, lam, ratioNM: r, M, Mcap: Mc, d: Math.abs(d), dlim: L * 1000 / DB.defl.frame};
}, {maxDepthKey: 'wallTube'});
role('wallTube2', 'SW', 'Setwork wall tube, top fixed, push shared by 2 tubes', (s) => { const L = GEO.wallTopH, a = 1.1, b = L - a, M = 1.6 * DB.push / 2 * a * b / L, N = 1.2 * (DB.mdfKN * (GEO.bulkH * 2 + GEO.depth) * GEO.tube / 1000 + 0.3) + 1.6 * DB.maint; const {phiPn: Pc, lam} = phiPn(s, L * 1000); const Mc = phiMn(s, 'y'); const r = N / Pc >= 0.2 ? N / Pc + 8 / 9 * M / Mc : N / (2 * Pc) + M / Mc; const d = Math.abs(DB.push / 2 * 1000 * a * 1000 * b * 1000 * ((L * 1000) ** 2 - (a * 1000) ** 2 - (b * 1000) ** 2) / (6 * E * s[4].Iy * L * 1000)); return {N, Pc, lam, ratioNM: r, M, Mcap: Mc, d, dlim: L * 1000 / DB.defl.frame}; });
role('wallTubeCant', 'SW', 'Setwork wall tube, if the top can not be fixed (free cantilever)', (s) => {
  const L = GEO.wallTopH, M = 1.6 * DB.push * 1.1, N = 1.2 * 1.2 + 1.6 * DB.maint; const {phiPn: Pc, lam} = phiPn(s, 2 * L * 1000); const Mc = phiMn(s, 'y');
  const r = N / Pc >= 0.2 ? N / Pc + 8 / 9 * M / Mc : N / (2 * Pc) + M / Mc; const P = DB.push; const a = 1100; const d = P * 1000 * a ** 2 * (3 * L * 1000 - a) / (6 * E * s[4].Iy);
  return {N, Pc, lam, ratioNM: r, M, Mcap: Mc, d, dlim: L * 1000 / 150};
}, {maxDepthKey: 'wallTube'});
role('bulkhead', 'SW', 'Bulkhead rails, posts and end-bay rings', (s) => {
  const L = GEO.tube / 1000, w = DB.mdfKN * GEO.bulkH / 2 + 0.05, M = ss(L, 1.2 * w, 1.6 * DB.maint).M, d = deflSS(L, w, DB.maint, s[4].Iy);
  return {M, Mcap: phiMn(s, 'y'), d, dlim: L * 1000 / DB.defl.frame};
});

// ---------- run: smallest standard section that passes (ratio <= 1.0, deflection, wall >= 3) ----------
const out = {db: DB, geo: GEO, roles: {}};
for (const R of roles) {
  const res = [];
  for (const s of CAT) {
    if (s[3] < DB.minWall) continue;
    if (R.id === 'wallTube' || R.id === 'wallTubeCant') { /* depth limit reported, not filtered */ }
    for (const cat of [DB.payloadS, DB.payloadL]) {
      const r = R.fn(s, cat); const util = Math.max(r.ratioNM ?? 0, r.M / r.Mcap, r.d / r.dlim, (r.lam || 0) / 200);
      res.push({sec: name(s), kind: s[0], h: s[1], b: s[2], t: s[3], kg: +s[4].kg.toFixed(2), cat, util: +util.toFixed(2), ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]))});
    }
  }
  const pick = cat => res.filter(x => x.cat === cat && x.util <= 1.0).sort((a, b) => a.kg - b.kg)[0];
  out.roles[R.id] = {title: R.title, scope: R.scope, S: pick(DB.payloadS), L: pick(DB.payloadL), all: res};
  const f = x => x ? `${x.sec.padEnd(16)} util ${x.util.toFixed(2)}  (M ${x.M?.toFixed(2)}/${x.Mcap?.toFixed(2)} kNm, d ${x.d?.toFixed(2)}/${x.dlim?.toFixed(2)} mm${x.lam ? ', KL/r ' + Math.round(x.lam) : ''}${x.ratioNM !== undefined ? ', H1 ' + x.ratioNM.toFixed(2) : ''})` : 'none';
  console.log(`${R.scope} ${R.title}\n    S 250 kg: ${f(out.roles[R.id].S)}\n    L 500 kg: ${f(out.roles[R.id].L)}`);
}
// current sizes for comparison
const cur = {deckFront: 'SHS 50x50x3', deckFrontSlide: 'SHS 50x50x3', deckRail: 'SHS 50x50x3', caseFrame: 'SHS 50x50x3', headRail: 'SHS 50x50x3', caseEnd: 'SHS 50x50x3', wallTube: 'SHS 80x80x3', wallTube2: 'SHS 80x80x3', wallTubeCant: 'SHS 80x80x3', bulkhead: 'SHS 50x50x3'};
console.log('\nAdopted market sizes vs S 250 kg check:');
for (const [k, v] of Object.entries(cur)) { const r = out.roles[k].all.find(x => x.sec === v && x.cat === DB.payloadS); console.log('   ', k.padEnd(13), v.padEnd(14), r ? 'util ' + r.util : '(not a standard EN 10219 size)'); }
fs.writeFileSync('study.json', JSON.stringify(out, null, 1));
console.log('\nback strip for steel behind the glass zone:', GEO.backStrip, 'mm');
