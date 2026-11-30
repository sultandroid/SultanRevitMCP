// Code checks for a showcase frame from Robot results, to the showcase design basis Rev 01 (SBC 306-18 = AISC 360-10, LRFD).
// Usage: node showcase_checks.mjs model.json results.json out.json
import fs from 'fs';
const M = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const R = JSON.parse(fs.readFileSync(process.argv[3], 'utf8').replace(/^﻿/, ''));
const g = 9.80665, E = 200000, Fy = 235, FEXX = 482; // MPa
// SHS sections, EN 10219-2 (rounded corners); model meta.section picks one (default SHS 40x40x3)
const SHS = {
  'SHS 40x40x2': { B: 40, t: 2, A: 294, I: 69400, J: 113000, Wel: 3470, Z: 4130, r: 15.4, kgm: 2.31 },
  'SHS 40x40x3': { B: 40, t: 3, A: 421, I: 93236, J: 157545, Wel: 4662, Z: 5949, r: 14.9, kgm: 3.30 },
};
const meta = M.meta || {};
const S = SHS[meta.section || 'SHS 40x40x3'];
const VC = meta.visitorCases || { '+X': 6, '-X': 7, '+Y': 8, '-Y': 9 };
const SC = meta.seisCases || { X: 11, Y: 12 };
const omega = meta.omega || 2.5;
const selfA = +(((R.log || []).join(' ').match(/A=([\d.]+) mm2/) || [])[1] || S.A); // Robot's section area for the self-weight case
S.C = 2 * (S.B - S.t) * (S.B - S.t) * S.t - 4.5 * (4 - Math.PI) * S.t ** 3; // AISC H3.1 torsional constant for HSS
const N = Object.fromEntries(M.nodes.map(n => [n.id, n]));
const cases = Object.fromEntries([...M.cases, ...M.combos].map(c => [c.no, c]));
const uls = M.combos.filter(c => c.type === 'ULS').map(c => c.no);
const sls = M.combos.filter(c => c.type === 'SLS').map(c => c.no);
// ---- equilibrium: applied vertical load per case vs sum of reactions
const applied = {};
for (const c of M.cases) {
  let fz = 0, fx = 0, fy = 0;
  for (const r of M.loads[c.key] || []) { const b = M.bars.find(x => x.id === r[0]); const L = Math.hypot(N[b.n2].x - N[b.n1].x, N[b.n2].y - N[b.n1].y, N[b.n2].z - N[b.n1].z); fx += r[1] * L; fy += r[2] * L; fz += r[3] * L; }
  for (const r of M.nodal[c.key] || []) { fx += r[1]; fy += r[2]; fz += r[3]; }
  if (c.dead) { const W = selfA * 1e-6 * M.material.rho * g * M.bars.reduce((s, b) => s + Math.hypot(N[b.n2].x - N[b.n1].x, N[b.n2].y - N[b.n1].y, N[b.n2].z - N[b.n1].z), 0); fx += c.dead[0] * W; fy += c.dead[1] * W; fz += c.dead[2] * W; }
  applied[c.no] = { fx, fy, fz };
}
const reac = {}; for (const [n, cn, fx, fy, fz] of R.reactions) { (reac[cn] ||= { fx: 0, fy: 0, fz: 0, feet: [] }); reac[cn].fx += fx; reac[cn].fy += fy; reac[cn].fz += fz; reac[cn].feet.push({ n, fx, fy, fz }); }
const steelLen = M.bars.reduce((s, b) => s + Math.hypot(N[b.n2].x - N[b.n1].x, N[b.n2].y - N[b.n1].y, N[b.n2].z - N[b.n1].z), 0);
const equil = M.cases.map(c => ({ case: c.no, name: c.name, appliedFZ: +(applied[c.no].fz / 1000).toFixed(3), reactFZ: +(reac[c.no].fz / 1000).toFixed(3), appliedFX: +(applied[c.no].fx / 1000).toFixed(3), reactFX: +(reac[c.no].fx / 1000).toFixed(3), appliedFY: +(applied[c.no].fy / 1000).toFixed(3), reactFY: +(reac[c.no].fy / 1000).toFixed(3) }));
// ---- member capacities (AISC 360-10)
const phi = 0.9;
const Pn_t = Fy * S.A;                                   // D2 yielding
const Mn = Fy * S.Z;                                     // F7 compact (b/t = (40-3*3)/3 = 10.3 < 1.12 sqrt(E/Fy) = 32.7)
const h = S.B - 3 * S.t, Aw = 2 * h * S.t, Vn = 0.6 * Fy * Aw; // G5, Cv = 1 (h/t = 17 or less)
const Tn = 0.6 * Fy * S.C;                               // H3.1, h/t <= 2.45 sqrt(E/Fy)
const Pn_c = L => { const KL = L * 1000, Fe = Math.PI ** 2 * E / (KL / S.r) ** 2; const Fcr = Fy / Fe <= 2.25 ? 0.658 ** (Fy / Fe) * Fy : 0.877 * Fe; return Fcr * S.A; };
const bars = {}; for (const r of R.bars) { const [id, cn, x, FX, FY, FZ, MX, MY, MZ] = r; ((bars[id] ||= {})[cn] ||= []).push({ x, FX, FY, FZ, MX, MY, MZ }); }
// worst member point per bar over a given set of combinations; a combination with no result for a bar is reported as missing
const missing = [];
const memberWorst = combos => M.bars.map(b => {
  const L = Math.hypot(N[b.n2].x - N[b.n1].x, N[b.n2].y - N[b.n1].y, N[b.n2].z - N[b.n1].z);
  let worst = null;
  for (const cn of combos) { const pts = bars[b.id]?.[cn]; if (!pts || !pts.length) { missing.push({ bar: b.id, combo: cn }); continue; } for (const p of pts) {
    const P = p.FX; // Robot: + = compression
    const Pc = P >= 0 ? phi * Pn_c(L) : phi * Pn_t;
    const pr = Math.abs(P) * 1 / Pc;
    const mr = (Math.abs(p.MY) + Math.abs(p.MZ)) * 1000 / (phi * Mn);
    const h11 = pr >= 0.2 ? pr + 8 / 9 * mr : pr / 2 + mr;
    const vr = Math.max(Math.abs(p.FY), Math.abs(p.FZ)) / (phi * Vn);
    const tr = Math.abs(p.MX) * 1000 / (phi * Tn);
    const h36 = (pr + mr) + (vr + tr) ** 2;               // H3-6, used for every point (conservative)
    const ratio = Math.max(h11, h36, vr + tr);
    if (!worst || ratio > worst.ratio) worst = { bar: b.id, grp: b.grp, L: +L.toFixed(3), combo: cn, comboName: cases[cn].name, x: p.x, P: +(P / 1000).toFixed(3), My: +(p.MY / 1000).toFixed(4), Mz: +(p.MZ / 1000).toFixed(4), V: +(Math.max(Math.abs(p.FY), Math.abs(p.FZ)) / 1000).toFixed(3), T: +(p.MX / 1000).toFixed(5), h11: +h11.toFixed(3), h36: +h36.toFixed(3), tr: +tr.toFixed(3), ratio: +ratio.toFixed(3) };
  } }
  return worst;
});
const members = memberWorst(uls).filter(Boolean).sort((a, b) => b.ratio - a.ratio);
if (missing.length) console.log('WARNING missing bar results', missing.length, JSON.stringify(missing.slice(0, 5)));
// a named group of combinations checked on its own (e.g. the hood raised): the maximum over THOSE combinations for every bar,
// and "complete" only if every bar has results for every combination of the group. The report shows NOT VERIFIED otherwise.
const groupCheck = combos => { const m0 = missing.length; const w = memberWorst(combos); const miss = missing.splice(m0);
  const got = w.filter(Boolean).sort((a, b) => b.ratio - a.ratio);
  return { combos, complete: miss.length === 0 && got.length === M.bars.length && combos.length > 0, missing: miss.length, max: got[0] || null, top: got.slice(0, 5) }; };
