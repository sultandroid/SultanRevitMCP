// Revit analytical model of showcase 12.04_SC_01 (Type 4-A) from the same model JSON as the Robot run (t4a_model.json):
// every frame bar as an analytical member (SHS 40x40x2), the hood steel ring with its seats on the rim, the five hood
// glass panes and the 4 mm deck plate as analytical panels, the four feet as pinned supports, and the load cases with
// their loads. Coordinates: case origin at the outer corner of the frame centrelines, floor at Z 0, mm.
// Usage: REVIT_MCP_PORT=<port> node t4a_revit_analytical.mjs <t4a_model.json> <out.rvt> <rvt.mjs client>
import fs from "fs";
import { pathToFileURL } from "url";
const [mf, rvtPath, client] = process.argv.slice(2);
const { call } = await import(pathToFileURL(client).href);
const M = JSON.parse(fs.readFileSync(mf, "utf8")), m = M.meta, N = Object.fromEntries(M.nodes.map(n => [n.id, n]));
const mm = v => Math.round(v * 10000) / 10; // m -> mm, 0.1 mm
const O = ([x, y, z]) => ({ x, y, z });
const P = n => O([mm(n.x), mm(n.y), mm(n.z)]);
const log = (k, v) => console.log(k, typeof v === "string" ? v : JSON.stringify(v).slice(0, 300));
const TITLE = rvtPath.split(/[\\/]/).pop().replace(/\.rvt$/i, "");
const doc = { document: TITLE };
// ---- project, section, materials
if (!fs.existsSync(rvtPath)) log("project", await call("create_project", { path: rvtPath, template_path: "C:/ProgramData/Autodesk/RVT 2026/Templates/English/Structural Analysis-DefaultMetric.rte" }));
// Section: the Corus "SHS 40x40x2" type is refused as an analytical section (no structural section shape), so the British
// Standard SHS family is used and its 40x40x2.6 type is duplicated as SHS40x40x2 with the EN 10219-2 properties.
const bs = await call("load_family_types", { ...doc, path: "C:/ProgramData/Autodesk/RVT 2026/Libraries/English/UK/Structural Framing/Steel/British Standard/Square Hollow Sections.rfa", types: ["SHS40x40x2.6"] });
let secId;
try { secId = (await call("duplicate_type", { ...doc, type_id: bs.types[0].id, name: "SHS40x40x2", type_comments: "EN 10219-2 SHS 40x40x2 (GBH frame); properties from EN 10219-2" })).id; }
catch { const lt = await call("list_element_types", { ...doc, category: "Structural Framing" }); secId = (lt.types ?? lt.elements ?? lt).find?.(t => t.name === "SHS40x40x2")?.id; }
if (!secId) throw new Error("SHS40x40x2 type not found");
for (const [k, v] of Object.entries({ "Wall Nominal Thickness": "2 mm", "Wall Design Thickness": "2 mm", "Inner Fillet": "2 mm", "Outer Fillet": "4 mm", "Section Area": "2.94 cm²", "Nominal Weight": "2.31 kgf/m",
  "Moment of Inertia strong axis": "6.94 cm⁴", "Elastic Modulus strong axis": "3.47 cm³", "Plastic Modulus strong axis": "4.13 cm³", "Torsional Moment of Inertia": "11.3 cm⁴", "Torsional Modulus": "5.2 cm³" }))
  await call("set_parameter", { ...doc, element_id: secId, parameter_name: k, value: v });
