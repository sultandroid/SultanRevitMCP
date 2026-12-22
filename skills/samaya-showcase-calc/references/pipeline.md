# Showcase calc pipeline - commands

Work folder per case (outside the repo): `<project>/03_Design_Files/_work_reports/_basis_revNN/<case>/`.
Repo scripts per case: `projects/<job>/showcases/<case>_model.mjs`, `<case>_note.mjs`, `<case>_revit_analytical.mjs`.

```powershell
$R = "<repo>"; $W = "<work folder>"
node "$R\projects\aseer\showcases\t4a_model.mjs" "$W\t4a_model.json"
powershell -File "$R\tools\robot\robot_showcase.ps1" -Model "$W\t4a_model.json" -Rtd "$W\<case>_RevNN.rtd" -Results "$W\t4a_results.json"
node "$R\tools\robot\showcase_checks.mjs" "$W\t4a_model.json" "$W\t4a_results.json" "$W\t4a_checks.json"
node "$R\tools\robot\showcase_figures.mjs" "$W\t4a_model.json" "$W\t4a_results.json" "$W\t4a_checks.json" "$W\fig"
node "$R\projects\aseer\showcases\t4a_note.mjs" "$W" "$W\t4a_spec.json"
cd "$R\tools\calc_note"; npm install; node build_calc_note.mjs "$W\t4a_spec.json"
```

Revit analytical model (SultanRevitMCP running, one Revit per port 48884-48899):

```powershell
$env:REVIT_MCP_PORT = "48888"
node "$R\projects\aseer\showcases\t4a_revit_analytical.mjs" "$W\t4a_model.json" "<out>.rvt" "$R\revit-mcp\client\rvt.mjs"
```

Review PDF: strip `<w:updateFields/>` from a temp copy, open in visible Word, update the TOC, `ExportAsFixedFormat(..., 17)`
to the scratchpad. A disconnect on Close after export is harmless. Pages: `tools/pdf_pages.ps1` through `powershell -Command`
(through `-File`, `-Pages 2,4,7` is read as one number).

Model JSON essentials: `meta.section`, `meta.deflLimit {grp: n, default: 480}`, `meta.anchor {d, hef, fc, kc, phiN, phiV,
kcp, As, futa}`, `meta.hoodOpen {travel, push, arm, combos}`, `meta.rayleigh {D: {X, Y}, Q: {X, Y}}`, `meta.deckPlate
{t, bayX, bayY, base}`, nodal loads `[node, fx, fy, fz, mx, my, mz]` (N, N m).
