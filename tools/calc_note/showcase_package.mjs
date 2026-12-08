// Calculation package files for a Robot showcase model: analytical lines as DXF and an Excel workbook of the members.
// Inputs are the same files the report uses (model JSON from <case>_model.mjs, Robot results from robot_showcase.ps1,
// checks from showcase_checks.mjs), so the package cannot disagree with the report.
// Usage: node showcase_package.mjs <model.json> <results.json> <checks.json> <out.dxf> <out.xlsx> "<title>"
// DXF: R12, millimetres, one 3D polyline per bar on a layer per member group, bar numbers (layer BAR_NO), node numbers
// (NODE_NO) and support marks (SUPPORTS). Robot units in results: N, N m, mm.
import fs from "fs";
import ExcelJS from "exceljs";

const [, , fM, fR, fC, outDxf, outXlsx, title = "Showcase"] = process.argv;
const rd = f => JSON.parse(fs.readFileSync(f, "utf8").replace(/^﻿/, ""));
const M = rd(fM), R = rd(fR), C = rd(fC);
const N = Object.fromEntries(M.nodes.map(n => [n.id, n]));
const sup = new Set((M.supports || M.nodes.filter(n => n.sup).map(n => n.id)).map(Number));
const mm = v => +(v * 1000).toFixed(1);
const cname = Object.fromEntries([...M.cases, ...M.combos].map(c => [c.no, c.name]));
const ctype = Object.fromEntries([...M.cases.map(c => [c.no, "Case"]), ...M.combos.map(c => [c.no, c.type])]);

// ---------------- DXF (R12 ASCII)
const groups = [...new Set(M.bars.map(b => b.grp))];
const aci = [1, 3, 5, 6, 4, 2, 30, 140, 210, 40];
const L = [];
const p = (c, v) => L.push(String(c), String(v));
p(0, "SECTION"); p(2, "HEADER"); p(9, "$ACADVER"); p(1, "AC1009"); p(0, "ENDSEC");
p(0, "SECTION"); p(2, "TABLES"); p(0, "TABLE"); p(2, "LAYER"); p(70, groups.length + 3);
const layer = (name, col) => { p(0, "LAYER"); p(2, name); p(70, 0); p(62, col); p(6, "CONTINUOUS"); };
const lname = g => "AN_" + g.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
groups.forEach((g, i) => layer(lname(g), aci[i % aci.length]));
layer("BAR_NO", 7); layer("NODE_NO", 1); layer("SUPPORTS", 3);
p(0, "ENDTAB"); p(0, "ENDSEC");
p(0, "SECTION"); p(2, "ENTITIES");
for (const b of M.bars) {
  const a = N[b.n1], e = N[b.n2], ly = lname(b.grp);
  p(0, "POLYLINE"); p(8, ly); p(66, 1); p(10, 0); p(20, 0); p(30, 0); p(70, 8);
  for (const v of [a, e]) { p(0, "VERTEX"); p(8, ly); p(10, mm(v.x)); p(20, mm(v.y)); p(30, mm(v.z)); p(70, 32); }
  p(0, "SEQEND"); p(8, ly);
  p(0, "TEXT"); p(8, "BAR_NO"); p(10, mm((a.x + e.x) / 2)); p(20, mm((a.y + e.y) / 2)); p(30, mm((a.z + e.z) / 2) + 8); p(40, 12); p(1, b.id);
}
for (const n of M.nodes) {
  p(0, "TEXT"); p(8, "NODE_NO"); p(10, mm(n.x) + 6); p(20, mm(n.y) + 6); p(30, mm(n.z)); p(40, 9); p(1, "N" + n.id);
  if (sup.has(n.id)) {   // support mark: closed triangle under the node, as a 3D polyline
    const x = mm(n.x), y = mm(n.y), z = mm(n.z);
    p(0, "POLYLINE"); p(8, "SUPPORTS"); p(66, 1); p(10, 0); p(20, 0); p(30, 0); p(70, 9);
    for (const [dx, dz] of [[0, 0], [-20, -30], [20, -30]]) { p(0, "VERTEX"); p(8, "SUPPORTS"); p(10, x + dx); p(20, y); p(30, z + dz); p(70, 32); }
    p(0, "SEQEND"); p(8, "SUPPORTS");
  }
}
p(0, "ENDSEC"); p(0, "EOF");
fs.writeFileSync(outDxf, L.join("\r\n") + "\r\n");

