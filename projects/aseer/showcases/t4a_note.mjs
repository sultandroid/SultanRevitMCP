// Calc note spec for 12.04_SC_01 (Type 4-A) to the showcase design basis Rev 02, generated from the model and the checks.
// Every number in the summary comes from t4a_checks.json, so the summary cannot disagree with the check tables.
// Usage: node t4a_note.mjs <workDir> <spec.json out>      then build_calc_note.mjs <spec.json>
import fs from "fs";
import path from "path";
const W = process.argv[2], out = process.argv[3];
const rd = f => JSON.parse(fs.readFileSync(path.join(W, f), "utf8").replace(/^\uFEFF/, ""));
const M = rd("t4a_model.json"), C = rd("t4a_checks.json"), m = M.meta, it = m.items, g = 9.80665;
const f2 = v => (+v).toFixed(2), f1 = v => (+v).toFixed(1), f0 = v => (+v).toFixed(0), kN = kg => kg * g / 1000;
const ok = r => (r <= 1.0 ? "OK" : "FAILS");
const cname = Object.fromEntries([...M.cases, ...M.combos].map(c => [c.no, c.name]));
const ASEER = "C:/Users/user/OneDrive - SAMAYA INVESTMENT/Samaya/Technical Office/Bim Unit/Aseer-Museum";
const date = "30.11.2026", BASIS = "Rev 02 (29.11.2026)", RTD = "12.04_SC_01_basisRev02.rtd";
// ---- derived checks not in the checks file
const t = 4, fy = 235, phiMp = 0.9 * fy * t * t / 4;                           // N mm / mm, deck top plate
const Lp = M.meta.Lx / 4 * 1000;                                              // plate span between deck members (mm)
const Pm = 1.6 * 1500, c = 100, beff = c + Lp / 2, Mm = Pm / beff * (Lp / 4 - c / 8);
const q = 1.6 * kN(m.payloadKg) * 1000 / (400 * 400), Mq = q * Lp * Lp / 8;
const plate = [["Maintenance 1.5 kN on 100 x 100", f0(Mm), f0(phiMp), f2(Mm / phiMp), ok(Mm / phiMp)],
  [`Payload ${m.payloadKg} kg on a 400 x 400 base`, f0(Mq), f0(phiMp), f2(Mq / phiMp), ok(Mq / phiMp)]];