const hoodRaised = meta.hoodOpen?.combos ? groupCheck(meta.hoodOpen.combos) : null;
// ---- member-end fillet welds, 3 mm all round (box weld group 40 x 40), elastic line method
const a = 3, throat = 0.707 * a; // 3 mm = AISC 360-10 Table J2.4 minimum for parts up to 6 mm
const Lw = 4 * S.B, Sw = S.B * S.B + S.B * S.B / 3, Jw = (2 * S.B) ** 3 / 6, c = Math.SQRT2 * S.B / 2; // mm, mm2, mm3 (line properties)
const weldCap = 0.75 * 0.6 * FEXX * throat;          // N/mm, weld metal J2-4 (no directional increase taken)
const wallT = 0.9 * Fy * S.t, wallV = 1.0 * 0.6 * Fy * S.t; // N/mm, tube wall at the weld toe: tension yielding J4-1, shear yielding J4-3
const welds = [];
for (const b of M.bars) {
  let worst = null;
  for (const cn of uls) for (const p of (bars[b.id]?.[cn] || []).filter(q => q.x === 0 || q.x === 1)) {   // missing results already reported above
    const fn = Math.abs(p.FX) / Lw + (Math.abs(p.MY) + Math.abs(p.MZ)) * 1000 / Sw;     // N/mm normal
    const ft = Math.abs(p.MX) * 1000 * c / Jw;                                          // N/mm from torsion
    const fv = Math.hypot(Math.abs(p.FY) / Lw + ft, Math.abs(p.FZ) / Lw + ft);
    const f = Math.hypot(fn, fv), rWeld = f / weldCap, rWall = Math.hypot(fn / wallT, fv / wallV), ratio = Math.max(rWeld, rWall);
    if (!worst || ratio > worst.ratio) worst = { bar: b.id, grp: b.grp, combo: cn, end: p.x, fn: +fn.toFixed(1), fv: +fv.toFixed(1), f: +f.toFixed(1), cap: +weldCap.toFixed(1), wallT: +wallT.toFixed(1), wallV: +wallV.toFixed(1), rWeld: +rWeld.toFixed(3), rWall: +rWall.toFixed(3), ratio: +ratio.toFixed(3) };
  }
  welds.push(worst);
}
welds.sort((a, b) => b.ratio - a.ratio);
// ---- deflection (SLS, relative to the chord): deck and pedestal top span/360
const dmax = {}; for (const [id, cn, x, ux, uy, uz] of R.defl) { const v = Math.hypot(uy, uz); if (!dmax[id] || v > dmax[id].v) dmax[id] = { v, cn }; }
const dl = meta.deflLimit || {};
const defl = M.bars.filter(b => Math.abs(N[b.n1].z - N[b.n2].z) < 1e-6).map(b => { const L = Math.hypot(N[b.n2].x - N[b.n1].x, N[b.n2].y - N[b.n1].y) * 1000; const d = dmax[b.id]; const k = dl[b.grp] || dl.default || 360; return { bar: b.id, grp: b.grp, L: Math.round(L), d: +d.v.toFixed(2), span: k, limit: +(L / k).toFixed(2), combo: d.cn, ratio: +(d.v / (L / k)).toFixed(3) }; }).sort((a, b) => b.ratio - a.ratio);
// ---- feet: uplift (compression only), reaction table
const feet = M.supports.map(id => {
  const rows = R.reactions.filter(r => r[0] === id);
  const fzS = Math.max(...rows.filter(r => sls.includes(r[1])).map(r => r[4]));
  const u = rows.filter(r => uls.includes(r[1]));
  const fzMax = u.reduce((m, r) => r[4] > m[4] ? r : m), fzMin = u.reduce((m, r) => r[4] < m[4] ? r : m);
  const fxy = u.reduce((m, r) => Math.hypot(r[2], r[3]) > Math.hypot(m[2], m[3]) ? r : m);
  return { foot: id, x: N[id].x * 1000, y: N[id].y * 1000, fzServ: +(fzS / 1000).toFixed(2), fzMax: +(fzMax[4] / 1000).toFixed(2), fzMaxCombo: fzMax[1], fzMin: +(fzMin[4] / 1000).toFixed(2), fzMinCombo: fzMin[1], fx: +(fxy[2] / 1000).toFixed(2), fy: +(fxy[3] / 1000).toFixed(2), hCombo: fxy[1] };
});
const uplift = feet.filter(f => f.fzMin < 0);
// ---- stability without anchors (service, permanent weight only)
const Dcases = M.cases.filter(c => c.nature === 'perm').map(c => c.no);
const Dtot = Dcases.reduce((s, cn) => s + reac[cn].fz, 0);
const cg = { x: 0, y: 0 }; for (const cn of Dcases) for (const f of reac[cn].feet) { cg.x += f.fz * N[f.n].x; cg.y += f.fz * N[f.n].y; } cg.x /= Dtot; cg.y /= Dtot;
const fx = M.supports.map(i => N[i].x), fy = M.supports.map(i => N[i].y);
const lines = { '+X': Math.max(...fx), '-X': Math.min(...fx), '+Y': Math.max(...fy), '-Y': Math.min(...fy) };
const zF = Math.min(...M.supports.map(i => N[i].z));
const stab = [];
const visitorCase = VC, seisCase = { '+X': [SC.X, 1], '-X': [SC.X, -1], '+Y': [SC.Y, 1], '-Y': [SC.Y, -1] };
for (const dir of ['+X', '-X', '+Y', '-Y']) {
  const ax = dir[1] === 'X' ? 'x' : 'y', lineV = lines[dir], arm = Math.abs(lineV - cg[ax]);
  const restore = Dtot * arm;
  const vc = M.cases.find(c => c.no === visitorCase[dir]);
  const F = ax === 'x' ? M.meta.FvX : M.meta.FvY;
  const otmV = F * (1.100);                                        // about the floor line under the leeward feet
  // seismic: moment of the seismic case about the leeward line, from its own reactions (vertical couple + horizontal x foot height)
  const [sc, sg] = seisCase[dir];
  let otmE = 0; for (const f of reac[sc].feet) { const pos = N[f.n][ax]; otmE += -sg * f.fz * (pos - lineV) * Math.sign(lineV - cg[ax]); }
  otmE = Math.abs(otmE) + Math.abs(reac[sc][ax === 'x' ? 'fx' : 'fy']) * zF;
  const restoreE = (1 - M.meta.ev) * restore;
  const slideV = 0.3 * Dtot / F;
  const spacing = Math.abs(lines[dir] - lines[(dir[0] === '+' ? '-' : '+') + dir[1]]);
  const tFS = Math.max(0, (1.5 * otmV - restore) / spacing);       // windward line tension (service) that brings FS to 1.5
  stab.push({ dir, arm: +(arm * 1000).toFixed(0), D: +(Dtot / 1000).toFixed(2), visitor: +(F / 1000).toFixed(2), Mot: +(otmV / 1000).toFixed(3), Mres: +(restore / 1000).toFixed(3), FSoverturnVisitor: +(restore / otmV).toFixed(2), FSoverturnSeismic: +(restoreE / otmE).toFixed(2), FSslideVisitor: +slideV.toFixed(2), tensionForFS15: +(tFS / 1000).toFixed(2) });
}
// ---- frequency (Rayleigh): sway under Eh = 0.025 W at the deck
const dispE = Math.max(...R.nodes.filter(r => r[1] === SC.X || r[1] === SC.Y).map(r => Math.hypot(r[2], r[3]))); // mm
const freq = 1 / (2 * Math.PI) * Math.sqrt(M.meta.kh * g / (dispE / 1000));
// ---- anchored supports: anchor tension / shear demands (seismic share x overstrength); concrete side checked when meta.anchor gives f'c
let anchors = null;
if (meta.anchored) {
  const rc = {}; for (const [n, cn, fx, fy, fz] of R.reactions) (rc[n] ||= {})[cn] = { fx, fy, fz };
  const isSeis = cb => cb.f.some(([c]) => c === SC.X || c === SC.Y);
  anchors = M.supports.map(id => {
    let T = { v: 0 }, V = { v: 0 };
    for (const cb of M.combos.filter(c => c.type === 'ULS')) {
      const om = isSeis(cb) ? omega : 1;
      let fx = 0, fy = 0, fz = 0;
      for (const [c, f] of cb.f) { const k = (c === SC.X || c === SC.Y) ? om : 1; const r = rc[id][c]; fx += f * k * r.fx; fy += f * k * r.fy; fz += f * k * r.fz; }
      if (-fz > T.v) T = { v: -fz, cb: cb.no, name: cb.name };
      const v = Math.hypot(fx, fy); if (v > V.v) V = { v, cb: cb.no, name: cb.name };
    }
    return { support: id, x: +(N[id].x * 1000).toFixed(0), y: +(N[id].y * 1000).toFixed(0), tension: +(T.v / 1000).toFixed(2), tCombo: T.cb, tName: T.name, shear: +(V.v / 1000).toFixed(2), vCombo: V.cb, vName: V.name };
  });
  // ACI 318-14 Ch. 17 (SBC 304), single post-installed anchor away from edges, cracked concrete (psi = 1.0, lambda = 1.0):
  // breakout in tension Nb = kc sqrt(f'c) hef^1.5 (17.4.2.2, SI kc = 7); pryout Vcp = kcp Ncb (17.5.3); interaction 17.6.3
  if (meta.anchor) {
    const a = meta.anchor, Ncb = a.kc * Math.sqrt(a.fc) * a.hef ** 1.5, phiN = a.phiN * Ncb, phiV = a.phiV * a.kcp * Ncb;
    // steel of the rod (17.4.1; 17.5.1.2 adhesive anchors: 0.6 As futa), phi 0.75 / 0.65; bond: the cracked bond stress the
    // product must reach, tau = T / (phiN pi d hef) (17.4.5)
    const phiNs = a.As ? 0.75 * a.As * a.futa : Infinity, phiVs = a.As ? 0.65 * 0.6 * a.As * a.futa : Infinity;
    for (const x of anchors) { const rt = x.tension * 1000 / Math.min(phiN, phiNs), rv = x.shear * 1000 / Math.min(phiV, phiVs); Object.assign(x, { phiNcb: +(phiN / 1000).toFixed(2), phiVcp: +(phiV / 1000).toFixed(2), phiNsa: +(phiNs / 1000).toFixed(2), phiVsa: +(phiVs / 1000).toFixed(2), tauReq: +(x.tension * 1000 / (a.phiN * Math.PI * a.d * a.hef)).toFixed(2), rT: +rt.toFixed(3), rV: +rv.toFixed(3), rTV: +((rt + rv) / 1.2).toFixed(3) }); }
  }
}
// ---- leveller M10 class 4.6 in compression on the tensile stress area (short, no buckling): 0.9 x 240 x 58
const levCap = 0.9 * 240 * 58;
const levMax = Math.max(...R.reactions.filter(r => uls.includes(r[1])).map(r => r[4]));
const out = {
  meta: { section: S, selfA, Pn_t, Mn, Vn, Tn, weldCap, wallT, wallV, steelLength: +steelLen.toFixed(2), steelMassEN: +(steelLen * 3.30).toFixed(1) },
  equilibrium: equil, hoodRaised, members: members.slice(0, 12), allMembers: members, allWelds: welds, maxMember: members[0], welds: welds.slice(0, 8), maxWeld: welds[0], deflection: defl.slice(0, 8), maxDefl: defl[0],
  feet, uplift, cg: { x: +(cg.x * 1000).toFixed(0), y: +(cg.y * 1000).toFixed(0), D: +(Dtot / 1000).toFixed(3) }, stability: stab,
  frequency: { swayMm: +dispE.toFixed(3), f: +freq.toFixed(1), limit: 2.9 },
  loadedWeight: +((Dtot + 0 + M.meta.payloadKg * g) / 1000).toFixed(2), anchors, leveller: { demand: +(levMax / 1000).toFixed(2), cap: +(levCap / 1000).toFixed(2), ratio: +(levMax / levCap).toFixed(3) },
};
fs.writeFileSync(process.argv[4], JSON.stringify(out, null, 1));
const p = x => JSON.stringify(x);
console.log('EQUILIBRIUM'); for (const e of equil) console.log(` ${e.case} FZ ${e.appliedFZ} / ${e.reactFZ}  FX ${e.appliedFX} / ${e.reactFX}  FY ${e.appliedFY} / ${e.reactFY}`);
console.log('MEMBERS top 5'); members.slice(0, 5).forEach(m => console.log(' ' + p(m)));
console.log('WELDS top 3'); welds.slice(0, 3).forEach(m => console.log(' ' + p(m)));
console.log('DEFLECTION top 3'); defl.slice(0, 3).forEach(m => console.log(' ' + p(m)));
console.log('FEET'); feet.forEach(f => console.log(' ' + p(f)));
console.log('UPLIFT', uplift.length, 'CG', p(out.cg));
console.log('STABILITY'); stab.forEach(s => console.log(' ' + p(s)));
if (anchors) { console.log('ANCHORS'); anchors.forEach(a => console.log(' ' + p(a))); }
console.log('LEVELLER', p(out.leveller));
console.log('FREQ', p(out.frequency), 'loaded weight kN', out.loadedWeight, 'Tn kNm', (Tn / 1e6).toFixed(3), 'max torsion member', p(members.reduce((m, x) => Math.abs(x.T) > Math.abs(m.T) ? x : m)));