// ---------------- Excel
const wb = new ExcelJS.Workbook(); wb.creator = "Glasbau Hahn"; wb.created = new Date();
const head = { font: { bold: true, color: { argb: "FFFFFFFF" } }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2A44" } } };
const sheet = (name, cols, rows, note) => {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: note ? 2 : 1 }] });
  if (note) { ws.addRow([note]).font = { italic: true }; }
  const h = ws.addRow(cols.map(c => c[0])); h.eachCell(c => { c.font = head.font; c.fill = head.fill; });
  rows.forEach(r => ws.addRow(r));
  cols.forEach((c, i) => { ws.getColumn(i + 1).width = c[1] || 12; if (c[2]) ws.getColumn(i + 1).numFmt = c[2]; });
  ws.autoFilter = { from: { row: note ? 2 : 1, column: 1 }, to: { row: note ? 2 : 1, column: cols.length } };
  return ws;
};
const ok = r => (r <= 1 ? "OK" : "FAILS");
const k = v => +(v / 1000).toFixed(3);

const info = wb.addWorksheet("Read me");
[[title], [], ["Source", "Autodesk Robot Structural Analysis 2026 model and results; checks to SBC 306-18 (AISC 360-10, LRFD)"],
 ["Units", "mm, kN, kN m (Robot results converted from N, N m)"], ["Coordinates", "Global X along the case, Y across, Z up; origin at the frame corner"],
 ["Bar forces", "Robot local axes: FX axial (+ tension), FY / FZ shear, MX torsion, MY / MZ bending; 5 points per bar (x = 0, 0.25, 0.5, 0.75, 1)"],
 ["Sheets", "Nodes, Members, Member checks, Weld checks, Force envelope (ULS), Bar forces (all), Reactions, Displacements, Load cases"],
 ["DXF", "Analytical lines in mm, one layer per member group, bar and node numbers, supports"]].forEach(r => info.addRow(r));
info.getRow(1).font = { bold: true, size: 14 }; info.getColumn(1).width = 16; info.getColumn(2).width = 110;

sheet("Nodes", [["Node", 8], ["X (mm)", 12, "0.0"], ["Y (mm)", 12, "0.0"], ["Z (mm)", 12, "0.0"], ["Support", 14]],
  M.nodes.map(n => [n.id, mm(n.x), mm(n.y), mm(n.z), sup.has(n.id) ? "Pinned (foot)" : ""]));
sheet("Members", [["Bar", 8], ["Node 1", 9], ["Node 2", 9], ["Group", 22], ["Section", 16], ["Material", 10], ["Length (mm)", 13, "0.0"]],
  M.bars.map(b => { const a = N[b.n1], e = N[b.n2]; return [b.id, b.n1, b.n2, b.grp, b.sec, "S235", +(1000 * Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z)).toFixed(1)]; }));
const mc = C.allMembers.slice().sort((a, b) => a.bar - b.bar);
sheet("Member checks", [["Bar", 8], ["Group", 20], ["L (m)", 9, "0.000"], ["Combination", 10], ["Name", 34], ["x/L", 7], ["P (kN)", 10, "0.000"], ["My (kN m)", 11, "0.000"], ["Mz (kN m)", 11, "0.000"], ["V (kN)", 10, "0.000"], ["T (kN m)", 10, "0.000"], ["H1-1", 8, "0.000"], ["H3-6", 8, "0.000"], ["Torsion", 9, "0.000"], ["Ratio", 8, "0.000"], ["Result", 8]],
  mc.map(r => [r.bar, r.grp, r.L, r.combo, r.comboName, r.x, r.P, r.My, r.Mz, r.V, r.T, r.h11, r.h36, r.tr, r.ratio, ok(r.ratio)]),
  "Governing point of each bar over every ULS combination (SBC 306 / AISC 360-10 H1-1, H3-6)");
sheet("Weld checks", [["Bar", 8], ["Group", 20], ["Combination", 10], ["End", 6], ["fn (N/mm)", 11, "0.0"], ["fv (N/mm)", 11, "0.0"], ["f (N/mm)", 10, "0.0"], ["Weld cap (N/mm)", 14, "0.0"], ["Wall T (N/mm)", 13, "0.0"], ["Wall V (N/mm)", 13, "0.0"], ["Weld ratio", 10, "0.000"], ["Wall ratio", 10, "0.000"], ["Ratio", 8, "0.000"], ["Result", 8]],
  C.allWelds.slice().sort((a, b) => a.bar - b.bar).map(w => [w.bar, w.grp, w.combo, w.end, w.fn, w.fv, w.f, w.cap, w.wallT, w.wallV, w.rWeld, w.rWall, w.ratio, ok(w.ratio)]),
  "3 mm fillet all round at each bar end (J2.4, J2-4; base metal J4-1, J4-3)");