const plateMax = Math.max(Mm, Mq) / phiMp;
// stability with the real permanent weight: Robot's box tube (A from its log) is heavier than EN 10219 (294 mm2)
const g1 = C.equilibrium.find(e => e.case === 1).reactFZ, Dexcess = g1 * (1 - C.meta.section.A / C.meta.selfA), Dreal = C.cg.D - Dexcess, kD = Dreal / C.cg.D;
const spacing = d => d.endsWith("X") ? (m.fx[1] - m.fx[0]) : (m.fy[1] - m.fy[0]);
const st = C.stability.map(s => ({ ...s, D: Dreal, Mres: s.Mres * kD, FSoverturnVisitor: s.FSoverturnVisitor * kD, FSslideVisitor: s.FSslideVisitor * kD, FSoverturnSeismic: s.FSoverturnSeismic * kD, tensionForFS15: Math.max(0, (1.5 * s.Mot - s.Mres * kD) / spacing(s.dir)) })), stY = st.filter(s => s.dir.endsWith("Y")), stMin = st.reduce((a, b) => (b.FSoverturnVisitor < a.FSoverturnVisitor ? b : a));
const slideMin = Math.min(...st.map(s => s.FSslideVisitor));
const anc = C.anchors, Tmax = Math.max(...anc.map(a => a.tension)), Vmax = Math.max(...anc.map(a => a.shear)), A = m.anchor, ancMax = Math.max(...anc.map(a => Math.max(a.rT, a.rV, a.rTV)));
const dTop = C.deflection[0], thermal = 12e-6 * 12 * 1384;
const Dkg = Dreal * 1000 / g, loaded = Dreal + kN(m.payloadKg);
const mem = C.maxMember, wld = C.maxWeld, lev = C.leveller;
const torsionMax = C.allMembers.reduce((a, b) => (Math.abs(b.T) > Math.abs(a.T) ? b : a));
// hood raised by about its own height and pushed at its bottom edge (combinations 60 to 68)
// the maximum over the raised-hood combinations themselves (checks: hoodRaised), never a filter of each bar's overall worst;
// if any bar lacks results for any of those combinations the check is shown as NOT VERIFIED, not as 0.00 OK
const HO = m.hoodOpen, HR = C.hoodRaised, hoOK = !!(HR && HR.complete && HR.max), hoMem = hoOK ? HR.max : null;
const hoTxt = hoOK ? `${f2(hoMem.ratio)} (bar ${hoMem.bar}, ${hoMem.grp}, ${cname[hoMem.combo]})` : "NOT VERIFIED (raised-hood results incomplete)";
const hoV = HO.push / 4 / 1000, hoM = hoV * HO.arm, hoW = kN(m.hood) / 4;
const hoH = (m.zt + HO.arm), hoMot = HO.push / 1000 * hoH;
const hoFS = Math.min(...st.filter(x => x.dir.endsWith("Y")).map(x => x.Mres / hoMot));
// ---- key results (summary is generated from these rows)
const key = [
  ["Members, combined forces and torsion", "SBC 306 (AISC 360-10) H1-1, H3-6", `bar ${mem.bar} (${mem.grp}), ${cname[mem.combo]}`, f2(mem.ratio), ok(mem.ratio)],
  ["Member-end fillet welds 3 mm all round", "J2.4, J2-4, J4-1, J4-3", `bar ${wld.bar} (${wld.grp}) end, ${cname[wld.combo]}`, f2(wld.ratio), ok(wld.ratio)],
  ["Deck top plate 4 mm", "F11 (plastic, one-way)", plateMax === Mq / phiMp ? "payload on 400 x 400 base" : "maintenance patch", f2(plateMax), ok(plateMax)],
  ["Levelling foot M10, compression", "J3.6 / J4 on the stress area", `${f2(lev.demand)} kN`, f2(lev.ratio), ok(lev.ratio)],
  ["Deflection, service", "basis 7: L/480 frame and deck, L/500 rim", `bar ${dTop.bar} (${dTop.grp})`, f2(dTop.ratio), ok(dTop.ratio)],
  ["Overturning on levellers alone", "basis 7: FS >= 1.5, D only", `visitor ${stMin.dir}`, `FS ${f2(stMin.FSoverturnVisitor)}`, stMin.FSoverturnVisitor >= 1.5 ? "OK" : "Below 1.5: held by fixings"],
  ["Sliding on levellers alone", "basis 7: FS >= 1.5, friction 0.3", "visitor Y", `FS ${f2(slideMin)}`, slideMin >= 1.5 ? "OK" : "Below 1.5: held by fixings"],
  ["Floor fixings: Hilti M10 injected", "SBC 304 17.4, 17.5, 17.6; f'c 25 MPa", `4 x M${A.d}, hef ${A.hef}: T ${f2(Tmax)} kN, V ${f2(Vmax)} kN`, f2(ancMax), ok(ancMax)],
  [`Hood raised ${f0(HO.travel * 1000)} mm, pushed ${f2(HO.push / 1000)} kN`,"basis 4: lifting hoods; H1-1, H3-6", hoOK ? `bar ${hoMem.bar} (${hoMem.grp}), ${cname[hoMem.combo]}` : `combinations ${HR ? HR.combos.join(', ') : '-'}`, hoOK ? f2(hoMem.ratio) : "-", hoOK ? ok(hoMem.ratio) : "NOT VERIFIED"],
  ["First natural frequency", "basis 7: above 2.9 Hz", `${f1(C.frequency.f)} Hz`, "-", C.frequency.f > 2.9 ? "OK" : "FAILS"],
];
const body = [];
const P = p => body.push({ p }), H1 = h => body.push({ h1: h }), H2 = h => body.push({ h2: h }), T = (head, rows, widths, caption, size) => body.push({ table: { head, rows, widths, caption, size } });
const IMG = (f, cap, w = 160) => body.push({ img: { path: path.join(W, "fig", f), width_mm: w, caption: cap } });
const L = list => body.push({ list }), NOTE = (label, text) => body.push({ note: { label, text } });
// ================= 1 EXECUTIVE SUMMARY
H1("1  Executive summary");
P(`Showcase 12.04_SC_01 is a Type 4-A free-standing case in gallery G12: a lifting glass hood (11.52 mm laminated) on a welded steel plinth frame of SHS 40x40x2 tubes in S235, ${1384} x ${780} mm outside the tubes (${f0(m.Lx * 1000)} x ${f0(m.Ly * 1000)} mm on the tube centrelines) and 931 mm high, standing on four M10 levelling feet with a floor fixing at each foot (A-1809). This report checks it to the showcase structural design basis ${BASIS}. It replaces the Rev 1 report of 13.11.2026 and the Rev 2 draft (to basis Rev 01); Appendix A lists every change.`);
P(`The frame was analysed in Autodesk Robot Structural Analysis Professional 2026 (${M.nodes.length} nodes, ${M.bars.length} bars, ${M.cases.length} load cases, ${M.combos.length} combinations). Members, welds and supports are checked to SBC 306-18 (AISC 360-10, LRFD). Each result in Table 1.1 is taken from the check tables of Sections 4 and 5; a ratio above 1.00 would be shown as FAILS.`);
T(["Check", "Clause", "Governing location", "Ratio", "Result"], key, [44, 34, 52, 15, 20], "Table 1.1  Governing results (ratio = demand / design strength)", 8);
L([
  `The frame, its welds, the deck plate and the levelling feet carry the ${m.payloadKg} kg payload of load category L (basis Section 3: all of Type 4 is L) at the deck centre and at the most flexible deck point, with the hood closed or raised. The highest ratio is ${f2(Math.max(mem.ratio, wld.ratio, plateMax, lev.ratio))} (${plateMax >= Math.max(mem.ratio, wld.ratio) ? "deck top plate under the payload" : "members"}).`,
  `Every showcase is fixed to the floor (basis Section 8). Resting on its levellers alone this case would tip under the visitor push across its 780 mm depth (FS ${f2(stMin.FSoverturnVisitor)} < 1.5) and slide (FS ${f2(slideMin)} < 1.5). Its four floor fixings (A-1809) are therefore structural, not optional. Each must take ${f2(Tmax)} kN uplift and ${f2(Vmax)} kN shear (ULS). GBH fixes each case with four Hilti M${A.d} injected anchors (email of 11.11.2026); at ${A.hef} mm embedment in cracked concrete of f'c ${A.fc} MPa, from the slab core tests (basis Section 8), they work at ${f2(ancMax)} of their steel and concrete capacity. The Hilti approval is to confirm the bond value (Table 1.2).`,
  `The welds are 3 mm fillets all round every tube end, the AISC 360-10 Table J2.4 minimum. On the 2 mm tube wall the wall at the weld toe governs, at ${f2(wld.ratio)}. The fabrication drawings must show 3 mm, not 2 mm.`,
  `Seismic actions are small at this site (SDS = 0.084 g, SDC A; Fp = 0.038 Wp with Ip = 1.5 as the basis requires). The visitor push governs the frame, the fixings and the stability.`,
  `The glass hood panels are designed in the GBH glazing calculation (Section 6). That calculation has not been issued; this report cannot be issued for approval without its reference.`,
]);
H2("1.1  Inputs to close before issue");
T(["Item", "Status in this report", "Owner"], [
  ["GBH glazing calculation for the hood (CG comment 10)", "Not issued. Section 6 gives the loads and edge conditions it must use.", "GBH"],
  ["Equipment weights (motor and pump, linear units, electrics, silica box)", `Catalogue values, ${f0(it.motorPump + it.electrical + it.actuators + it.silicaLockLights)} kg in total (Table 2.4). Replace with weighed values.`, "GBH"],
  ["Hilti anchor system", `GBH: 4 x M${A.d} Hilti injected anchors per case (email 11.11.2026). Name the system and rod grade and give its approval (ETA / ICC-ES) cracked bond strength: at least ${f2(Math.max(...anc.map(a => a.tauReq)))} MPa needed at hef ${A.hef} mm (Section 4.5).`, "GBH"],
  ["Slab concrete at the case", "Closed: f'c 25 MPa from the ACES core tests (equivalent strength 25.7 MPa, basis Section 8).", "-"],
  ["Weld size on the fabrication drawings", "3 mm fillet all round (this report).", "GBH"],
  ["Linear units, hood raised", `Product data to show, at full travel: ${f2(2 * hoW)} kN vertical (half the hood on one unit, uneven lift), ${f2(1.6 * hoV)} kN shear and ${f2(1.6 * hoM)} kN m bending per unit (Table 4.7).`, "GBH"],
], [62, 78, 25], "Table 1.2  Open inputs (the report is a draft until these are closed)", 8);
// ================= 2 DESIGN BASIS
body.push({ h1: "2  Design basis", noBreak: true });
P(`The basis is the Aseer showcase structural design basis ${BASIS}. This section states how it is applied to this case.`);
T(["Document", "Revision / date", "Used for"], [
  ["GBH workshop drawing SD-2846 / SD-2847, Type 4 12.04_SC_01 + 12.04_SC_03 (A-1809 sheets 1 and 2)", "00, 31.10.2026", "Case size, hood, linear units, levellers, floor fixings, finishes"],
  ["GBH structural assembly and FEA, 12.04_SC_03 (same Type 4 frame)", "0, 19.10.2026", "Frame size 1384 x 780 x 931, frame mass 170.3 kg, supports, top plate"],
  ["NRS layout MOC-ASE-AR-ARC-BF-SD-2801-01", "issued sheet", "Position: case centre 3,095 mm from grid 3 and 1,555 mm from grid د"],
  ["Showcase structural design basis", "Rev 02, 29.11.2026", "Codes, load category, loads, seismic values, limits, supports, concrete"],
  ["Geotechnical report SE/MK/GEO/RPT-002, Table 4", "ZD-0123 Rev.01", "Site class C, Ss, S1"],
], [80, 30, 55], "Table 2.1  Drawings and documents", 8);
T(["Dimension", "Value (mm)", "Sets"], [
  ["Case overall (W x D x H)", "1400 x 800 x 2000", "Footprint, visitor face lengths"],
  ["Steel frame outside the tubes", "1384 x 780 x 931", "GBH structural assembly"],
  ["Frame on tube centrelines (analysis)", `${f0(m.Lx * 1000)} x ${f0(m.Ly * 1000)}`, "All member spans"],
  ["Deck members (quarter points / mid depth)", `${f0(m.Lx * 250)} x ${f0(m.Ly * 500)} bays`, "Deck and plate spans"],
  ["Foot centres", `X ${f0(m.fx[0] * 1000)} / ${f0(m.fx[1] * 1000)}, Y ${f0(m.fy[0] * 1000)} / ${f0(m.fy[1] * 1000)} (centreline axes)`, "Stability lever arms"],
  ["Levels above floor: bottom / mid rail / top tube centrelines", `${f0(m.zb * 1000)} / ${f0(m.zm * 1000)} / ${f0(m.zt * 1000)}`, "Post lengths"],
  ["Glass hood", "1392 x 792 x 1005, 11.52 mm", "Hood weight, glass offset"],
], [62, 55, 48], "Table 2.2  Sizes used (basis Section 2 item 1)", 8);
T(["Reference", "Use"], [
  ["SBC 301-18", "Combinations Section 2.3; seismic Chapters 11, 13"],
  ["SBC 306-18 (ANSI/AISC 360-10)", "Members D2, E3, F7, G5, H1-1, H3; welds J2.4, J2-4; base metal J4"],
  ["SBC 304-18 (ACI 318-14) Chapter 17", "Floor fixings: concrete breakout, pry-out and interaction, f'c 25 MPa"],
  ["EN 10219-2", "SHS 40x40x2 properties"],
  ["NRS A2742-N17, 10 12 00", "Display case performance"],
], [60, 105], "Table 2.3  Codes (editions adopted by SBC 2018)", 8);
P("Materials: tubes S235 (fy 235 MPa, fu 360 MPa, E 200 GPa); filler E70 (FEXX 482 MPa); levelling feet M10 class 4.6; steel 7,850 kg/m3; glass 2,500 kg/m3; PVB 1,070 kg/m3; Corian 1,750 kg/m3. SHS 40x40x2: A 294 mm2, I 69,400 mm4, J 113,000 mm4, Z 4,130 mm3, r 15.4 mm, 2.31 kg/m. Robot's box section has A = 320 mm2 (square corners), so its self weight runs 9 % high (${f2(Dexcess)} kN). That is on the safe side for strength; the stability check (Section 5) removes it and uses the real permanent weight.");
T(["Item", "Mass (kg)", "Load (kN)", "Applied in the model", "Source"], [
  ["Modelled SHS 40x40x2 tubes", f1(it.tubesModelled), f2(kN(it.tubesModelled)), "Self weight of every bar (G1)", `${f1(m.tubeLen)} m x 2.31 kg/m`],
  ["Top plate 4 mm, 1224 x 624", f1(it.topPlate), f2(kN(it.topPlate)), "Deck members (G1b)", "GBH support plan"],
  ["Rest of the GBH frame: flats, angles, 35x35 and 50x30 tubes, plates", f1(it.unmodelledSteel), f2(kN(it.unmodelledSteel)), "All bars by length (G1b)", "GBH frame 170.3 kg less the two rows above"],
  ["Corian deck 12 mm, 1400 x 800", f1(it.corianDeck), f2(kN(it.corianDeck)), "Deck members (G2)", "A-1809"],
  ["Corian sides 6 mm, back and ends", f1(it.corianSides), f2(kN(it.corianSides)), "Top and bottom perimeter (G2)", "A-1809 detail"],
  ["Front revision door: 1.5 mm steel + 6 mm Corian", f1(it.revisionDoor), f2(kN(it.revisionDoor)), "Top and bottom perimeter (G2)", "A-1809"],
  ["Hood glass, 5.40 m2 at 26.6 kg/m2 (2 x 5 mm + 1.52 PVB)", f1(it.hoodGlass), f2(kN(it.hoodGlass)), "Hood rim with offset torque (G3)", "A-1809 sheet 2"],
  ["Hood steel ring, Corian uplift ring, fittings", f1(it.hoodRing), f2(kN(it.hoodRing)), "Hood rim (G3)", "GBH FEA force 2 (1,700 N) less glass"],
  ["Motor and pump unit; electrics and transformer", f1(it.motorPump + it.electrical), f2(kN(it.motorPump + it.electrical)), "Bottom perimeter (G4)", "Catalogue value, to be weighed"],
  ["4 Tandem linear units", f1(it.actuators), f2(kN(it.actuators)), "End top members (G4)", "Catalogue value, to be weighed"],
  ["Silica box and tray, Abloy lock, 2 spots", f1(it.silicaLockLights), f2(kN(it.silicaLockLights)), "Deck members (G4)", "Catalogue value, to be weighed"],
  ["Total permanent D", f1(Dkg), f2(Dreal), "Robot reactions, cases 1 to 5, less the box-section excess", "Table 3.1"],
  [`Design payload Q`, f0(m.payloadKg), f2(kN(m.payloadKg)), "Q1 deck centre; Q2 quarter cross member", "Basis Section 3, load category L"],
], [55, 15, 15, 42, 38], "Table 2.4  Every component, its weight and where it is applied (no percentage allowances)", 7.5);
NOTE("PAYLOAD", `Basis Section 3 puts all of Type 4 in load category L, 500 kg, because case 12.04_SC_03 of the same type holds OB237 (413.5 kg). The exhibit in this case, OB238, is 180 kg. The payload is applied as a point load at the deck centre (Q1) and at mid-span of the quarter cross member (Q2), the most flexible deck point, and is never counted as holding the case down. A payload base smaller than 400 x 400 mm needs a spreader plate (Section 4.3).`);
NOTE("GLASS OFFSET", `The hood glass stands outside the top tubes: its centre line is ${f1(m.eX * 1000)} mm outside the long-side tube centreline and ${f1(m.eY * 1000)} mm outside the end tubes. With the hood closed, its ${f2(kN(m.hood))} kN acts on the rim as ${f2(m.wHood / 1000)} kN/m plus a torque of ${f1(m.wHood * m.eX)} to ${f1(m.wHood * m.eY)} N m/m about each rim tube (case G3). Raised, the hood hangs on the four linear units (case G3 open, ${f2(kN(m.hood) / 4)} kN each). These offsets are from the GBH Type 4 detail on its 40 x 40 tubes; the 80 to 85 mm in basis Section 4 is for the 50 x 50 frames of other types.`);
T(["No", "Case", "Nature", "Value and position"], [
  ["1", "G1 modelled tubes", "Permanent", "Robot self weight"],
  ["2", "G1b rest of the frame", "Permanent", "Table 2.4"],
  ["3", "G2 Corian and revision door", "Permanent", "Table 2.4"],
  ["4", "G3 hood closed", "Permanent", "Rim load + torque"],
  ["5", "G4 equipment", "Permanent", "Table 2.4"],
  ["6, 7", "Q1, Q2 payload", "Live", `${f2(kN(m.payloadKg))} kN, two positions`],
  ["8 to 11", "L visitor +X, -X, +Y, -Y", "Live", `${f2(m.FvX / 1000)} kN (X), ${f2(m.FvY / 1000)} kN (Y) = 0.73 kN/m x 1.384 m, at 1100 mm: force + couple on the rim (Figure 3.4)`],
  ["12", "M maintenance", "Live", "1.5 kN at the deck centre, payload removed"],
  ["13, 14", "Eh X, Y", "Seismic", "Fp = 0.038 Wp at every mass, payload included"],
  ["15", "G3 open", "Operating", "Hood on the 4 linear units; replaces case 4"],
  ["16, 17", "Ho push X, Y", "Live", `Hood raised ${f0(HO.travel * 1000)} mm (its own height): ${f2(HO.push / 1000)} kN at its bottom edge, any direction; per linear unit ${f2(hoV)} kN + ${f2(hoM)} kN m at the bracket`],
], [14, 45, 20, 86], "Table 2.5  Load cases", 8);
T(["Group", "Combinations (SBC 301-18 Section 2.3)"], [
  ["Service", "D;  D + Q1;  D + Q2;  D + M;  D + Q2 + L+Y"],
  ["Strength", "1.4D;  1.2D + 1.6Q1;  1.2D + 1.6Q2;  1.2D + 1.6Q2 + 1.6L (each direction);  1.2D + 1.6M;  1.2D (hood raised) + 1.6Q2"],
  ["Uplift at the fixings", "0.9D + 1.6L (each direction): visitor push on the empty case"],
  ["Seismic", "(1.2 + 0.017)D + Q2 +/- Eh;  (0.9 - 0.017)D +/- Eh (Ev = 0.2 SDS D = 0.017 D); fixings take Eh x overstrength 2.5"],
  ["Hood raised", "1.2D (raised) + 1.6Q2 +/- 1.6Ho (X, Y);  0.9D (raised) +/- 1.6Ho (uplift);  service D (raised) + Ho"],
], [30, 135], `Table 2.6  Load combinations (${M.combos.length} in Robot)`, 8);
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
], [55, 50, 60], "Table 2.7  Seismic values (basis Section 6)", 8);
// ================= 3 ANALYSIS
H1("3  Analysis model and results");
P(`Robot model ${RTD}: a 3D frame on the tube centrelines, rigid welded joints, every bar SHS 40x40x2 S235. The bottom frame carries two cross members on the foot lines; the four feet are pinned supports (translations fixed, rotations free) that act both ways, because each foot has a floor fixing. The 35x35 and 50x30 tubes, flats and angles of the GBH frame are not modelled; their weight is applied (Table 2.4) and their stiffness ignored, which is on the safe side for the modelled members.`);
IMG("01_model.png", "Figure 3.1  Robot model: member groups and supports");
IMG("02_bar_numbers.png", "Figure 3.2  Bar numbers by level");
IMG("03_deck_loads.png", "Figure 3.3  Deck plan: payload positions, maintenance load and hood linear units");
IMG("04_visitor.png", "Figure 3.4  Visitor push and its path to the frame", 120);
T(["Case", "Applied FZ (kN)", "Reactions FZ (kN)", "Applied FX / FY (kN)", "Reactions FX / FY (kN)"], C.equilibrium.map(e => [`${e.case} ${e.name.split(":")[0].slice(0, 30)}`, f2(e.appliedFZ), f2(e.reactFZ), `${f2(e.appliedFX)} / ${f2(e.appliedFY)}`, `${f2(e.reactFX)} / ${f2(e.reactFY)}`]), [55, 25, 25, 30, 30], "Table 3.1  Equilibrium: applied loads against the sum of Robot's reactions (reactions act opposite to the load)", 7.5);
IMG("06_deformed.png", "Figure 3.5  Deformed shape under D + Q2 (service)");
T(["Foot", "Position X / Y (mm)", "FZ service max", "FZ ULS max (comb.)", "FZ ULS min (comb.)", "FX / FY ULS (comb.)", "MX / MY / MZ"], C.feet.map(f => [f.foot, `${f0(f.x)} / ${f0(f.y)}`, f2(f.fzServ), `${f2(f.fzMax)} (${f.fzMaxCombo})`, `${f2(f.fzMin)} (${f.fzMinCombo})`, `${f2(f.fx)} / ${f2(f.fy)} (${f.hCombo})`, "0 / 0 / 0"]), [12, 26, 18, 30, 30, 30, 19], "Table 3.2  Reactions per foot (kN, kN m; + = on the slab, negative = uplift on the fixing). Each foot is pinned: a levelling foot with one fixing cannot take a moment (basis Section 8)", 7.5);
IMG("07_reactions.png", "Figure 3.6  Reactions on plan");
P(`Loaded case weight ${f2(loaded)} kN (D ${f2(Dreal)} kN + payload ${f2(kN(m.payloadKg))} kN) on a 1400 x 800 footprint, centre 3,095 mm from grid 3 and 1,555 mm from grid د at Basement F.F.L. Service bearing on a 100 x 100 foot pad under the largest service load (${f2(Math.max(...C.feet.map(f => f.fzServ)))} kN): ${f0(Math.max(...C.feet.map(f => f.fzServ)) / 0.01)} kPa.`);
// ================= 4 CHECKS
H1("4  Member and connection checks");
H2("4.1  Members (SBC 306-18 / AISC 360-10)");
P(`Each bar is checked at five points in every strength combination for axial force with flexure (H1-1) and for combined torsion (H3-6, applied at every point). Compression uses the bar length between joints as the buckling length (K = 1). Capacities: phi Pn,t = ${f2(0.9 * C.meta.Pn_t / 1000)} kN; phi Mn = ${f2(0.9 * C.meta.Mn / 1e6)} kN m; phi Vn = ${f2(0.9 * C.meta.Vn / 1000)} kN; phi Tn = ${f2(0.9 * C.meta.Tn / 1e6)} kN m. The largest torque is ${f2(Math.abs(torsionMax.T))} kN m in bar ${torsionMax.bar} (${torsionMax.grp}); its torsion ratio is ${f2(torsionMax.tr)}.`);
T(["Bar", "Group", "L (mm)", "Combination", "P (kN)", "My / Mz (kN m)", "T (kN m)", "Ratio", "Result"], C.members.slice(0, 10).map(r => [r.bar, r.grp, f0(r.L * 1000), cname[r.combo], f2(r.P), `${f2(r.My)} / ${f2(r.Mz)}`, f2(r.T), f2(r.ratio), ok(r.ratio)]), [10, 20, 13, 48, 13, 22, 13, 13, 13], "Table 4.1  The ten highest member ratios (every bar in Appendix B; P + = compression)", 7.5);
IMG("05_utilisation.png", "Figure 4.1  Member ratio of every bar");
H2("4.2  Member-end welds");
P(`Every tube end is welded all round with a 3 mm fillet (AISC 360-10 Table J2.4 minimum for parts up to 6 mm). The weld group is the 40 x 40 box line (elastic method): normal stress from axial force and both moments, shear from both shears and torsion. Weld metal phi Rn = 0.75 x 0.6 x 482 x 0.707 x 3 = ${f0(C.meta.weldCap)} N/mm (J2-4). The 2 mm tube wall at the weld toe: tension yielding 0.9 x 235 x 2 = ${f0(C.meta.wallT)} N/mm (J4-1), shear yielding 1.0 x 0.6 x 235 x 2 = ${f0(C.meta.wallV)} N/mm (J4-3), combined as a circle.`);
T(["Bar", "Group", "End", "Combination", "fn (N/mm)", "fv (N/mm)", "Weld ratio", "Wall ratio", "Result"], C.welds.slice(0, 6).map(w => [w.bar, w.grp, w.end === 0 ? "start" : "end", cname[w.combo], f0(w.fn), f0(w.fv), f2(w.rWeld), f2(w.rWall), ok(w.ratio)]), [10, 20, 10, 50, 15, 15, 15, 15, 15], "Table 4.2  The six highest weld ratios", 7.5);
H2("4.3  Deck top plate");
P(`The 4 mm top plate spans ${f0(Lp)} mm one way between deck members, simply supported, the Corian ignored. phi Mp = 0.9 fy t2 / 4 = ${f0(phiMp)} N mm/mm. Maintenance: effective width c + L/2 = ${f0(beff)} mm. Payload: 1.6 x ${f2(kN(m.payloadKg))} kN over 400 x 400 as a uniform load across the full span.`);
T(["Load (factored 1.6)", "M (N mm/mm)", "phi Mp", "Ratio", "Result"], plate, [70, 25, 25, 20, 25], "Table 4.3  Deck top plate", 8);
H2("4.4  Levelling feet");
P(`M10 class 4.6 in compression on the tensile stress area (58 mm2), short threaded length, no buckling: phi Rn = 0.9 x 240 x 58 = ${f2(lev.cap)} kN against ${f2(lev.demand)} kN, ratio ${f2(lev.ratio)}. The product data for the heavy-duty foot (MA-0024) is to show at least this load.`);
H2("4.5  Floor fixings");
P(`One fixing at each foot. Seismic shares are multiplied by the overstrength factor 2.5 (basis Section 5). The concrete side is checked to SBC 304-18 Chapter 17 (ACI 318-14) with f'c = ${A.fc} MPa (basis Section 8), cracked concrete, for the GBH fixing: 4 x M${A.d} Hilti injected (chemical) anchors per case, one per foot (GBH email of 11.11.2026), rod taken as grade 5.8, hef = ${A.hef} mm, away from slab edges. Steel: phi Nsa = 0.75 x ${A.As} x ${A.futa} = ${f2(0.75 * A.As * A.futa / 1000)} kN (17.4.1), phi Vsa = 0.65 x 0.6 x ${A.As} x ${A.futa} = ${f2(0.39 * A.As * A.futa / 1000)} kN (17.5.1). Breakout in tension: Nb = kc x sqrt(f'c) x hef^1.5 = ${A.kc} x ${Math.sqrt(A.fc)} x ${A.hef}^1.5 = ${f2(A.kc * Math.sqrt(A.fc) * A.hef ** 1.5 / 1000)} kN (17.4.2.2), phi ${A.phiN}. Pry-out: Vcp = ${A.kcp} x Ncb (17.5.3), phi ${A.phiV}. Together: (T / phi N + V / phi V) / 1.2 (17.6.3). In seismic category A the extra earthquake rules of 17.2.3 do not apply (basis [A11]); the overstrength is kept as a project rule.`);
T(["Foot", "T (kN)", "phi Nsa / phi Ncb", "V (kN)", "phi Vsa / phi Vcp", "Bond needed (MPa)", "T ratio", "V ratio", "T + V", "Result"], anc.map(a => [a.support, f2(a.tension), `${f2(a.phiNsa)} / ${f2(a.phiNcb)}`, f2(a.shear), `${f2(a.phiVsa)} / ${f2(a.phiVcp)}`, f2(a.tauReq), f2(a.rT), f2(a.rV), f2(a.rTV), ok(Math.max(a.rT, a.rV, a.rTV))]), [10, 13, 24, 13, 24, 18, 14, 14, 14, 15], "Table 4.6  Floor fixings, Hilti M10 injected: ULS demand against steel and concrete capacity (kN)", 7.5);
P(`Governing combinations: tension ${anc[0].tName}; shear ${anc[0].vName}. Bond: the cracked bond strength in the Hilti approval for the chosen system must be at least the value in the table (tau = T / (phi pi d hef), 17.4.5). Still to come from the approval: that bond value, and the minimum spacing, edge distance (at least ${1.5 * A.hef} mm from any slab edge, joint or opening) and concrete thickness (at least ${2 * A.hef} mm of structural concrete below the screed).`);
H2("4.6  Hood raised: frame and linear units");
P(`The hood has no sliding doors: it opens by lifting on the four linear units, by about its own height (${f0(HO.travel * 1000)} mm). Raised, its bottom edge is ${f0(hoH * 1000)} mm above the floor and the case is open for staff. Basis Section 4 (lifting hoods) adds a push of ${f2(HO.push / 1000)} kN in any direction at the hood bottom edge. Each unit is taken as a cantilever from its bracket on the end top tube, ${f0(HO.arm * 1000)} mm below the push: per unit ${f2(hoV)} kN shear and ${f2(hoM)} kN m bending (service), applied to the frame at the four brackets (cases 16, 17; combinations 60 to 68). The highest member ratio over the raised-hood combinations is ${hoTxt}; the floor fixings are not governed by this case (Table 4.6 takes every combination).`);
T(["Per linear unit", "Service", "ULS", "Note"], [
  ["Vertical, hood weight shared by 4", `${f2(hoW)} kN`, `${f2(1.2 * hoW)} kN`, "1.2D"],
  ["Vertical, uneven lift (half the hood on one unit)", `${f2(2 * hoW)} kN`, `${f2(2.4 * hoW)} kN`, "for the unit rating"],
  ["Shear from the push", `${f2(hoV)} kN`, `${f2(1.6 * hoV)} kN`, "1.6 x push / 4"],
  ["Bending at the bracket", `${f2(hoM)} kN m`, `${f2(1.6 * hoM)} kN m`, `arm ${f0(HO.arm * 1000)} mm`],
], [60, 30, 30, 45], "Table 4.7  Demands on each linear unit with the hood raised (to compare with the product data at full travel)", 8);
P(`Stability with the hood raised and no fixings: the push at ${f0(hoH * 1000)} mm overturns by ${f2(hoMot)} kN m against a restoring moment of ${f2(Math.min(...st.filter(x => x.dir.endsWith("Y")).map(x => x.Mres)))} kN m across the depth: FS ${f2(hoFS)}${hoFS < 1.5 ? ", below 1.5, so this case also needs the floor fixings" : ""}. The raised hood's own weight acts straight down and does not overturn the case.`);
// ================= 5 SERVICEABILITY AND STABILITY
H1("5  Serviceability and stability");
T(["Bar", "Group", "Span (mm)", "Deflection (mm)", "Limit (mm)", "Combination", "Ratio", "Result"], C.deflection.slice(0, 6).map(d => [d.bar, d.grp, d.L, f2(d.d), `${f2(d.limit)} (L/${d.span})`, cname[d.combo], f2(d.ratio), ok(d.ratio)]), [10, 22, 15, 18, 22, 45, 13, 15], "Table 5.1  Largest service deflections relative to the bar chord", 7.5);
P(`Stability on the levellers alone (basis Section 7): restoring moment from the real permanent weight D = ${f2(Dreal)} kN only, about the leeward foot line; the visitor force acts at 1100 mm; friction 0.3. The centre of weight is at X ${C.cg.x}, Y ${C.cg.y} mm (centreline axes). "Fixing tension" is the service tension on the windward feet that brings the factor to 1.5.`);
T(["Direction", "Lever arm (mm)", "M overturn (kN m)", "M restore (kN m)", "FS overturning", "FS sliding", "Fixing tension for FS 1.5 (kN)", "Result"], st.map(s => [s.dir, s.arm, f2(s.Mot), f2(s.Mres), f2(s.FSoverturnVisitor), f2(s.FSslideVisitor), f2(s.tensionForFS15), s.FSoverturnVisitor >= 1.5 && s.FSslideVisitor >= 1.5 ? "OK" : "Held by fixings"]), [15, 18, 20, 20, 18, 16, 28, 30], "Table 5.2  Overturning and sliding with no floor fixings (visitor)", 7.5);
P(`Seismic overturning without fixings: FS ${f2(Math.min(...st.map(s => s.FSoverturnSeismic)))} or more. The visitor push governs. With the four fixings the case is held down: they are checked in Table 4.6.`);
P(`Vibration: sway of ${f2(C.frequency.swayMm)} mm under Eh = ${(m.kh).toFixed(3)} W gives a first frequency of about ${f1(C.frequency.f)} Hz (Rayleigh), above 2.9 Hz. Thermal: 12e-6 x 12 K x 1384 mm = ${f2(thermal)} mm over the frame length; the hood seal and the fixing slots must take it.`);
// ================= 6 GLASS
H1("6  Glass hood");
P("The hood is five panels of 11.52 mm laminated low-iron glass (2 x 5 mm + 1.52 mm PVB, MA-0036): two 1392 x 993.5 sides, two 769 x 993.5 ends, one 1392 x 792 top. It is raised on four linear units and closes onto the deck rim. Basis Section 2 item 5 requires the glass design in the report or in a named, issued companion. It is to be in the GBH glazing calculation, which has not been issued.");
T(["Input for the glazing calculation", "Value from this report"], [
  ["Visitor load on a side panel", `${f2(m.FvY / 1000)} kN total (0.73 kN/m x 1.384 m) or 0.89 kN point, at 1100 mm above floor, i.e. about 100 mm above the hood bottom edge`],
  ["Visitor load on an end panel", `${f2(m.FvX / 1000)} kN point at 1100 mm`],
  ["Hood weight on the rim / on the 4 units", `${f2(kN(m.hood))} kN / ${f2(kN(m.hood) / 4)} kN each`],
  ["Rim support movement (service)", `${f2(dTop.d)} mm largest relative deflection; ${f2(thermal)} mm thermal`],
  ["Edge conditions to state", "Bottom edge in the steel / Corian ring, vertical edges bonded glass to glass, top panel bonded on four edges"],
  ["Hood raised", `${f2(HO.push / 1000)} kN push at the bottom edge, any direction, with the hood on its four linear units ${f0(HO.travel * 1000)} mm up`],
], [60, 105], "Table 6.1  Inputs the GBH glazing calculation must use", 8);
// ================= 7 CONCLUSIONS
H1("7  Conclusions");
L([
  `The plinth frame of 12.04_SC_01 carries the ${m.payloadKg} kg type 4-A payload, the hood (closed or raised), visitor, maintenance and seismic loads. Highest ratios: members ${f2(mem.ratio)}, welds ${f2(wld.ratio)}, deck plate ${f2(plateMax)}, levelling feet ${f2(lev.ratio)}.`,
  `Every showcase is fixed to the floor (basis Section 8). The four fixings of this case are structural: without them it would tip (FS ${f2(stMin.FSoverturnVisitor)}) and slides (FS ${f2(slideMin)}) under the visitor push. Design demand per fixing: ${f2(Tmax)} kN tension, ${f2(Vmax)} kN shear; ratio ${f2(ancMax)} for the Hilti M${A.d} injected anchors at ${A.hef} mm in f'c ${A.fc} MPa.`,
  "Welds are 3 mm fillets all round, as AISC 360-10 Table J2.4 requires; the drawings are to say so.",
  "Before issue: the GBH glazing calculation, weighed equipment masses and the Hilti approval bond value (Table 1.2).",
]);
// ================= APPENDIX A response matrix
H1("Appendix A  Changes from Rev 1, the CG review and basis Rev 02");
T(["#", "CG comment / Rev 1 fault", "This report"], [
  ["1", "Summary said every check passes", "Table 1.1 is generated from the check tables; a ratio above 1.00, or a factor of safety below 1.5, is printed as failing (stability without fixings)"],
  ["2", "2 mm fillet welds on 2 mm tubes", "3 mm fillets, Table J2.4 (Section 4.2)"],
  ["3", "Levellers and anchors both claimed", "One arrangement: levellers with a floor fixing at each foot, modelled as such (Sections 3, 4.5)"],
  ["4", "f'c 20.7 MPa called a core result", "f'c 25 MPa: equivalent strength of the ACES core tests (basis Section 8; Table 4.6)"],
  ["5", "SDS 0.50 g", "SDS 0.084 g from the geotechnical report, every step shown (Table 2.7)"],
  ["6", "Ip 1.25", "Ip 1.5 as basis Rev 02 (the code gives 1.0); Ie 1.25 is for the building (Table 2.7)"],
  ["7", "AISC 360-16 / ACI 318-19", "AISC 360-10 / ACI 318-14, adopted by SBC 2018 (Table 2.3)"],
  ["8", "Steel x 3.28 and glass + 8 %", "Every component weighed and placed (Table 2.4)"],
  ["9", "Glass weight on the member axis", "Glass at its centre line, offset torque on the rim (Section 2)"],
  ["10", "No torsion check", "H3-6 at every point; largest torque reported (Section 4.1)"],
  ["11", "Glazing calculation cited but not issued", "Not cited as issued: Section 6 states it is outstanding and gives its inputs"],
  ["12", "Plan size not tied to the centreline", "Outside 1384 x 780 and centreline 1344 x 740, with the source of each (Table 2.2)"],
  ["-", "Payload 180 kg (OB238)", `${m.payloadKg} kg type 4-A target, two positions, never stabilising`],
  ["-", "Object counted in the restoring moment", "Restoring moment from D only"],
  ["-", "Frame outside size used as centrelines (1384 x 780)", "Centrelines 1344 x 740; feet at the GBH support positions"],
  ["R02", "Basis Rev 02: load categories", "Type 4 is category L, 500 kg (Section 2)"],
  ["R02", "Basis Rev 02: deflection L/480 and L/500", "Table 5.1"],
  ["R02", "Basis Rev 02: Ip 1.5", "Fp 0.038 Wp (Tables 2.5, 2.7)"],
  ["R02", "Basis Rev 02: six reactions at every support", "Table 3.2"],
  ["R02", "Basis Rev 02: anchors checked with f'c 25 MPa", "Hilti M10 injected anchors, 4 per case, as GBH (Table 4.6)"],
  ["R02", "Basis Rev 02: lifting hood raised by its own height", "Push on the raised hood, frame, linear units and stability (Section 4.6)"],
], [8, 60, 97], "Table A.1  Response matrix", 7.5);
// ================= APPENDIX B every bar
H1("Appendix B  Every bar: member and weld ratio");
const wmap = Object.fromEntries(C.allWelds.map(w => [w.bar, w]));
const allB = [...C.allMembers].sort((a, b) => a.bar - b.bar).map(r => [r.bar, r.grp, f0(r.L * 1000), r.combo, f2(r.ratio), wmap[r.bar].combo, f2(wmap[r.bar].ratio), ok(Math.max(r.ratio, wmap[r.bar].ratio))]);
const hB = ["Bar", "Group", "L (mm)", "Member comb.", "Member ratio", "Weld comb.", "Weld ratio", "Result"], wB = [12, 25, 15, 20, 20, 20, 20, 18];
T(hB, allB.slice(0, 30), wB, "Table B.1  Bars 1 to 30 (combination numbers as in Robot, Table 2.6)", 7);
T(hB, allB.slice(30), wB, `Table B.2  Bars 31 to ${allB.length}`, 7);
const spec = {
  out_docx: path.join(W, "12.04_SC_01_Structural_Calculation_Rev3_DRAFT.docx"),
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
    client_ar: "وزارة الثقافة", client_en: "Ministry of Culture", doc_no: "12.04_SC_01-CALC", rev: "3 DRAFT", date, status: "Draft for review - not for issue",
    control: [["Showcase", "12.04_SC_01, Type 4-A, 1400 x 800 x 2000 mm, gallery G12"], ["Document", "12.04_SC_01 structural calculation"], ["Revision", "3 (draft) - to design basis Rev 02"], ["Date", date],
      ["Design codes", "SBC 301-18, SBC 306-18 (AISC 360-10), SBC 304-18 (ACI 318-14)"], ["Software", `Autodesk Robot Structural Analysis Professional 2026 (${RTD})`],
      ["Prepared by", "Glasbau Hahn GmbH (showcase contractor)"], ["Main contractor", "Samaya Investment Company"]],
    revisions: [["0", "09.11.2026", "Superseded", "Plinth frame from the Robot model"], ["1", "13.11.2026", "Superseded", "Code basis SBC 306 / SBC 304; weld cross-check"],
      ["2", "29.11.2026", "Superseded draft", "Rebuilt to design basis Rev 01: GBH frame geometry, itemised weights, 500 kg payload, glass offset torque, torsion, 3 mm welds, seismic SDS 0.084 g, one support arrangement, response matrix"],
      ["3", date, "Draft for review", "To design basis Rev 02: load category L, Ip 1.5, L/480 and L/500, six reactions per support, floor fixings checked with f'c 25 MPa, hood raised by its own height"]],
    signoff: [["Prepared", "Glasbau Hahn GmbH", "", date], ["Checked", "Glasbau Hahn GmbH", "", ""], ["Approved", "Glasbau Hahn GmbH", "", ""]],
  },
  body,
};
fs.writeFileSync(out, JSON.stringify(spec, null, 1));
console.log("spec", out, body.length, "blocks; key results:"); key.forEach(k => console.log("  " + k.join(" | ")));