log("section", secId);
const steel = await call("ensure_material", { ...doc, name: "Steel S235 (EN 10219 SHS)", color: { r: 110, g: 120, b: 135 } });
const glass = await call("ensure_material", { ...doc, name: "Glass laminated 11.52 mm (2 x 5 mm + 1.52 PVB) - MA-0036", color: { r: 150, g: 205, b: 230 } });
const plate = await call("ensure_material", { ...doc, name: "Steel S235 plate 4 mm (deck top plate)", color: { r: 90, g: 95, b: 105 } });
const idOf = r => r.id ?? r.material_id ?? r.result?.id;
log("materials", [idOf(steel), idOf(glass), idOf(plate)]);
// ---- frame members
const role = b => (b.grp === "post" ? "member" : "beam"); // "column" needs a Structural Columns family; posts take the general member role
const members = M.bars.map(b => ({ start: P(N[b.n1]), end: P(N[b.n2]), section_type_id: secId, material_id: idOf(steel), role: role(b), release_start: "fixed", release_end: "fixed", comments: `Bar ${b.id} - ${b.grp} - SHS 40x40x2 S235` }));
// hood steel ring at the glass centre line, 70 mm above the rim tubes (hood seat), with a seat link at each rim corner and post
const ex = m.eX * 1000, ey = m.eY * 1000, Lx = m.Lx * 1000, Ly = m.Ly * 1000, zt = m.zt * 1000, zr = zt + 70;
const ring = [[-ex, -ey], [Lx + ex, -ey], [Lx + ex, Ly + ey], [-ex, Ly + ey]].map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, zr]);
for (let i = 0; i < 4; i++) members.push({ start: O(ring[i]), end: O(ring[(i + 1) % 4]), section_type_id: secId, material_id: idOf(steel), role: "beam", comments: "Hood steel ring (GBH hood substructure; section to be confirmed by GBH)" });
const rimCorners = [[0, 0], [Lx, 0], [Lx, Ly], [0, Ly]];
for (let i = 0; i < 4; i++) members.push({ start: O([rimCorners[i][0], rimCorners[i][1], zt]), end: O(ring[i]), section_type_id: secId, material_id: idOf(steel), role: "member", release_end: "pinned", comments: "Hood seat link: rim corner to hood ring (closed hood bears on the rim)" });
const mres = await call("create_analytical_members", { ...doc, members });
log("members", { created: mres.created });
const barId = Object.fromEntries(M.bars.map((b, i) => [b.id, mres.ids[i]]));
// ---- panels: 5 glass panes on the ring (glass centre line), deck top plate
const gz0 = zr, gz1 = zr + 993.5, gTop = gz1;
const gx0 = -ex, gx1 = Lx + ex, gy0 = -ey, gy1 = Ly + ey;
const panels = [
  { points: [[gx0, gy0, gz0], [gx1, gy0, gz0], [gx1, gy0, gz1], [gx0, gy0, gz1]], comments: "Hood glass - front long side 1392 x 993.5" },
  { points: [[gx0, gy1, gz0], [gx1, gy1, gz0], [gx1, gy1, gz1], [gx0, gy1, gz1]], comments: "Hood glass - back long side 1392 x 993.5" },
  { points: [[gx0, gy0, gz0], [gx0, gy1, gz0], [gx0, gy1, gz1], [gx0, gy0, gz1]], comments: "Hood glass - left end 769 x 993.5" },
  { points: [[gx1, gy0, gz0], [gx1, gy1, gz0], [gx1, gy1, gz1], [gx1, gy0, gz1]], comments: "Hood glass - right end 769 x 993.5" },
  { points: [[gx0, gy0, gTop], [gx1, gy0, gTop], [gx1, gy1, gTop], [gx0, gy1, gTop]], comments: "Hood glass - top 1392 x 792" },
].map(p => ({ ...p, points: p.points.map(q => O(q.map(v => Math.round(v * 10) / 10))), thickness_mm: 11.52, material_id: idOf(glass), role: "wall" }));
const px0 = Lx / 2 - 612, px1 = Lx / 2 + 612, py0 = Ly / 2 - 312, py1 = Ly / 2 + 312, pz = zt + 20 + 37; // plate mid-plane: tube top + 35 mm seat + 2
panels.push({ points: [[px0, py0, pz], [px1, py0, pz], [px1, py1, pz], [px0, py1, pz]].map(O), thickness_mm: 4, material_id: idOf(plate), role: "floor", comments: "Deck top plate 4 mm, 1224 x 624 (GBH support plan)" });
const pres = await call("create_analytical_panels", { ...doc, panels });
log("panels", pres);
// ---- supports: pinned at the four feet (levelling foot + floor fixing)
const supports = M.supports.map(id => { const b = M.bars.find(x => x.n1 === id || x.n2 === id); return { member_id: barId[b.id], end: b.n1 === id ? "start" : "end", fixity: "pinned" }; });
log("supports", await call("create_point_supports", { ...doc, supports }));
// ---- load cases and loads (same values as the Robot model; kN, kN/m, kN m/m)
const lc = await call("create_load_cases", { ...doc, cases: M.cases.filter(c => c.no !== 1).map(c => ({ name: c.name.slice(0, 60), nature: c.nature === "perm" ? "Dead" : c.nature === "seis" ? "Seismic" : "Live", category: c.nature === "perm" ? "Dead" : c.nature === "seis" ? "Seismic" : "Live" })) });
const caseId = Object.fromEntries(M.cases.filter(c => c.no !== 1).map((c, i) => [c.key, lc.cases[i].id]));
const lines = [];
for (const c of M.cases) for (const r of M.loads[c.key] || []) if (caseId[c.key]) lines.push({ member_id: barId[r[0]], case_id: caseId[c.key], fx: r[1] / 1000, fy: r[2] / 1000, fz: r[3] / 1000 });
for (const c of M.cases) for (const r of M.moments[c.key] || []) if (caseId[c.key]) lines.push({ member_id: barId[r[0]], case_id: caseId[c.key], mx: r[1] / 1000, my: r[2] / 1000 });
// merge loads on the same member and case (Revit draws one load per record; keep them separate but fewer)
const key = l => `${l.member_id}|${l.case_id}`, merged = {};
for (const l of lines) { const k = key(l), o = (merged[k] ||= { member_id: l.member_id, case_id: l.case_id, fx: 0, fy: 0, fz: 0, mx: 0, my: 0 }); for (const f of ["fx", "fy", "fz", "mx", "my"]) o[f] += l[f] || 0; }
const ll = Object.values(merged);
let made = 0; for (let i = 0; i < ll.length; i += 150) made += (await call("create_line_loads", { ...doc, loads: ll.slice(i, i + 150) })).created;
log("line loads", made);
const pts = [];
for (const c of M.cases) for (const r of M.nodal[c.key] || []) if (caseId[c.key]) {
  const n = N[r[0]], host = M.bars.find(b => b.n1 === r[0] || b.n2 === r[0]);
  pts.push({ host_id: barId[host.id], point: P(n), case_id: caseId[c.key], fx: r[1] / 1000, fy: r[2] / 1000, fz: r[3] / 1000 });
}
log("point loads", await call("create_point_loads", { ...doc, loads: pts }));
// ---- combinations (case 1 self weight is Revit's own; Robot adds it from the members)
const byNo = Object.fromEntries(M.cases.map(c => [c.no, caseId[c.key]]));
const combos = M.combos.map(cb => ({ name: cb.name, state: cb.type === "SLS" ? "serviceability" : "ultimate", factors: cb.f.filter(([c]) => byNo[c]).map(([c, f]) => ({ case_id: byNo[c], factor: f })) }));
log("combinations", (await call("create_load_combinations", { ...doc, combinations: combos })).combinations.length);
log("save", await call("save_document", { title: TITLE }));
