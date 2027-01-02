// CRS: comments on the Showcase Structural Design Basis (marked-up Rev 02 PDF) and the replies in Rev 01.
// Usage: node basis_crs_rev01.mjs <out.xlsx>     (exceljs from tools/calc_note)
import { createRequire } from "module";
const ExcelJS = createRequire(new URL("../../../tools/calc_note/package.json", import.meta.url))("exceljs");

const out = process.argv[2];
const C = [
  ["1", "1 Codes and specifications, p. 1", "Use latest codes as we have SBC 2024, ACI 318-25, etc.",
    "The Employer's Requirements R02 fix the code edition: Section 1.5 defines SBC as \"Saudi Building Code 2018\" and Section 2.1 lists \"Saudi building code 2018\". SBC 2018 adopts AISC 360-10 (SBC 306) and ACI 318-14 (SBC 304). The basis therefore stays on SBC 2018. A move to SBC 2024 would be a change to the Employer's Requirements and needs the Employer's instruction.",
    "Section 1 now cites ER R02 Sections 1.5 and 2.1. ER pages added as A13 and A14.", "Answered"],
  ["2", "4 Design loads, p. 2", "Lights frame or any additional loads as per dwg.",
    "Agreed. The lighting frame, light fittings, drivers and any other equipment shown on the GBH drawings are part of the permanent load, weighed and placed where they act.",
    "Section 4, Permanent (D) row updated.", "Closed"],
  ["3", "6 Seismic basis, p. 3 (Ip)", "During earthquake the artifacts will be damaged.",
    "SBC 301 13.1.3 (A5) gives Ip = 1.5 only to components needed for life safety after an earthquake, components that hold hazardous materials, or components needed for the operation of a Risk Category IV building. A showcase is none of these, so Ip = 1.0. The objects are protected by anchoring every showcase to the floor (Section 8). The site is in Seismic Design Category A, where SBC 301 11.7 (A3) exempts nonstructural components; each showcase is still checked to Chapter 13. The visitor loads of SBC 301 4.5.1 (0.73 kN/m and 0.89 kN) are larger than the seismic force and govern the frame and the anchors.",
    "No change. Ip = 1.0 to SBC 301 13.1.3.", "Answered"],
  ["4", "7 Design limits, p. 3 (Deflection)", "Follow limits as per structural codes.",
    "The limits are the code limits: L/360 for the frame and deck (SBC 201 1604.3.1 and Table 1604.3) and L/175 of the glass edge, max 19 mm, for members that carry glass (SBC 201 2403.3). The values are those of IBC 2018 Table 1604.3 and Section 2403.3; the IBC is listed in ER 2.1. The words \"Cantilevers 2L\" were removed.",
    "Section 7 Deflection row reworded with clause references. SBC 201 pages added as A15 and A16.", "Closed"],
  ["5", "7 Design limits, p. 3 (Glazing)", "To be check by specialist.",
    "Agreed. Glasbau Hahn, the showcase and glazing specialist, designs the glass, its supports and the bonded corners to EN 16612. Each structural report gives the glass stress, deflection and fixings, and the bonded corner detail is issued on the GBH drawings.",
    "Section 7 Glazing row updated.", "Closed"],
  ["6", "8 Supports and anchorage, p. 4 (Pinned)", "Not clear.",
    "The support model is now defined by what each detail can carry. Pinned: a levelling foot with one anchor, or a base held by bolts only; it takes forces in X, Y and Z but no moment, because one anchor cannot hold a moment. Fixed: a welded base plate with four or more anchors; it also takes moments, and the anchors are checked for them.",
    "Section 8 Pinned and Fixed definitions rewritten.", "Closed"],
  ["7", "8 Supports and anchorage, p. 4 (Slab tests)", "Slab test not acceptable and actual results from core tests to be followed & anchors to be decided based on loads.",
    "Agreed. The core results are no longer used as a design input. The slab concrete is taken as f'c = 20 MPa (C20/25) until in-situ test results show otherwise; this is the lowest concrete class in the anchor approval ETA-19/0601. Anchors are sized from the reactions in each report (SBC 304 Chapter 17) and proof-load tested on site before the showcases are installed. If the Stage 2 core results are below 20 MPa, the anchors are rechecked.",
    "Section 8 slab concrete paragraph rewritten.", "Closed"],
  ["8", "9 Loads on the building, p. 4", "Slab is not tested.",
    "Agreed. The sentence \"The slab is tested\" was removed. The reaction tables of all showcases are collected in one schedule for the check of the existing slab.",
    "Section 9 last paragraph corrected.", "Closed"],
];

const wb = new ExcelJS.Workbook(); wb.creator = "Samaya Investment";
const ws = wb.addWorksheet("Design basis CRS", { views: [{ state: "frozen", ySplit: 6 }], pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
const widths = [6, 24, 40, 80, 40, 12, 14];
widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
const title = (r, t, size = 11, bold = false) => { ws.mergeCells(r, 1, r, widths.length); const c = ws.getCell(r, 1); c.value = t; c.font = { bold, size }; };
title(1, "Aseer Regional Museum", 14, true);
title(2, "Comment Response Sheet - Showcase Structural Design Basis", 12, true);
title(3, "Document reviewed: Showcase Structural Design Basis, Rev 02 (marked-up PDF). Response document: Rev 01, 08 Dec 2026.");
title(4, "Contractor: Samaya Investment. Showcase contractor: Glasbau Hahn.");
const H = ["No.", "Section / page", "Reviewer comment (as received)", "Response", "Change in Rev 01", "Status", "Reviewer status"];
const hr = ws.getRow(6); H.forEach((h, i) => { const c = hr.getCell(i + 1); c.value = h; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2A44" } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; });
hr.height = 22;
const border = { top: { style: "thin", color: { argb: "FFB0B7C3" } }, left: { style: "thin", color: { argb: "FFB0B7C3" } }, bottom: { style: "thin", color: { argb: "FFB0B7C3" } }, right: { style: "thin", color: { argb: "FFB0B7C3" } } };
C.forEach((row, k) => {
  const r = ws.getRow(7 + k); row.forEach((v, i) => { const c = r.getCell(i + 1); c.value = v; c.alignment = { vertical: "top", wrapText: true, horizontal: i === 0 || i >= 5 ? "center" : "left" }; c.border = border; });
  r.getCell(7).border = border;
  if (k % 2) r.eachCell({ includeEmpty: true }, c => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF2F4F7" } }));
  const lines = Math.max(...row.map((v, i) => Math.ceil(String(v).length / (widths[i] * 1.1))));
  r.height = Math.max(30, lines * 15);
});
await wb.xlsx.writeFile(out);
console.log("crs", out, C.length, "comments");
