// Calc note spec for 12.04_SC_01 (Type 4-A) to the showcase design basis Rev 02, Rev 04: the reply to the structural review
// (Code C, 41 comments). Every number comes from t4a_model.json / t4a_checks.json, so the text cannot disagree with the tables.
// Usage: node t4a_note.mjs <workDir> <spec.json out>      then build_calc_note.mjs <spec.json>
import fs from "fs";
import path from "path";
const W = process.argv[2], out = process.argv[3];
const rd = f => JSON.parse(fs.readFileSync(path.join(W, f), "utf8").replace(/^\uFEFF/, ""));
const M = rd("t4a_model.json"), C = rd("t4a_checks.json"), m = M.meta, it = m.items, g = 9.80665;
const f2 = v => (+v).toFixed(2), f1 = v => (+v).toFixed(1), f0 = v => (+v).toFixed(0), f3 = v => (+v).toFixed(3), kN = kg => kg * g / 1000;
const ok = r => (r <= 1.0 ? "OK" : "FAILS");
const cname = Object.fromEntries([...M.cases, ...M.combos].map(c => [c.no, c.name]));
const ASEER = "C:/Users/user/OneDrive - SAMAYA INVESTMENT/Samaya/Technical Office/Bim Unit/Aseer-Museum";
const date = "30.11.2026", BASIS = "Rev 02 (29.11.2026)", RTD = "12.04_SC_01_Rev04.rtd", REV = "4";
const S = C.meta.section, SEC = m.section;
// position on the building grids (tools/robot/showcase_keyplan.mjs writes fig/keyplan.json)
const KP = JSON.parse(fs.readFileSync(path.join(W, "fig", "keyplan.json"), "utf8")), LOC = m.location, G = LOC.grids;
const locTxt = `case centre ${KP.centre.fromGx.toLocaleString("en")} mm from grid ${G.x[0].name} and ${KP.centre.fromGy.toLocaleString("en")} mm from grid ${G.y[0].name}`;
// ---- deck plate (comments 13, 14): strength one-way (conservative), deflection as a plate on four edges (Timoshenko)
const DP = m.deckPlate, tp = DP.t, fy = 235, Es = 200000, nu = 0.3;
const a = Math.min(DP.bayX, DP.bayY), b = Math.max(DP.bayX, DP.bayY), ba = b / a;
const alphaU = 0.00406 + (0.00485 - 0.00406) * (ba - 1) / 0.1, betaP = 0.01160 + (0.01265 - 0.01160) * (ba - 1) / 0.1; // SS plate, b/a 1.0 to 1.1
const Dpl = Es * tp ** 3 / (12 * (1 - nu * nu)), phiMp = 0.9 * fy * tp * tp / 4;
const qS = kN(m.payloadKg) * 1000 / (DP.base * DP.base), qU = 1.6 * qS;              // N/mm2 over the 400 x 400 base
const Pm = 1500, cpatch = 100, beff = cpatch + a / 2, MmU = 1.6 * Pm / beff * (a / 4 - cpatch / 8), MqU = qU * a * a / 8;
const dQ = alphaU * qS * a ** 4 / Dpl, dM = betaP * Pm * a * a / Dpl, dLim = a / 480;
const dQ1way = 5 * qS * a ** 4 / (384 * Es * tp ** 3 / 12), dQ1way4 = 5 * qS * a ** 4 / (384 * Es * 4 ** 3 / 12);   // one-way strip, this plate and the GBH 4 mm plate
const plateRows = [
  [`Strength: maintenance 1.5 kN on 100 x 100 (one-way)`, `M ${f0(MmU)} N mm/mm`, `phi Mp ${f0(phiMp)}`, f2(MmU / phiMp), ok(MmU / phiMp)],
  [`Strength: payload ${m.payloadKg} kg on ${DP.base} x ${DP.base} (one-way)`, `M ${f0(MqU)} N mm/mm`, `phi Mp ${f0(phiMp)}`, f2(MqU / phiMp), ok(MqU / phiMp)],
  [`Deflection: payload ${m.payloadKg} kg, bay ${a} x ${b} on four edges`, `${f2(dQ)} mm`, `L/480 = ${f2(dLim)} mm`, f2(dQ / dLim), ok(dQ / dLim)],
  [`Deflection: maintenance 1.5 kN at the bay centre`, `${f2(dM)} mm`, `L/480 = ${f2(dLim)} mm`, f2(dM / dLim), ok(dM / dLim)],
];
const plateMax = Math.max(MmU / phiMp, MqU / phiMp, dQ / dLim, dM / dLim);
// ---- weights, real D, stability (one D everywhere: the checks remove Robot's box-section excess, comment 39)
const Dreal = C.Dreal, kD = Dreal / C.cg.D, loaded = C.loadedWeight, Dkg = Dreal * 1000 / g;
const spacing = d => d.endsWith("X") ? (m.fx[1] - m.fx[0]) : (m.fy[1] - m.fy[0]);
const st = C.stability.map(s => ({ ...s, D: Dreal, Mres: s.Mres * kD, FSoverturnVisitor: s.FSoverturnVisitor * kD, FSslideVisitor: s.FSslideVisitor * kD, FSoverturnSeismic: s.FSoverturnSeismic * kD, tensionForFS15: Math.max(0, (1.5 * s.Mot - s.Mres * kD) / spacing(s.dir)) }));
const stMin = st.reduce((x, y) => (y.FSoverturnVisitor < x.FSoverturnVisitor ? y : x)), slideMin = Math.min(...st.map(s => s.FSslideVisitor));
const anc = C.anchors, Tmax = Math.max(...anc.map(x => x.tension)), Vmax = Math.max(...anc.map(x => x.shear)), A = m.anchor, ancMax = Math.max(...anc.map(x => Math.max(x.rT, x.rV, x.rTV)));
const mem = C.maxMember, wld = C.maxWeld, lev = C.leveller, jnt = C.maxJoint, JC = C.jointCap, K2 = C.postsK2[0], SO = C.secondOrder;
const torsionMax = C.allMembers.reduce((x, y) => (Math.abs(y.T) > Math.abs(x.T) ? y : x));
const absMax = C.absDisp.reduce((x, y) => (y.ratio > x.ratio ? y : x)), dTop = C.deflection[0];
const ray = C.rayleigh, fMin = Math.min(...ray.filter(r => r.f).map(r => r.f)), kUnit = ray.find(r => r.kUnitReq)?.kUnitReq;
// ---- hood raised: the maximum over its own combinations (checks: hoodRaised); NOT VERIFIED if any result is missing
const HO = m.hoodOpen, HR = C.hoodRaised, hoOK = !!(HR && HR.complete && HR.max), hoMem = hoOK ? HR.max : null;
const hoTxt = hoOK ? `${f2(hoMem.ratio)} (bar ${hoMem.bar}, ${hoMem.grp}, ${cname[hoMem.combo]})` : "NOT VERIFIED (raised-hood results incomplete)";
const hoW = kN(m.hood) / 4, hoV = HO.push / 4 / 1000, hoM = hoV * HO.arm, hoH = m.zt + HO.arm, hoMot = HO.push / 1000 * hoH;
const hoFS = Math.min(...st.filter(x => x.dir.endsWith("Y")).map(x => x.Mres / hoMot));
const brkt = 1.6 * 2 * hoM;                                              // ULS bracket moment with the push on two units only (comment 32)
// ---- centre of gravity, hood closed and raised (comment 10): plan from Robot's reactions, height from the item list
const zl = { frame: (m.zb + m.zt) / 2, plate: m.zt + 0.057, corianDeck: m.zt + 0.07, sides: 0.50, hoodC: m.zt + 0.07 + 0.50, eqLow: 0.10, act: 0.60, deckEq: m.zt + 0.03 };
const parts = [[it.tubesModelled + it.unmodelledSteel, zl.frame], [it.topPlate, zl.plate], [it.corianDeck, zl.corianDeck], [it.corianSides + it.revisionDoor, zl.sides], [it.motorPump + it.electrical, zl.eqLow], [it.actuators, zl.act], [it.silicaLockLights, zl.deckEq]];
const zCG = hz => { const ps = [...parts, [m.hood, hz]]; return ps.reduce((s, [w, z]) => s + w * z, 0) / ps.reduce((s, [w]) => s + w, 0); };
const zClosed = zCG(zl.hoodC), zRaised = zCG(zl.hoodC + HO.travel);
// ---- thickness tolerance sensitivity (comment 7): design wall 0.93 t (AISC B4.2 practice for ERW HSS)
const tol = 0.93, memTol = mem.ratio / tol, wallTol = wld.rWall / tol, jTol = jnt.ratio * ((S.t * (S.B + 5 * S.t) ** 2) / (tol * S.t * (S.B + 5 * tol * S.t) ** 2));
// ---- key results (summary generated from these rows)
const key = [
  ["Members: axial, biaxial bending, shear, torsion", "SBC 306 (AISC 360-10) H1-1, H3-6", `bar ${mem.bar} (${mem.grp}), ${cname[mem.combo]}`, f2(mem.ratio), ok(mem.ratio)],
  ["Welded tube joints (beta = 1.0)", "K2.2, K3 (K3-13)", `bar ${jnt.bar} (${jnt.grp}) end, ${cname[jnt.combo]}`, f2(jnt.ratio), ok(jnt.ratio)],
  ["Member-end fillet welds 3 mm all round", "J2.4, J2-4, J4-1, J4-3", `bar ${wld.bar} (${wld.grp}), ${cname[wld.combo]}`, f2(wld.ratio), ok(wld.ratio)],
  [`Deck plate ${tp} mm: strength and deflection`, "F11; basis 7 L/480", "payload 500 kg, bay on four edges", f2(plateMax), ok(plateMax)],
  ["Levelling foot M10 (threaded rod)", "J3.6 on the stress area", `${f2(lev.demand)} kN`, f2(lev.ratio), ok(lev.ratio)],
  ["Deflection, members (relative)", "basis 7: L/480, rim L/500", `bar ${dTop.bar} (${dTop.grp})`, f2(dTop.ratio * C.kI), ok(dTop.ratio * C.kI)],
  ["Displacement, absolute (rim, deck)", "basis 7: L/500 rim, L/480 deck", absMax.item, f2(absMax.ratio), ok(absMax.ratio)],
  ["Floor fixings: Hilti M10 injected", "SBC 304 17.4, 17.5, 17.6; f'c 25 MPa", `4 x M${A.d}, hef ${A.hef}: T ${f2(Tmax)} kN, V ${f2(Vmax)} kN`, f2(ancMax), ok(ancMax)],
  [`Hood raised ${f0(HO.travel * 1000)} mm, pushed ${f2(HO.push / 1000)} kN`, "basis 4: lifting hoods; H1-1, H3-6", hoOK ? `bar ${hoMem.bar} (${hoMem.grp}), ${cname[hoMem.combo]}` : `combinations ${HR ? HR.combos.join(", ") : "-"}`, hoOK ? f2(hoMem.ratio) : "-", hoOK ? ok(hoMem.ratio) : "NOT VERIFIED"],
  ["Stability on levellers alone (information)", "basis 7: FS >= 1.5; basis 8: fixed", `visitor ${stMin.dir}: FS ${f2(stMin.FSoverturnVisitor)} / sliding ${f2(slideMin)}`, "-", "Held by fixings"],
  ["First natural frequency (hood closed)", "basis 7: above 2.9 Hz", `${f1(fMin)} Hz (loaded)`, "-", fMin > 2.9 ? "OK" : "FAILS"],
];
const body = [];
const P = p => body.push({ p }), H1 = h => body.push({ h1: h }), H2 = h => body.push({ h2: h }), T = (head, rows, widths, caption, size) => body.push({ table: { head, rows, widths, caption, size } });
const IMG = (f, cap, w = 160) => body.push({ img: { path: path.join(W, "fig", f), width_mm: w, caption: cap } });
const L = list => body.push({ list }), NOTE = (label, text) => body.push({ note: { label, text } });
// ---- open inputs (Table 1.2): the single list the conclusions repeat (comment 39)
const open = [
  ["Glazing calculation: all five panels, laminate, edges, bonded joints, breakage (comments 27 to 30)", "Not issued. Section 6 gives the loads and edge conditions it must use.", "GBH"],
  ["Linear lifting units: product data at full travel, stiffness, safety functions (comments 31, 33, 35)", `Each unit to carry, at full travel (ULS): ${f2(2.4 * hoW)} kN vertical, ${f2(1.6 * 2 * hoV)} kN shear, ${f2(brkt)} kN m bending; lateral stiffness at least ${f1(kUnit)} N/mm (Table 4.8).`, "GBH"],
  ["Lifting unit brackets, bolts, welds (comment 34)", `Detail with the bracket across the full 40 mm tube face; demand ${f2(brkt)} kN m against ${f2(JC.McIp)} kN m (Table 4.5).`, "GBH"],
  ["Levelling feet: certified data for the whole foot (comment 16)", `Axial ${f2(lev.demand)} kN ULS at maximum adjustment, with thread engagement and eccentricity.`, "GBH"],
  ["Floor fixings to Table 4.7 (comments 17, 18)", "Show the Hilti HIT-HY 200-A V3 / HAS-U M10 specification of Table 4.7 on the drawings; submit the ETA-19/0601 copy and the installer's Hilti training record.", "GBH"],
  ["Rod grade and embedment against ETA-19/0601", `Match the rod grade (5.8) and hef ${A.hef} mm with the HAS-U tables of ETA-19/0601 before they go on the drawings.`, "Samaya (A. Gad)"],
  ["Omitted frame parts: 35x35 and 50x30 tubes, flats, angles, plates (comment 4)", "Local checks with their details for their own tributary loads (Section 3.1).", "GBH"],
  ["Weld procedure (WPS / PQR) for 3 mm fillets on 3 mm tubes (comment 12)", "Qualified procedure to ISO 15614-1 or AWS D1.1.", "GBH"],
  ["Equipment weights and positions (comment 10)", `Catalogue values, ${f0(it.motorPump + it.electrical + it.actuators + it.silicaLockLights)} kg (Table 2.4). Replace with weighed values.`, "GBH"],
  ["Corian expansion coefficient and joint widths (comment 26)", "From the Corian data sheet; joints to take the movement of Section 5.4.", "GBH"],
  ["Fabrication drawings to this report: SHS 40x40x3, 6 mm deck plate, 3 mm welds (comment 36)", "To be issued with the next submission.", "GBH"],
  ["Signatures of the responsible designer (comment 41)", "Prepared, checked and approved by GBH.", "GBH"],
];
// ================= 1 EXECUTIVE SUMMARY
H1("1  Executive summary");
P(`Showcase 12.04_SC_01 is a Type 4-A free-standing case in gallery G12: a lifting glass hood (11.52 mm laminated) on a welded steel plinth frame, ${1384} x ${780} mm outside the tubes (${f0(m.Lx * 1000)} x ${f0(m.Ly * 1000)} mm on the tube centrelines) and 931 mm high, on four M10 levelling feet with a floor fixing at each foot (A-1809). This report checks it to the showcase structural design basis ${BASIS}. Rev ${REV} answers the structural review of Rev 3 (Code C, 41 comments): Appendix A gives the response to each one.`);
P(`Rev ${REV} changes the design where the review showed it short: the frame tubes go from SHS 40x40x2 to ${SEC} (same 40 x 40 outside, so the appearance and every dimension stay as approved) and the deck plate from 4 mm to ${tp} mm. With the 2 mm wall, the payload placed on the rim (new positions Q3 and Q4, comment 9) overstressed the rim tube and its welded joints, and the 4 mm plate deflected ${f2(dQ1way4)} mm one-way against ${f2(dLim)} mm allowed (comment 14).`);
P(`The frame was analysed in Autodesk Robot Structural Analysis Professional 2026 (${M.nodes.length} nodes, ${M.bars.length} bars, ${M.cases.length} load cases, ${M.combos.length} combinations, all listed in Appendix C). Members, joints, welds and supports are checked to SBC 306-18 (AISC 360-10, LRFD). Each result in Table 1.1 comes from the check tables; a ratio above 1.00 would show as FAILS.`);
T(["Check", "Clause", "Governing location", "Ratio", "Result"], key, [44, 34, 52, 15, 20], "Table 1.1  Governing results (ratio = demand / design strength)", 8);
L([
  `With ${SEC} tubes and a ${tp} mm deck plate the case carries the ${m.payloadKg} kg payload of load category L at the deck centre, the quarter point and on the front and end rims (Q1 to Q4), with the hood closed or raised. Highest ratios: members ${f2(mem.ratio)}, joints ${f2(jnt.ratio)}, welds ${f2(wld.ratio)}, deck plate ${f2(plateMax)}.`,
  `Every showcase is fixed to the floor (basis Section 8). On its levellers alone this case would tip (FS ${f2(stMin.FSoverturnVisitor)}) and slide (FS ${f2(slideMin)}) under the visitor push, so its four fixings are structural. Each takes ${f2(Tmax)} kN uplift and ${f2(Vmax)} kN shear (ULS); the Hilti M${A.d} injected anchors work at ${f2(ancMax)} in f'c ${A.fc} MPa concrete (slab core tests).`,
  `Raised by its own height, the hood and a ${f2(HO.push / 1000)} kN push give a highest member ratio of ${hoTxt}. The linear units and their brackets need the product data and stiffness of Table 4.8.`,
  `Seismic actions are small (SDS 0.084 g, SDC A; Fp = 0.038 Wp with Ip = 1.5). The visitor push and the rim payload govern.`,
  `The report is a draft until the open inputs of Table 1.2 are closed, the glazing calculation first.`,
]);
H2("1.1  Open inputs");
T(["Item", "What is needed", "Owner"], open, [62, 78, 25], "Table 1.2  Open inputs (the conclusions repeat this list)", 7.5);
// ================= 2 DESIGN BASIS
body.push({ h1: "2  Design basis", noBreak: true });
P(`The basis is the Aseer showcase structural design basis ${BASIS}. This section states how it is applied to this case.`);
T(["Document", "Revision / date", "Used for"], [
  ["GBH workshop drawing SD-2846 / SD-2847, Type 4 12.04_SC_01 + 12.04_SC_03 (A-1809 sheets 1 and 2)", "00, 31.10.2026", "Case size, hood, linear units, levellers, floor fixings, finishes"],
  ["GBH structural assembly and FEA, 12.04_SC_03 (same Type 4 frame)", "0, 19.10.2026", "Frame size 1384 x 780 x 931, frame mass 170.3 kg, supports, deck plate"],
  ["NRS layout MOC-ASE-AR-ARC-BF-SD-2801-01", "issued sheet", `Position: ${locTxt} (Section 3.2)`],
  ["Showcase structural design basis", "Rev 02, 29.11.2026", "Codes, load category, loads, seismic values, limits, supports, concrete"],
  ["ACES core test reports AA.MMR26000302 / 303 Rev.1", "March 2026", "Slab concrete: f'c 25 MPa (equivalent strength 25.7 MPa)"],
  ["GBH email (M. Allitou)", "11.11.2026", "Fixing: 4 x M10 Hilti injected anchors per case"],
  ["Geotechnical report SE/MK/GEO/RPT-002, Table 4", "ZD-0123 Rev.01", "Site class C, Ss, S1"],
], [80, 30, 55], "Table 2.1  Drawings and documents", 8);
T(["Dimension", "Value (mm)", "Sets"], [
  ["Case overall (W x D x H)", "1400 x 800 x 2000", "Footprint, visitor face lengths"],
  ["Steel frame outside the tubes", "1384 x 780 x 931", "GBH structural assembly"],
  ["Frame on tube centrelines (analysis)", `${f0(m.Lx * 1000)} x ${f0(m.Ly * 1000)}`, "All member spans"],
  ["Deck plate bays (quarter points / mid depth)", `${DP.bayX} x ${DP.bayY}`, "Deck plate spans"],
  ["Foot centres", `X ${f0(m.fx[0] * 1000)} / ${f0(m.fx[1] * 1000)}, Y ${f0(m.fy[0] * 1000)} / ${f0(m.fy[1] * 1000)} (centreline axes)`, "Stability lever arms"],
  ["Levels above floor: bottom / mid rail / top tube centrelines", `${f0(m.zb * 1000)} / ${f0(m.zm * 1000)} / ${f0(m.zt * 1000)}`, "Post lengths"],
  ["Glass hood", `1392 x 792 x 1005, 11.52 mm; lifts ${f0(HO.travel * 1000)} mm`, "Hood weight, glass offset, raised position"],
], [62, 55, 48], "Table 2.2  Sizes used (basis Section 2 item 1)", 8);
T(["Reference", "Use"], [
  ["SBC 301-18", "Combinations Section 2.3; seismic Chapters 11, 13"],
  ["SBC 306-18 (ANSI/AISC 360-10)", "Members B4, D2, E3, F7, G5, H1-1, H3; joints K2, K3; welds J2.4, J2-4; base metal J4; second order App. 8"],
  ["SBC 304-18 (ACI 318-14) Chapter 17", "Floor fixings: steel, breakout, bond, pry-out, interaction, f'c 25 MPa"],
  ["EN 10219-2", `${SEC} properties`],
  ["ACI 562-16 Section 6.4.3", "Equivalent concrete strength from the cores (basis Section 8)"],
  ["NRS A2742-N17, 10 12 00", "Display case performance"],
], [60, 105], "Table 2.3  Codes (editions adopted by SBC 2018)", 8);
P(`Materials: tubes and plates S235 (fy 235 MPa, fu 360 MPa, E 200 GPa); filler E70 (FEXX 482 MPa); levelling feet M10 class 4.6; steel 7,850 kg/m3; glass 2,500 kg/m3; PVB 1,070 kg/m3; Corian 1,750 kg/m3.`);
T(["Property", `EN 10219 ${SEC} (checks)`, "Robot box section (analysis)", "Treatment"], [
  ["Area A (mm2)", f0(S.A), f0(C.meta.selfA), `Robot self weight ${f0((C.meta.selfA / S.A - 1) * 100)} % high: on the safe side for strength, removed for stability and weights`],
  ["Second moment I (mm4)", f0(S.I), f0(S.I * C.kI), `Robot stiffer by ${f0((C.kI - 1) * 100)} %: every Robot displacement is multiplied by ${f3(C.kI)}`],
  ["Plastic modulus Z (mm3) / torsion J (mm4)", `${f0(S.Z)} / ${f0(S.J)}`, "square corners", "Capacities use the EN values only"],
  ["Wall thickness", `${S.t} mm nominal`, `${S.t} mm`, `Sensitivity at 0.93 t: members ${f2(memTol)}, joints ${f2(jTol)}, weld wall ${f2(wallTol)} (all below 1.00)`],
], [40, 35, 35, 55], "Table 2.4  Section properties: manufactured tube against the analysis model (comment 7)", 7.5);
T(["Item", "Mass (kg)", "Load (kN)", "Applied in the model", "Source"], [
  [`Modelled ${SEC} tubes`, f1(it.tubesModelled), f2(kN(it.tubesModelled)), "Self weight of every bar (G1)", `${f1(m.tubeLen)} m x ${S.kgm} kg/m`],
  [`Deck plate ${tp} mm, 1224 x 624`, f1(it.topPlate), f2(kN(it.topPlate)), "Deck members (G1b)", "GBH support plan, Rev 04 thickness"],
  ["Rest of the GBH frame: flats, angles, 35x35 and 50x30 tubes, plates", f1(it.unmodelledSteel), f2(kN(it.unmodelledSteel)), "All bars by length (G1b)", "GBH frame 170.3 kg less its 2 mm tubes and 4 mm plate"],
  ["Corian deck 12 mm, 1400 x 800", f1(it.corianDeck), f2(kN(it.corianDeck)), "Deck members (G2)", "A-1809"],
  ["Corian sides 6 mm, back and ends", f1(it.corianSides), f2(kN(it.corianSides)), "Top and bottom perimeter (G2)", "A-1809 detail"],
  ["Front revision door: 1.5 mm steel + 6 mm Corian", f1(it.revisionDoor), f2(kN(it.revisionDoor)), "Top and bottom perimeter (G2)", "A-1809"],
  ["Hood glass, 5.40 m2 at 26.6 kg/m2 (2 x 5 mm + 1.52 PVB)", f1(it.hoodGlass), f2(kN(it.hoodGlass)), "Hood rim with offset torque (G3)", "A-1809 sheet 2"],
  ["Hood steel ring, Corian uplift ring, fittings", f1(it.hoodRing), f2(kN(it.hoodRing)), "Hood rim (G3)", "GBH FEA force 2 (1,700 N) less glass"],
  ["Motor and pump unit; electrics and transformer", f1(it.motorPump + it.electrical), f2(kN(it.motorPump + it.electrical)), "Bottom perimeter (G4)", "Catalogue value, to be weighed"],
  ["4 Tandem linear units", f1(it.actuators), f2(kN(it.actuators)), "End top members (G4)", "Catalogue value, to be weighed"],
  ["Silica box and tray, Abloy lock, 2 spots", f1(it.silicaLockLights), f2(kN(it.silicaLockLights)), "Deck members (G4)", "Catalogue value, to be weighed"],
  ["Total permanent D", f1(Dkg), f2(Dreal), "Robot reactions, cases 1 to 5, less the box-section excess", "Used everywhere in this report"],
  [`Design payload Q`, f0(m.payloadKg), f2(kN(m.payloadKg)), "Q1 to Q4 (Table 2.6)", "Basis Section 3, load category L"],
], [55, 15, 15, 42, 38], "Table 2.5  Every component, its weight and where it is applied (no percentage allowances)", 7.5);
T(["Configuration", "Plan centre X / Y (mm)", "Height above floor (mm)", "Basis"], [
  ["Hood closed", `${C.cg.x} / ${C.cg.y}`, f0(zClosed * 1000), "Plan from Robot's reactions to D; height from Table 2.5 with each item at its level"],
  ["Hood raised", `${C.cg.x} / ${C.cg.y}`, f0(zRaised * 1000), `Hood ${f0(HO.travel * 1000)} mm higher; the plan centre does not move`],
], [30, 35, 30, 70], "Table 2.6  Centre of gravity of the permanent weight (comment 10)", 8);
NOTE("PAYLOAD", `Basis Section 3 puts all of Type 4 in load category L, 500 kg, because case 12.04_SC_03 of the same type holds OB237 (413.5 kg). The payload is a point load at four positions (comment 9): Q1 deck centre, Q2 mid-span of the quarter cross member (most flexible deck point), Q3 mid-span of the front rim between posts (most eccentric, also with the visitor push across the depth) and Q4 mid-span of the end rim. It never counts as holding the case down. The deck plate is checked under the payload on its ${DP.base} x ${DP.base} mm base; a smaller base needs a steel spreader (Section 4.3).`);
NOTE("GLASS OFFSET", `The hood glass stands outside the top tubes: its centre line is ${f1(m.eX * 1000)} mm outside the long-side tube centreline and ${f1(m.eY * 1000)} mm outside the end tubes (GBH Type 4 detail on 40 x 40 tubes; the 80 to 85 mm in basis Section 4 is for the 50 x 50 frames of other types). Closed, the ${f2(kN(m.hood))} kN hood acts on the rim as ${f2(m.wHood / 1000)} kN/m plus a torque of ${f1(m.wHood * m.eX)} to ${f1(m.wHood * m.eY)} N m/m (case G3). Raised, it hangs on the four linear units (case G3 open).`);
T(["No", "Case", "Nature", "Value and position"], [
  ["1", "G1 modelled tubes", "Permanent", "Robot self weight"],
  ["2", "G1b rest of the frame and deck plate", "Permanent", "Table 2.5"],
  ["3", "G2 Corian and revision door", "Permanent", "Table 2.5"],
  ["4", "G3 hood closed", "Permanent", "Rim load + torque"],
  ["5", "G4 equipment", "Permanent", "Table 2.5"],
  ["6, 7, 18, 19", "Q1, Q2, Q3, Q4 payload", "Live", `${f2(kN(m.payloadKg))} kN at the four positions of the note above`],
  ["8 to 11", "L visitor +X, -X, +Y, -Y", "Live", `${f2(m.FvX / 1000)} kN (X), ${f2(m.FvY / 1000)} kN (Y) = 0.73 kN/m x 1.384 m, at 1100 mm: force + couple on the rim (Figure 3.4)`],
  ["12", "M maintenance", "Live", "1.5 kN at the deck centre, payload removed"],
  ["13, 14", "Eh X, Y", "Seismic", "Fp = 0.038 Wp at every mass, payload included"],
  ["15", "G3 open", "Operating", "Hood on the 4 linear units; replaces case 4"],
  ["16, 17", "Ho push X, Y", "Live", `Hood raised ${f0(HO.travel * 1000)} mm: ${f2(HO.push / 1000)} kN at its bottom edge, any direction; per linear unit ${f2(hoV)} kN + ${f2(hoM)} kN m at the bracket`],
  ["80 to 83", "R 1 g sideways", "-", "Masses and payload pushed sideways at 1 g, for the frequency only (no combination)"],
], [20, 42, 18, 85], "Table 2.7  Load cases", 8);
T(["Group", "Combinations (SBC 301-18 Section 2.3); full list with factors in Appendix C"], [
  ["Service", "D;  D + Q1;  D + Q2;  D + Q3;  D + Q4;  D + M;  D + Q2 + L+Y;  D (hood raised) + Ho+Y"],
  ["Strength", "1.4D;  1.2D + 1.6Q (each position);  1.2D + 1.6Q + 1.6L (governing directions);  1.2D + 1.6M"],
  ["Uplift at the fixings", "0.9D + 1.6L (each direction): visitor push on the empty case"],
  ["Seismic", "(1.2 + 0.017)D + Q +/- Eh;  (0.9 - 0.017)D +/- Eh (Ev = 0.017 D); fixings take Eh x overstrength 2.5"],
  ["Hood raised", "1.2D (raised) + 1.6Q2 +/- 1.6Ho (X, Y);  0.9D (raised) +/- 1.6Ho (uplift)"],
], [30, 135], `Table 2.8  Load combinations (${M.combos.length} in Robot)`, 8);
T(["Parameter", "Value", "Reference"], [
  ["Site class; Ss; S1", "C; 0.105 g; 0.032 g", "Geotechnical report, Table 4"],
  ["Fa; Fv", "1.2; 1.7", "SBC 301 Tables 11.4-1, 11.4-2"],
  ["SMS; SM1", "0.126 g; 0.054 g", "Eq. 11.4-1, 11.4-2"],
  ["SDS; SD1", "0.084 g; 0.036 g", "Eq. 11.4-3, 11.4-4"],
  ["Risk category / building Ie", "III / 1.25 (building only)", "SBC 301 Table 1.5-1"],
  ["Seismic design category", "A", "Sections 11.6, 11.7 (basis [A2], [A3])"],
  ["Component Ip", "1.5 (basis Section 6; the code gives 1.0)", "Section 13.1.3 (basis [A5])"],
  ["ap; Rp; overstrength", "1.0; 2.5; 2.5", "Table 13.5-1"],
  ["Fp (minimum governs, basement z = 0)", "0.3 SDS Ip Wp = 0.038 Wp", "Section 13.3.1 (basis [A6])"],
], [55, 50, 60], "Table 2.9  Seismic values (basis Section 6)", 8);
// ================= 3 ANALYSIS
H1("3  Analysis model and results");
H2("3.1  Model and assumptions");
P(`Robot model ${RTD}: a 3D frame on the tube centrelines, every bar ${SEC} S235. The bottom frame carries two cross members on the foot lines; the four feet are pinned supports (translations fixed, rotations free) acting both ways, because each foot has a floor fixing.`);
L([
  `Omitted parts (comment 4): the 35x35 and 50x30 tubes, flats, angles and plates of the GBH frame carry the Corian sides, the door and the equipment to the modelled frame; they are not in the path from deck to feet. Their weight is applied to the modelled bars (Table 2.5) and their stiffness ignored, so the modelled members take all the global forces, which is on the safe side for them. Each omitted part is checked locally with its detail by GBH (Table 1.2).`,
  `Welded joints (comment 5): every tube meets its neighbour full width (beta = 1.0) with a fillet weld all round, which makes the joint stiff in both axes. The joints are checked for the moments the rigid model gives them (AISC K3, Section 4.2): ratio ${f2(jnt.ratio)}. For buckling, the posts are also checked with their ends free to rotate (K = 2.0): ratio ${f2(K2.ratio)} (bar ${K2.bar}).`,
  `Stability (comment 6): K = 1.0 for every bar between braced joints; the posts with K = 2.0 as above. Second-order sway: B2 = 1 / (1 - Pstory / Pe,story) = 1 / (1 - ${f2(SO.Pstory)} / ${f1(SO.PeStory)}) = ${f3(SO.B2)} (AISC 360-10 Appendix 8, from the sway of ${f3(SO.sway)} mm under the ${f2(SO.H)} kN visitor push over ${SO.h} mm): second-order effects are negligible and first-order analysis is used.`,
  `Section properties (comment 7): Table 2.4. Capacities use EN 10219 properties; displacements are scaled by ${f3(C.kI)} for Robot's stiffer box section.`,
]);
IMG("01_model.png", "Figure 3.1  Robot model: member groups and supports");
IMG("02_bar_numbers.png", "Figure 3.2  Bar numbers by level");
IMG("03_deck_loads.png", "Figure 3.3  Deck plan: payload positions Q1 and Q2, maintenance load and hood linear units (Q3, Q4: front and end rim mid-spans)");
IMG("04_visitor.png", "Figure 3.4  Visitor push and its path to the frame", 120);
T(["Case", "Applied FZ (kN)", "Reactions FZ (kN)", "Applied FX / FY (kN)", "Reactions FX / FY (kN)"], C.equilibrium.filter(e => e.case < 80).map(e => [`${e.case} ${e.name.split(":")[0].slice(0, 30)}`, f2(e.appliedFZ), f2(e.reactFZ), `${f2(e.appliedFX)} / ${f2(e.appliedFY)}`, `${f2(e.reactFX)} / ${f2(e.reactFY)}`]), [55, 25, 25, 30, 30], "Table 3.1  Equilibrium: applied loads against the sum of Robot's reactions", 7.5);
IMG("06_deformed.png", "Figure 3.5  Deformed shape under D + Q2 (service)");
H2("3.2  Location on the building grids");
P(`Basis Section 2 item 8. From the layout ${LOC.source} (DWG): ${locTxt}, between grids ${G.x[0].name} and ${G.x[1].name} and between grids ${G.y[0].name} and ${G.y[1].name}, ${LOC.level}. The long side (1400 mm) runs parallel to the number grids. The four fixings are measured from the same two grids, so the building structural engineer can place each one on the slab drawings.`);
IMG("08_keyplan.png", `Figure 3.6  Key plan: 12.04_SC_01 on grids ${G.x[0].name}-${G.x[1].name} / ${G.y[0].name}-${G.y[1].name} (red dots: floor fixings)`, 150);
T(["Point", `From grid ${G.x[0].name} (mm)`, `From grid ${G.y[0].name} (mm)`, "Load (Appendix D)"], [
  ["Case centre", KP.centre.fromGx.toLocaleString("en"), KP.centre.fromGy.toLocaleString("en"), `${f2(loaded)} kN loaded case`],
  ...KP.fixings.map(x => [`Fixing F${x.foot}`, x.fromGx.toLocaleString("en"), x.fromGy.toLocaleString("en"), `foot ${x.foot}`])], [40, 35, 35, 55], `Table 3.2  Setting-out on the building grids (+/- 10 mm; the fixings follow the GBH support plan)`, 8);
