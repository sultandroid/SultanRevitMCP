---
name: samaya-showcase-calc
description: Structural calculations for museum showcases and display cases (glass hood or doors on a welded steel plinth frame) - design basis, Robot model, code checks, calc report and the Revit analytical model through SultanRevitMCP. Use for any showcase / vitrine / display case structural calc, design basis, reviewer comments on a showcase calc, or "make the sample report for type X", even if the user only says "the showcase report" or "رد على كومنتات الحسابات".
---
# Showcase structural calculation

Built on Aseer (A2742, Type 4-A 12.04_SC_01, reviewed Code C and answered in Rev 04). General calc-note style and rules:
[samaya-structural-calc](../samaya-structural-calc/SKILL.md). Revit bridge: [SultanRevitMCP](../../revit-mcp/README.md).

## Rules
- **Write short and human, as an engineer.** Numbers first, tables over text, highlight what changed.
- **The design basis governs.** Read it first. Aseer: Rev 02 (two load categories S 250 / L 500 kg, Ip 1.5, L/480 frame
  and deck, L/500 glass supports, every showcase fixed to the floor, f'c from the cores, lifting hoods).
- **Sections come from the checks**, never the reverse (review comment 01). Keep the outside size; change wall or plate.
- **Issuer is the showcase contractor** (Aseer: Glasbau Hahn logo, footer, sign-off). Cover carries every project party
  (client, museums authority, consultant, PMC, designer, main contractor).
- **No PDF in the project before approval.** Review PDFs stay in the scratchpad.
- Every number in the text comes from the checks file; a missing result prints NOT VERIFIED, never 0.00 OK.

## Steps
1. **Model** - `projects/<job>/showcases/<case>_model.mjs` writes the model JSON (copy `t4a_model.mjs`): frame on tube
   centrelines, every item weighed and placed, glass at its centre line (offset torque), payload at Q1 deck centre, Q2 most
   flexible deck point, **Q3 front rim and Q4 end rim mid-spans**, visitor push, maintenance, seismic, hood raised + push,
   1 g sideways cases for the frequency. Case numbers must never repeat a combination number.
2. **Solve** - `tools/robot/robot_showcase.ps1 -Model -Rtd -Results` (refuses to run if Robot has a project open).
3. **Check** - `tools/robot/showcase_checks.mjs`: members H1-1/H3-6, welded joints K2/K3, fillet welds J2/J4, deflection
   relative and absolute (x kI for Robot's stiffer box), rim relative to posts, stability, B2, posts at K = 2, Rayleigh
   frequency per configuration, anchors (steel, breakout, bond, pry-out), reaction envelope, hood-raised group check.
4. **Figures** - `tools/robot/showcase_figures.mjs`.
5. **Report** - `projects/<job>/showcases/<case>_note.mjs` -> spec -> `tools/calc_note/build_calc_note.mjs`. Deck plate
   strength one-way, deflection two-way. Appendix: response matrix, every bar, every combination, reaction envelope.
6. **Revit analytical model** (when asked) - `projects/<job>/showcases/<case>_revit_analytical.mjs` through SultanRevitMCP:
   `create_analytical_members`, `create_analytical_panels` (glass, deck plate), `create_point_supports`,
   `create_load_cases`, `create_line_loads` (with moments), `create_point_loads`, `create_area_loads`,
   `create_load_combinations`. Name the document on every call (`document: TITLE`).
7. **Review PDF** - visible Word, plain open, export to the scratchpad; render pages with `tools/pdf_pages.ps1` and look.

## References
- [Reviewer checklist and lessons](references/reviewer-checklist.md) - every comment we have had, and the fix.
- [Commands](references/pipeline.md) - exact command lines and file layout.
- Design basis builder: `projects/aseer/showcases/design_basis_rev02.ps1` (code snapshots in Appendix A, licensed SBC
  pages never committed).