// envelope over ULS combinations from the Robot bar forces
const uls = new Set(M.combos.filter(c => c.type === "ULS").map(c => c.no));
const env = {};
for (const [bar, cn, x, fx, fy, fz, mxv, myv, mzv] of R.bars) {
  if (!uls.has(cn)) continue;
  const e = env[bar] ||= {};
  [["FX", fx], ["FY", fy], ["FZ", fz], ["MX", mxv], ["MY", myv], ["MZ", mzv]].forEach(([q, v]) => {
    const s = e[q] ||= { max: -Infinity, cmax: 0, min: Infinity, cmin: 0 };
    if (v > s.max) { s.max = v; s.cmax = cn; } if (v < s.min) { s.min = v; s.cmin = cn; } });
}
const envCols = [["Bar", 8]]; ["FX", "FY", "FZ"].forEach(q => envCols.push([`${q} max (kN)`, 11, "0.000"], ["comb.", 7], [`${q} min (kN)`, 11, "0.000"], ["comb.", 7]));
["MX", "MY", "MZ"].forEach(q => envCols.push([`${q} max (kN m)`, 12, "0.000"], ["comb.", 7], [`${q} min (kN m)`, 12, "0.000"], ["comb.", 7]));
sheet("Force envelope (ULS)", envCols, Object.keys(env).map(Number).sort((a, b) => a - b).map(b => {
  const e = env[b], row = [b];
  ["FX", "FY", "FZ"].forEach(q => row.push(k(e[q].max), e[q].cmax, k(e[q].min), e[q].cmin));
  ["MX", "MY", "MZ"].forEach(q => row.push(k(e[q].max), e[q].cmax, k(e[q].min), e[q].cmin));
  return row; }), "Robot bar forces, maximum and minimum of each component over all ULS combinations and the 5 points");
sheet("Bar forces (all)", [["Bar", 7], ["Case / comb.", 11], ["Type", 7], ["x/L", 6], ["FX (kN)", 10, "0.000"], ["FY (kN)", 10, "0.000"], ["FZ (kN)", 10, "0.000"], ["MX (kN m)", 11, "0.000"], ["MY (kN m)", 11, "0.000"], ["MZ (kN m)", 11, "0.000"]],
  R.bars.map(([bar, cn, x, fx, fy, fz, mxv, myv, mzv]) => [bar, cn, ctype[cn] || "", x, k(fx), k(fy), k(fz), k(mxv), k(myv), k(mzv)]), "Robot results, every case and combination");
sheet("Reactions", [["Support node", 12], ["Case / comb.", 11], ["Type", 7], ["Name", 44], ["FX (kN)", 10, "0.000"], ["FY (kN)", 10, "0.000"], ["FZ (kN)", 10, "0.000"]],
  R.reactions.map(([n, cn, fx, fy, fz]) => [n, cn, ctype[cn] || "", cname[cn] || "", k(fx), k(fy), k(fz)]), "Robot support reactions (pinned feet, so no moments)");
sheet("Displacements", [["Node", 8], ["Case / comb.", 11], ["Type", 7], ["UX (mm)", 10, "0.000"], ["UY (mm)", 10, "0.000"], ["UZ (mm)", 10, "0.000"]],
  R.nodes.map(([n, cn, ux, uy, uz]) => [n, cn, ctype[cn] || "", ux, uy, uz]), "Robot node displacements (Robot section stiffness; the report applies the kI factor)");
sheet("Load cases", [["No", 6], ["Type", 7], ["Name", 70], ["Factors x case", 70]],
  [...M.cases.map(c => [c.no, "Case", c.name, ""]), ...M.combos.map(c => [c.no, c.type, c.name, c.f.map(([n, f]) => `${f} x ${n}`).join(" + ")])]);
await wb.xlsx.writeFile(outXlsx);
console.log(`dxf ${outDxf}: ${M.bars.length} bars, ${groups.length} layers; xlsx ${outXlsx}: ${wb.worksheets.length} sheets, ${R.bars.length} force rows`);