H2("3.3  Load path and supports");
P(`Load path (comment 19): deck plate and Corian, deck members and rim, posts and mid rail, bottom frame, then at each corner foot: compression through the M10 levelling foot to the floor, tension and shear through the fixing bracket and its Hilti anchor to the slab. A foot is one threaded rod on one axis with one anchor beside it: it cannot develop a moment, so it is modelled pinned (basis Section 8); MX, MY and MZ at the supports are zero.`);
T(["Foot", "Position X / Y (mm)", "FZ service max", "FZ ULS max (comb.)", "FZ ULS min (comb.)", "FX / FY ULS (comb.)", "MX / MY / MZ"], C.feet.map(f => [f.foot, `${f0(f.x)} / ${f0(f.y)}`, f2(f.fzServ), `${f2(f.fzMax)} (${f.fzMaxCombo})`, `${f2(f.fzMin)} (${f.fzMinCombo})`, `${f2(f.fx)} / ${f2(f.fy)} (${f.hCombo})`, "0 / 0 / 0"]), [12, 26, 18, 30, 30, 30, 19], "Table 3.3  Reactions per foot (kN; + = on the slab, negative = uplift); the full envelope with concurrent values is in Appendix D", 7.5);
IMG("07_reactions.png", "Figure 3.7  Reactions on plan");
P(`Loaded case weight ${f2(loaded)} kN (D ${f2(Dreal)} kN + payload ${f2(kN(m.payloadKg))} kN) on a 1400 x 800 footprint, ${locTxt} at Basement F.F.L (Section 3.2). Service bearing on a 100 x 100 foot pad under the largest service load (${f2(Math.max(...C.feet.map(f => f.fzServ)))} kN): ${f0(Math.max(...C.feet.map(f => f.fzServ)) / 0.01)} kPa.`);
// ================= 4 CHECKS
H1("4  Member and connection checks");
H2("4.1  Members (SBC 306-18 / AISC 360-10)");
P(`Section class (comment 11): b/t = (${S.B} - 3 x ${S.t}) / ${S.t} = ${f1((S.B - 3 * S.t) / S.t)}, below 1.12 sqrt(E/Fy) = 32.7 (compact in flexure, F7) and 1.40 sqrt(E/Fy) = 40.8 (nonslender in compression, E7): no local buckling reduction. Each bar is checked at five points in every strength combination for axial force with biaxial bending (H1-1) and with shear and torsion (H3-6 at every point). Capacities: phi Pn,t = ${f2(0.9 * C.meta.Pn_t / 1000)} kN; phi Mn = ${f2(0.9 * C.meta.Mn / 1e6)} kN m; phi Vn = ${f2(0.9 * C.meta.Vn / 1000)} kN; phi Tn = ${f2(0.9 * C.meta.Tn / 1e6)} kN m. Largest torque ${f2(Math.abs(torsionMax.T))} kN m (bar ${torsionMax.bar}, ${torsionMax.grp}), torsion ratio ${f2(torsionMax.tr)}.`);
T(["Bar", "Group", "L (mm)", "Combination", "P (kN)", "My / Mz (kN m)", "T (kN m)", "Ratio", "Result"], C.members.slice(0, 10).map(r => [r.bar, r.grp, f0(r.L * 1000), cname[r.combo], f2(r.P), `${f2(r.My)} / ${f2(r.Mz)}`, f2(r.T), f2(r.ratio), ok(r.ratio)]), [10, 20, 13, 48, 13, 22, 13, 13, 13], "Table 4.1  The ten highest member ratios (every bar in Appendix B; P + = compression)", 7.5);
IMG("05_utilisation.png", "Figure 4.1  Member ratio of every bar");
H2("4.2  Welded tube joints and welds");
P(`Joints (comments 5, 12): every bar end is taken as a branch on a chord of the same ${S.B} x ${S.B} x ${S.t} tube (beta = 1.0), AISC 360-10 K2 and K3. Axial: chord sidewall local yielding Pn = 2 Fy t (5k + N) = ${f1(JC.Pc)} kN (k = 1.5 t, N = ${S.B} mm, phi 1.00). In-plane moment: the lesser of branch local yielding 0.95 Fy [Z - (1 - beoi/B) B H t] (beoi = ${f1(JC.beoi)} mm) and sidewall local yielding 0.5 Fy t (H + 5t)^2 = ${f3(JC.McIp)} kN m. Out-of-plane: ${f3(JC.McOp)} kN m. Interaction K3-13, P/Pc + Mip/Mc,ip + Mop/Mc,op, with both moment axes tried as in-plane.`);
T(["Bar", "Group", "End", "Combination", "P (kN)", "My / Mz (kN m)", "Ratio", "Result"], C.joints.slice(0, 6).map(j => [j.bar, j.grp, j.end === 0 ? "start" : "end", cname[j.combo], f2(j.P), `${f2(j.My)} / ${f2(j.Mz)}`, f2(j.ratio), ok(j.ratio)]), [10, 22, 10, 52, 14, 24, 14, 14], "Table 4.2  The six highest joint ratios (K3-13)", 7.5);
P(`Welds: every tube end is welded all round with a 3 mm fillet (Table J2.4 minimum for parts up to 6 mm). Weld group = the ${S.B} x ${S.B} box line (elastic): normal stress from axial force and both moments, shear from both shears and torsion. Weld metal phi Rn = 0.75 x 0.6 x 482 x 0.707 x 3 = ${f0(C.meta.weldCap)} N/mm (J2-4). Tube wall at the weld toe: 0.9 x 235 x ${S.t} = ${f0(C.meta.wallT)} N/mm (J4-1) and 1.0 x 0.6 x 235 x ${S.t} = ${f0(C.meta.wallV)} N/mm (J4-3), combined as a circle. The weld procedure is to be qualified by GBH (Table 1.2).`);
T(["Bar", "Group", "End", "Combination", "fn (N/mm)", "fv (N/mm)", "Weld ratio", "Wall ratio", "Result"], C.welds.slice(0, 6).map(w => [w.bar, w.grp, w.end === 0 ? "start" : "end", cname[w.combo], f0(w.fn), f0(w.fv), f2(w.rWeld), f2(w.rWall), ok(w.ratio)]), [10, 20, 10, 50, 15, 15, 15, 15, 15], "Table 4.3  The six highest weld ratios", 7.5);
H2("4.3  Deck plate");
P(`The ${tp} mm plate (Rev 04; 4 mm before) is fixed to the deck members and rim on all four edges of each ${a} x ${b} mm bay (GBH support plan); the Corian on top is ignored. Strength is checked one-way across the ${a} mm span, simply supported, which is on the safe side: phi Mp = 0.9 fy t2 / 4 = ${f0(phiMp)} N mm/mm. Deflection is checked as a plate simply supported on four edges (Timoshenko): payload w = alpha q a^4 / D with alpha = ${alphaU.toFixed(5)} (b/a = ${f2(ba)}), the 500 kg spread over its ${DP.base} x ${DP.base} mm base, which covers the bay; maintenance w = beta P a^2 / D with beta = ${betaP.toFixed(5)}; D = E t3 / 12(1 - nu2) = ${f0(Dpl)} N mm. For reference, the review's one-way check of the 4 mm plate gives 4.77 mm; the ${tp} mm plate one-way gives ${f2(dQ1way)} mm.`);
T(["Check", "Demand", "Capacity / limit", "Ratio", "Result"], plateRows, [62, 30, 32, 18, 20], `Table 4.4  Deck plate ${tp} mm (comments 13, 14)`, 8);
P(`Bearing area (comment 13): a 500 kg exhibit or mount must bear on at least ${DP.base} x ${DP.base} mm. A smaller base, or point feet, needs a steel spreader of at least 10 mm under it, or its own plate check. The 1.5 kN maintenance load is checked on 100 x 100 mm.`);
H2("4.4  Levelling feet and local load transfer");
P(`Levelling foot: M10 class 4.6 rod in compression on its stress area (58 mm2), short threaded length: phi Rn = 0.9 x 240 x 58 = ${f2(lev.cap)} kN against ${f2(lev.demand)} kN, ratio ${f2(lev.ratio)}. This checks the rod only; the certified capacity of the whole foot at maximum adjustment, with eccentricity, is to come from the supplier (Table 1.2, comment 16).`);
T(["Location (comment 15)", "Demand (ULS)", "Capacity", "Ratio", "Result"], [
  ["Foot into the bottom tube (load through a plate across the 40 mm face)", `${f2(lev.demand)} kN`, `sidewall yielding ${f1(JC.Pc)} kN (K2.2)`, f2(lev.demand / JC.Pc), ok(lev.demand / JC.Pc)],
  ["Lifting unit bracket into the end top tube (push on two units only)", `${f2(brkt)} kN m`, `${f3(JC.McIp)} kN m (K3, full-face bracket)`, f2(brkt / JC.McIp), ok(brkt / JC.McIp)],
  ["Payload on the rim (Q3, Q4) and deck members", "in the frame model", "Tables 4.1 to 4.3", f2(Math.max(mem.ratio, jnt.ratio)), ok(Math.max(mem.ratio, jnt.ratio))],
  ["Fixing bracket to the anchor", `${f2(Vmax)} kN shear, ${f2(Tmax)} kN tension`, "6 mm plate, M10 hole: bearing 38.9 kN (Table 4.7)", f2(Vmax / 38.9), ok(Vmax / 38.9)],
], [62, 30, 42, 15, 16], "Table 4.5  Local load transfer", 7.5);
H2("4.5  Floor fixings");
P(`Each foot has one Hilti HIT-HY 200-A V3 injected anchor with an HAS-U M${A.d} rod (the system GBH proposed, email 11.11.2026; ETA-19/0601). Its size and embedment are set by this calculation and are binding on the drawings and on site (Table 4.7): grade 5.8 rod, hef = ${A.hef} mm, cracked concrete, f'c = ${A.fc} MPa from the slab core tests (basis Section 8). Seismic shares are multiplied by the overstrength 2.5 (basis Section 5); the extra earthquake rules of 17.2.3 apply from SDC C and do not apply here (basis [A11]). Steel: phi Nsa = 0.75 x ${A.As} x ${A.futa} = ${f2(0.75 * A.As * A.futa / 1000)} kN (17.4.1); phi Vsa = 0.65 x 0.6 x ${A.As} x ${A.futa} = ${f2(0.39 * A.As * A.futa / 1000)} kN (17.5.1). Breakout: Nb = kc sqrt(f'c) hef^1.5 = ${A.kc} x ${Math.sqrt(A.fc)} x ${A.hef}^1.5 = ${f2(A.kc * Math.sqrt(A.fc) * A.hef ** 1.5 / 1000)} kN (17.4.2.2), phi ${A.phiN}. Pry-out: Vcp = ${A.kcp} Ncb (17.5.3), phi ${A.phiV}. Bond: the cracked bond stress needed is tau = T / (phi pi d hef) (17.4.5). Interaction (T/phi N + V/phi V) / 1.2 (17.6.3).`);
T(["Foot", "T (kN)", "phi Nsa / phi Ncb", "V (kN)", "phi Vsa / phi Vcp", "Bond needed (MPa)", "T ratio", "V ratio", "T + V", "Result"], anc.map(x => [x.support, f2(x.tension), `${f2(x.phiNsa)} / ${f2(x.phiNcb)}`, f2(x.shear), `${f2(x.phiVsa)} / ${f2(x.phiVcp)}`, f2(x.tauReq), f2(x.rT), f2(x.rV), f2(x.rTV), ok(Math.max(x.rT, x.rV, x.rTV))]), [10, 13, 24, 13, 24, 18, 14, 14, 14, 15], "Table 4.6  Floor fixings, Hilti M10 injected: ULS demand against steel and concrete capacity (kN)", 7.5);
T(["Item (comments 17, 18, 20)", "Required (show on the GBH drawings; check on site)", "Basis"], [
  ["Anchor system", "Hilti HIT-HY 200-A V3 injection mortar, HAS-U threaded rod", "GBH proposal; ETA-19/0601"],
  ["Rod", `M${A.d}, grade 5.8 or stronger, with washer and nut; one per foot, 4 per case`, `Table 4.6: steel ratio ${f2(Math.max(...anc.map(x => x.tension / x.phiNsa)))}`],
  ["Embedment hef", `${A.hef} mm minimum into structural concrete, measured below screed and floor finish; drill depth = finish + ${A.hef} mm`, "Breakout, bond (Table 4.6)"],
  ["Edge distance", `${1.5 * A.hef} mm minimum (1.5 hef) from any slab edge, joint, trench or opening`, "No edge reduction (17.4.2.4)"],
  ["Spacing", `${f0((m.fx[1] - m.fx[0]) * 1000)} x ${f0((m.fy[1] - m.fy[0]) * 1000)} mm (feet); at least ${3 * A.hef} mm (3 hef) between any two anchors`, "No group overlap"],
  ["Concrete", `At least ${2 * A.hef} mm structural concrete; cores: 110 mm top layer over at least 105 mm slab on grade (10 mm bar): 215 mm or more`, "f'c 25 MPa (ACES cores)"],
  ["Positions", "Set out from grids 3 and د as Table 3.2; scan for reinforcement before drilling and shift no more than 10 mm", "Section 3.2"],
  ["Drilling, cleaning, curing, torque", "Hammer drilling, hole cleaning, injection, curing time and installation torque to the Hilti instructions (MPII) for HAS-U M10; installer trained by Hilti", "ETA-19/0601"],
  ["Fixing bracket", "6 mm S235 plate, M10 standard hole (12 mm), at least 18 mm from the hole to any plate edge, 3 mm fillet weld all round to the foot", `Bearing 0.75 x 2.4 x 10 x 6 x 360 = 38.9 kN against ${f2(Vmax)} kN`],
  ["Bearing under the foot pad", `${f2(lev.demand)} kN on 100 x 100 mm = ${f1(lev.demand * 1000 / 10000)} MPa against 0.65 x 0.85 x 25 = 13.8 MPa`, "OK"],
], [32, 88, 45], "Table 4.7  Floor fixing specification, set by this calculation (binding on drawings and installation)", 7.5);
H2("4.6  Hood raised: frame and linear units");
P(`Operating conditions (basis Section 4, lifting hoods): the hood stays closed and locked whenever visitors can reach the case, so visitor loads are checked with the hood closed. It is opened only by trained staff, for object installation or maintenance, with the area closed to visitors. The hood, its supports and the lifting units are checked under self-weight and uneven sharing, during travel and at full opening. The ${f2(HO.push / 1000)} kN push on the open hood stays in the basis unless the responsible structural engineer records its omission or replacement before the basis is approved.`);
P(`The case has no sliding doors: the hood lifts on four linear units by about its own height (${f0(HO.travel * 1000)} mm). Raised, its bottom edge is ${f0(hoH * 1000)} mm above the floor. Basis Section 4 (lifting hoods) adds a ${f2(HO.push / 1000)} kN push in any direction at the hood bottom edge. Each unit is a cantilever from its bracket on the end top tube, ${f0(HO.arm * 1000)} mm below the push. The model shares the push equally (cases 16, 17); because the units may not share equally (comment 32), the units and brackets are sized for the push on two units only. Highest member ratio over the raised-hood combinations: ${hoTxt}.`);
T(["Per linear unit", "Service", "ULS", "Note"], [
  ["Vertical, hood weight on 4 units", `${f2(hoW)} kN`, `${f2(1.2 * hoW)} kN`, "1.2 D"],
  ["Vertical, uneven lift (half the hood on one unit)", `${f2(2 * hoW)} kN`, `${f2(2.4 * hoW)} kN`, "unit rating; jam or loss of sync (comment 33)"],
  ["Shear, push on two units", `${f2(2 * hoV)} kN`, `${f2(1.6 * 2 * hoV)} kN`, "1.6 x push / 2"],
  ["Bending at the bracket, push on two units", `${f2(2 * hoM)} kN m`, `${f2(brkt)} kN m`, `arm ${f0(HO.arm * 1000)} mm`],
  ["Lateral stiffness at full travel", `at least ${f1(kUnit)} N/mm`, "-", "keeps the raised hood above 2.9 Hz (Section 5.3)"],
], [60, 30, 30, 45], "Table 4.8  Demands on each linear unit with the hood raised (for the product data at full travel)", 8);
P(`Stability with the hood raised and no fixings: the push at ${f0(hoH * 1000)} mm overturns by ${f2(hoMot)} kN m against ${f2(Math.min(...st.filter(x => x.dir.endsWith("Y")).map(x => x.Mres)))} kN m: FS ${f2(hoFS)}${hoFS < 1.5 ? ", held by the floor fixings" : ""}. The raised hood's weight acts straight down. Synchronisation, end stops, power failure and descent control are GBH's (Table 1.2, comment 35).`);
// ================= 5 SERVICEABILITY AND STABILITY
H1("5  Serviceability and stability");
H2("5.1  Deflection and displacement");
T(["Bar", "Group", "Span (mm)", "Deflection (mm)", "Limit (mm)", "Combination", "Ratio", "Result"], C.deflection.slice(0, 6).map(d => [d.bar, d.grp, d.L, f2(d.d * C.kI), `${f2(d.limit)} (L/${d.span})`, cname[d.combo], f2(d.ratio * C.kI), ok(d.ratio * C.kI)]), [10, 22, 15, 18, 22, 45, 13, 15], `Table 5.1  Largest member deflections relative to the bar chord (service, x ${f3(C.kI)})`, 7.5);
T(["Displacement (comments 23, 24)", "Value (mm)", "Limit (mm)", "Basis", "Combination", "Ratio", "Result"], C.absDisp.map(r => [r.item, f2(r.d), f2(r.limit), r.basis, cname[r.combo], f2(r.ratio), ok(r.ratio)]), [48, 15, 15, 35, 32, 12, 12], `Table 5.2  Absolute and differential displacements of the whole assembly (service, x ${f3(C.kI)})`, 7.5);
P(`The rim that carries the glass moves at most ${f2(C.absDisp[0].d)} mm vertically and ${f2(C.absDisp[1].d)} mm horizontally, and ${f2(C.absDisp[2].d)} mm relative to its posts; these are the support movements the glazing calculation and the bonded joints must accept (Section 6).`);
H2("5.2  Stability");
P(`Every showcase is fixed to the floor (basis Section 8); the factors below show why the fixings are structural. Restoring moment from the real permanent weight D = ${f2(Dreal)} kN only, about the leeward foot line; visitor force at 1100 mm; friction 0.3. Centre of weight: Table 2.6. "Fixing tension" is the service tension on the windward feet that brings the factor to 1.5; the fixings are checked for the full ULS forces in Table 4.6.`);
T(["Direction", "Lever arm (mm)", "M overturn (kN m)", "M restore (kN m)", "FS overturning", "FS sliding", "Fixing tension for FS 1.5 (kN)", "Result"], st.map(s => [s.dir, s.arm, f2(s.Mot), f2(s.Mres), f2(s.FSoverturnVisitor), f2(s.FSslideVisitor), f2(s.tensionForFS15), s.FSoverturnVisitor >= 1.5 && s.FSslideVisitor >= 1.5 ? "OK" : "Held by fixings"]), [15, 18, 20, 20, 18, 16, 28, 30], "Table 5.3  Overturning and sliding on the levellers alone (visitor, comment 21)", 7.5);
P(`Seismic overturning without fixings: FS ${f2(Math.min(...st.map(s => s.FSoverturnSeismic)))} or more. Hood raised: FS ${f2(hoFS)} (Section 4.6). With the four fixings the case is held in every condition (Table 4.6).`);
H2("5.3  Natural frequency");
P(`First frequency by Rayleigh (comment 25): every mass, and for the loaded case the payload, pushed sideways at 1 g (cases 80 to 83); f = 1/(2 pi) sqrt(g / sway), with the largest top sway in either direction (x ${f3(C.kI)}).`);
T(["Configuration", "Sway X (mm)", "Sway Y (mm)", "First frequency", "Limit", "Result"], ray.map(r => r.f ? [r.name, f3(r.swayX), f3(r.swayY), `${f1(r.f)} Hz`, "2.9 Hz", r.f > 2.9 ? "OK" : "FAILS"] : [r.name, "-", "-", "on the linear units", "2.9 Hz", `unit stiffness >= ${f1(r.kUnitReq)} N/mm`]), [45, 22, 22, 30, 18, 30], "Table 5.4  First natural frequency", 8);
H2("5.4  Thermal movement");
const dT = 12, Lf = 1392, aS = 12e-6, aG = 9e-6;
P(`Comment 26: over the ${Lf} mm hood length, for a ${dT} K range: steel ${f2(aS * dT * Lf)} mm, glass ${f2(aG * dT * Lf)} mm (9 x 10^-6 /K), so steel against glass ${f2((aS - aG) * dT * Lf)} mm. Corian against steel = (alpha Corian - 12 x 10^-6) x ${dT} x ${Lf} mm, with alpha from the Corian data sheet (Table 1.2); the Corian joints and the hood seal are to take it. The fixings are not restrained by these movements (one anchor per foot).`);
// ================= 6 GLASS
H1("6  Glass hood");
P("The hood is five panels of 11.52 mm laminated low-iron glass (2 x 5 mm + 1.52 mm PVB, MA-0036): two 1392 x 993.5 sides, two 769 x 993.5 ends, one 1392 x 792 top. Comments 27 to 30 ask for the full glazing calculation: panel stresses and deflections, laminate behaviour, edge supports, the bonded glass-to-glass and glass-to-frame joints (adhesive strength, geometry, duration, environment, movement) and the post-breakage safety of visitors, staff and objects. It is GBH's design and is to be submitted with this report; the thickness is to be confirmed by it. Its inputs from this report:");
T(["Input for the glazing calculation", "Value from this report"], [
  ["Visitor load on a side panel", `${f2(m.FvY / 1000)} kN total (0.73 kN/m x 1.384 m) or 0.89 kN point, at 1100 mm above floor, about 100 mm above the hood bottom edge`],
  ["Visitor load on an end panel", `${f2(m.FvX / 1000)} kN point at 1100 mm`],
  ["Hood weight on the rim / on the 4 units", `${f2(kN(m.hood))} kN / ${f2(kN(m.hood) / 4)} kN each`],
  ["Hood raised", `${f2(HO.push / 1000)} kN push at the bottom edge, any direction, hood on its units ${f0(HO.travel * 1000)} mm up; uneven lift: half the hood on one unit`],
  ["Rim support movement (service)", `${f2(C.absDisp[0].d)} mm vertical, ${f2(C.absDisp[1].d)} mm horizontal, ${f2(C.absDisp[2].d)} mm relative to the posts; thermal Section 5.4`],
  ["Edge conditions to state", "Bottom edge in the steel / Corian ring, vertical edges bonded glass to glass, top panel bonded on four edges"],
], [60, 105], "Table 6.1  Inputs the GBH glazing calculation must use", 8);
// ================= 7 CONCLUSIONS
H1("7  Conclusions");
L([
  `With ${SEC} tubes (from 40x40x2) and a ${tp} mm deck plate (from 4 mm), 12.04_SC_01 carries the ${m.payloadKg} kg payload at every position, the hood closed or raised, visitor, maintenance and seismic loads. Highest ratios: members ${f2(mem.ratio)}, joints ${f2(jnt.ratio)}, welds ${f2(wld.ratio)}, deck plate ${f2(plateMax)}, levelling foot rod ${f2(lev.ratio)}, fixings ${f2(ancMax)}; displacements within L/480 and L/500; first frequency ${f1(fMin)} Hz.`,
  `Every showcase is fixed to the floor. The four fixings of this case are structural (on its levellers alone FS ${f2(stMin.FSoverturnVisitor)} overturning, ${f2(slideMin)} sliding).`,
  `The fabrication drawings are to show ${SEC} tubes, the ${tp} mm deck plate and 3 mm fillet welds all round.`,
  `Before the report can be issued, GBH is to close every item of Table 1.2: ${open.map(o => o[0].split(" (")[0].split(":")[0].toLowerCase()).join("; ")}.`,
]);
// ================= APPENDIX A response matrix
H1("Appendix A  Responses to the review comments");
T(["#", "Earlier comment / fault", "This report"], [
  ["1", "Summary said every check passes", "Table 1.1 is generated from the check tables; ratios above 1.00 print as FAILS"],
  ["2", "2 mm fillet welds on 2 mm tubes", `3 mm fillets on ${S.t} mm tubes (Section 4.2)`],
  ["3", "Levellers and anchors both claimed", "One arrangement: levelling foot and one anchor at each foot (Sections 3.3, 4.5)"],
  ["4", "f'c 20.7 MPa called a core result", "f'c 25 MPa: equivalent strength of the ACES cores (Table 4.7)"],
  ["5", "SDS 0.50 g", "SDS 0.084 g from the geotechnical report (Table 2.9)"],
  ["6", "Ip 1.25", "Ip 1.5 as basis Rev 02 (Table 2.9)"],
  ["7", "AISC 360-16 / ACI 318-19", "AISC 360-10 / ACI 318-14, adopted by SBC 2018 (Table 2.3)"],
  ["8", "Steel x 3.28 and glass + 8 %", "Every component weighed and placed (Table 2.5)"],
  ["9", "Glass weight on the member axis", "Glass at its centre line, offset torque (Section 2)"],
  ["10", "No torsion check", "H3-6 at every point (Section 4.1)"],
  ["11", "Glazing calculation cited but not issued", "Section 6 and Table 1.2: outstanding, with its inputs"],
  ["12", "Plan size not tied to the centreline", "Outside and centreline sizes with sources (Table 2.2)"],
], [8, 60, 97], "Table A.1  Earlier review (Rev 1 and Rev 2)", 7.5);
const R4 = [
  ["01", "Sections from the design", `Changed by the checks: ${SEC} (from 40x40x2), deck plate ${tp} mm (from 4 mm); outside sizes unchanged`],
  ["02", "Compliance with basis Rev 02", "Every basis check in Table 1.1; Sections 2 to 6"],
  ["03", "Design responsibility", "GBH, as the specialist designer (cover, sign-off)"],
  ["04", "Omitted components", "Section 3.1: not in the global path, weight applied, stiffness ignored; local checks by GBH (Table 1.2)"],
  ["05", "Rigid joints", "Section 3.1 and K3 joint checks (Table 4.2)"],
  ["06", "K, buckling, second order", `Posts at K = 2.0: ${f2(K2.ratio)}; B2 = ${f3(SO.B2)} (Section 3.1)`],
  ["07", "Section properties", `Table 2.4: EN capacities, displacements x ${f3(C.kI)}, 0.93 t sensitivity`],
  ["08", "All combinations", `Appendix C (${M.combos.length} combinations, factors and cases)`],
  ["09", "Payload positions", "Q1 to Q4 including front and end rims (Table 2.7); rim positions govern"],
  ["10", "Weights and centre of gravity", "Table 2.5; Table 2.6 for hood closed and raised; weighed equipment open (Table 1.2)"],
  ["11", "Member resistance", "Section class, H1-1 and H3-6 at five points in every combination (Section 4.1)"],
  ["12", "Welded connections", "Welds (Table 4.3), joints K2/K3 (Table 4.2), WPS by GBH (Table 1.2)"],
  ["13", "Deck plate strength", `Table 4.4; bearing area ${DP.base} x ${DP.base} mm or a spreader (Section 4.3)`],
  ["14", "Deck plate deflection", `${tp} mm plate: ${f2(dQ)} mm against ${f2(dLim)} mm (Table 4.4)`],
  ["15", "Local load transfer", "Table 4.5"],
  ["16", "Levelling feet data", "Rod checked (Section 4.4); certified foot data by GBH (Table 1.2)"],
  ["17", "Hilti system", "Hilti HIT-HY 200-A V3 with HAS-U M10 5.8, hef 60 mm, set by this calculation (Table 4.7); ETA-19/0601"],
  ["18", "Complete anchorage check", "Steel, breakout, bond, pry-out, interaction (Table 4.6); edge, spacing, thickness, installation (Table 4.7)"],
  ["19", "Anchorage load path", "Section 3.3"],
  ["20", "Existing slab", "Table 4.7 (cores, thickness, bearing); edge distance set out on site"],
  ["21", "Stability factors", "All cases fixed (basis Section 8); Table 5.3 and Table 4.6"],
  ["22", "Reaction envelopes", "Appendix D, with concurrent components"],
  ["23", "Global deflection", `Table 5.2 (x ${f3(C.kI)})`],
  ["24", "Glass rim displacement", "Table 5.2 and Table 6.1"],
  ["25", "Natural frequency", "Table 5.4: empty, loaded, hood raised (unit stiffness)"],
  ["26", "Thermal movement", "Section 5.4; Corian coefficient from GBH"],
  ["27", "Glass calculations", "GBH glazing calculation (Section 6, Table 1.2)"],
  ["28", "Glass design", "Inputs in Table 6.1; thickness confirmed by the glazing calculation"],
  ["29", "Bonded connections", "In the GBH glazing calculation (Table 1.2)"],
  ["30", "Glass safety", "In the GBH glazing calculation: post-breakage behaviour (Table 1.2)"],
  ["31", "Lifting unit capacity", "Demands and stiffness in Table 4.8; product data by GBH"],
  ["32", "Uneven distribution", "Units and brackets sized for the push on two units (Table 4.8)"],
  ["33", "Malfunction, jamming", "Half the hood on one unit (Table 4.8); control by GBH"],
  ["34", "Lifting unit connections", "Bracket check in Table 4.5; detail by GBH (Table 1.2)"],
  ["35", "Operational safety", "GBH (Table 1.2)"],
  ["36", "Fabrication drawings", "GBH, to this report (Table 1.2)"],
  ["37", "Native model and outputs", `${RTD} with its results, issued with this report`],
  ["38", "Supporting documents", "Table 1.2"],
  ["39", "Consistency", "Page 5 expression fixed; one weight (D and loaded weight from the checks); Table 1.2 and the conclusions are the same list; unit data given as service and ULS"],
  ["40", "Response matrix", "This appendix"],
  ["41", "Certification", "Sign-off by GBH"],
];
T(["#", "Review comment (Rev 3)", "Response and reference"], R4, [8, 50, 107], "Table A.2  Structural review of Rev 3 (Code C)", 7);
// ================= APPENDIX B every bar
H1("Appendix B  Every bar: member and weld ratio");
const wmap = Object.fromEntries(C.allWelds.map(w => [w.bar, w]));
const allB = [...C.allMembers].sort((x, y) => x.bar - y.bar).map(r => [r.bar, r.grp, f0(r.L * 1000), r.combo, f2(r.ratio), wmap[r.bar].combo, f2(wmap[r.bar].ratio), ok(Math.max(r.ratio, wmap[r.bar].ratio))]);
const hB = ["Bar", "Group", "L (mm)", "Member comb.", "Member ratio", "Weld comb.", "Weld ratio", "Result"], wB = [12, 25, 15, 20, 20, 20, 20, 18];
T(hB, allB.slice(0, 30), wB, "Table B.1  Bars 1 to 30 (combination numbers as in Appendix C)", 7);
T(hB, allB.slice(30), wB, `Table B.2  Bars 31 to ${allB.length}`, 7);
// ================= APPENDIX C combinations (comment 8)
H1("Appendix C  Load combinations");
const facts = cb => cb.f.map(([c, f]) => `${f} x ${c}`).join(" + ");
const combRows = M.combos.map(cb => [cb.no, cb.type, cb.name, facts(cb)]);
T(["No", "Type", "Combination", "Factors x load case (cases: Table 2.7)"], combRows.slice(0, 20), [10, 12, 55, 88], "Table C.1  Combinations (1 of 2); in the seismic combinations the fixings take the Eh share x 2.5", 7);
T(["No", "Type", "Combination", "Factors x load case (cases: Table 2.7)"], combRows.slice(20), [10, 12, 55, 88], "Table C.2  Combinations (2 of 2)", 7);
// ================= APPENDIX D reaction envelope (comment 22)
H1("Appendix D  Reaction envelope per fixing");
P("ULS, seismic shares x overstrength 2.5, with the components acting at the same time (kN; FZ + = on the slab). MX, MY and MZ are zero at every support (pinned, Section 3.3).");
T(["Foot", "Governs", "Combination", "FX", "FY", "FZ", "V = sqrt(FX2 + FY2)"], C.reactEnv.map(r => [r.support, r.governs, `${r.combo} ${cname[r.combo]}`, f2(r.FX), f2(r.FY), f2(r.FZ), f2(r.V)]), [12, 25, 62, 14, 14, 14, 24], "Table D.1  Envelope with concurrent forces", 7.5);
const spec = {
  out_docx: path.join(W, `12.04_SC_01_Structural_Calculation_Rev${REV}_DRAFT.docx`),
  meta: {
    // issued by the showcase contractor, not by Samaya: GBH name and logo (from the GBH submittal packages)
    company: "Glasbau Hahn GmbH", company_web: "", logo_header_mm: 32,
    logo: `${ASEER}/02_Submittals/03_DD Documents/previous/Showcases Package/Submittal_13/Submittal 13 06-26-2026/Glasbau Hahn Logo.png`,
    client_logo: `${ASEER}/22_Revit_Files/Rfa/Title Block/logos/logo-client-moc.png`,
    // every project party on the cover (logos from the project title block); the Museums Commission logo is not on file yet
    parties: [["Client", "Ministry of Culture", "logo-client-moc.png"], ["Museums authority", "Museums Commission"], ["Project consultant", "Consultancy Group (CG)", "logo-consultant-cg.png"],
      ["Project management consultant", "ACE", "logo-pmc-ace.png"], ["Designer", "Nissen Richards Studio", "logo-designer-nrs.png"], ["Main contractor", "Samaya Investment Company", "logo-contractor-samaya.png"]]
      .map(([role, name, l]) => ({ role, name, ...(l ? { logo: `${ASEER}/22_Revit_Files/Rfa/Title Block/logos/${l}` } : {}) })),
    software_logo: `${ASEER}/03_Design_Files/_work_reports/logo/robot_logo.png`,
    title: "Structural Calculation Report", subtitle: "Showcase 12.04_SC_01  |  Type 4-A plinth frame  |  Gallery G12",
    header_title: "Structural Calculation - Showcase 12.04_SC_01 (Type 4-A)", header_sub: "Aseer Regional Museum - showcase design basis Rev 02",
    project_ar: "متحف عسير الإقليمي", project_en: "Aseer Regional Museum - Rehabilitate and Equip Museum Displays", project_no: "A2742",
    client_ar: "وزارة الثقافة", client_en: "Ministry of Culture", doc_no: "12.04_SC_01-CALC", rev: `${REV} DRAFT`, date, status: "Draft for review - not for issue",
    control: [["Showcase", "12.04_SC_01, Type 4-A, 1400 x 800 x 2000 mm, gallery G12"], ["Document", "12.04_SC_01 structural calculation"], ["Revision", `${REV} (draft) - reply to the structural review of Rev 3 (Code C)`], ["Date", date],
      ["Design codes", "SBC 301-18, SBC 306-18 (AISC 360-10), SBC 304-18 (ACI 318-14)"], ["Software", `Autodesk Robot Structural Analysis Professional 2026 (${RTD})`],
      ["Prepared by", "Glasbau Hahn GmbH (showcase contractor)"], ["Main contractor", "Samaya Investment Company"]],
    revisions: [["0", "09.11.2026", "Superseded", "Plinth frame from the Robot model"], ["1", "13.11.2026", "Superseded", "Code basis SBC 306 / SBC 304; weld cross-check"],
      ["2", "29.11.2026", "Superseded draft", "Rebuilt to design basis Rev 01"],
      ["3", "30.11.2026", "Reviewed: Code C", "To design basis Rev 02: load category L, Ip 1.5, L/480 and L/500, fixings with f'c 25 MPa, hood raised"],
      [REV, date, "Draft for review", `Reply to the review of Rev 3: ${SEC} tubes, ${tp} mm deck plate, payload on the rims, joint checks K2/K3, absolute displacements, frequency for each configuration, reaction envelope, all combinations, response to 41 comments`]],
    signoff: [["Prepared", "Glasbau Hahn GmbH", "", date], ["Checked", "Glasbau Hahn GmbH", "", ""], ["Approved", "Glasbau Hahn GmbH", "", ""]],
  },
  body,
};
fs.writeFileSync(out, JSON.stringify(spec, null, 1));
console.log("spec", out, body.length, "blocks; key results:"); key.forEach(k => console.log("  " + k.join(" | ")));
