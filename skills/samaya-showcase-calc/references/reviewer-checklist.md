# Reviewer checklist: showcase and furniture-frame calculations

Source: CG (Gaby El-Khoury) structural review of the Aseer sample report 11.03_SC_01 Rev 0, 25 and 28 Nov 2026,
and the structural engineer's sign-off conditions (Ahmed Gad, 29 Nov 2026). Every item below was a real comment.
Check a report against this list before it leaves the office. The project answer is the Aseer showcase design basis
Rev 01 (`Subcontractors/05_Showcases_Contractor/06_Correspondence/20261129_..._Design_Basis_Rev01.docx`).

## Faults the reviewer found (never repeat)

| # | Fault in Rev 0 | Rule |
|---|---|---|
| 1 | Summary said "every check passes" while welds were at 147 % and a bar at 109 % | The summary is generated from the check tables. Any ratio above 1.00 is FAILS and the design changes before issue. |
| 2 | 2 mm fillet welds on 2 mm SHS | Fillet size not below AISC 360-10 Table J2.4 (3 mm for parts up to 6 mm). |
| 3 | Table 1.1 listed "2 x M16 anchors PASS" while the model stood on pinned levellers with no anchors | One support arrangement per report, the same in summary, model and drawings. |
| 4 | f'c = 20.7 MPa called "lowest core result" before any core was taken | Never state a concrete strength without the test report. Give anchor demands and steel checks only until cores are issued. |
| 5 | SDS = 0.50 g "taken for the site" | Seismic values come from the project geotechnical report and the code tables, with each step shown (Fa, Fv, SMS, SDS, SD1, SDC). |
| 6 | "Ip = 1.25 if Category III" | 1.25 is the building factor Ie. Component Ip is only 1.0 or 1.5 (SBC 301 / ASCE 7 Section 13.1.3). State both and say which applies. |
| 7 | Code editions AISC 360-16 / ACI 318-19 / ASCE 7-16 on an SBC 2018 contract | Use the editions the contract code adopts (SBC 2018: AISC 360-10, ACI 318-14) unless the contract names others. |
| 8 | Glass weighed as "glass + 8 % frame and fittings" plus an allowance | Weigh and place every component: backboards and fabric, solid-surface plinths, mounts, equipment. No percentage allowances. |
| 9 | Glass applied as weight on the member axis | Apply glass at its centre line; model the offset torque and moment on members and connections. |
| 10 | Torsion diagram shown, no torsion check | Check members for combined torsion (AISC 360-10 H3) and connections for the eccentric forces. |
| 11 | Glass "checked in a glazing calculation issued with this report" that did not exist | Glass thickness, stress, deflection, edge support, fixings and glass-to-frame connection are in the report or in a named, issued companion. |
| 12 | Plan size 2420 x 820 quoted without saying it was the frame centreline | Give the drawing number and revision, the overall size and the centreline size, and which sets each span. |

## What every report states (design basis Section 2)

1. Drawings used with revisions; overall and centreline sizes.
2. Weight and point of application of every component; load path of every plinth or pedestal (on the deck, or independent with no contact).
3. Support and anchorage arrangement (levellers = pinned, compression only, no uplift in any combination; or anchored plates as detailed).
4. Member, weld, bolt, leveller and anchor ratios, including torsion and eccentricity.
5. Glass design.
6. Deflection (deck span/360, head span/500, service D + L), stability (overturning and sliding FS 1.5, permanent weight only, friction 0.3 only where the detail justifies it), vibration (first frequency above 2.9 Hz), thermal movement.
7. Reaction table per support: FZ service max; FZ ULS max/min; FX, FY ULS; moments at fixed or anchored bases; foot size and bearing pressure; loaded case weight; position on the building grid.
8. A point-by-point response matrix to the reviewer comments.

## Seismic for low-hazard sites (worked, Aseer)

Site C, Ss = 0.105, S1 = 0.032 -> Fa 1.2, Fv 1.7 -> SMS 0.126, SM1 0.054 -> SDS 0.084, SD1 0.036 -> SDC A.
SDC A needs only Section 1.4 (Section 11.7); the project still checks Chapter 13: cabinets over 1.8 m ap 1.0, Rp 2.5,
overstrength 2.5, Ip 1.0, Fp not less than 0.3 SDS Ip Wp = 0.025 Wp, Ev = 0.2 SDS D. Visitor and maintenance loads
then usually govern the frame. Have the structural engineer confirm these values before they enter a report.

## Sample run to Rev 01 (11.03_SC_01, Type 6b, 29 Nov 2026)

Robot model 79 nodes, 144 bars SHS 40x40x3, 8 pinned feet; equilibrium closed in every case. Members 0.18, welds 0.24,
deflection tiny, no uplift, 26 Hz. But overturning across the depth under the 1.9 kN visitor push is FS 1.45 (< 1.5):
Rev 1 showed 1.62 only because its steel x 1.30 and glass + 8 % allowances added weight. Lesson: stability is the check
that allowances hide; once loads are itemised, re-check it first. The arm is set by the foot line (feet 155 to 208 mm
inside the faces), so the fix is wider foot lines or anchors, not heavier steel.

## Answering a reviewer

Split the comments the way the reviewer asks: design-basis items to close now, and detailed verifications for the
formal submission. Before writing new work, check which comments the report already answers (deflection table,
reaction table, support statement, pedestal statement) and point to the section instead of redoing it.

## Sample report to Rev 01 (12.04_SC_01, Type 4-A, 29 Nov 2026)

`projects/aseer/showcases/t4a_model.mjs` -> `robot_showcase.ps1` -> `showcase_checks.mjs` -> `showcase_figures.mjs` ->
`t4a_note.mjs` (spec built from the checks, so the summary cannot disagree) -> `build_calc_note.mjs`. Lessons:
- GBH quote the frame *outside* the tubes (1384 x 780); the analysis uses centrelines (1344 x 740). Rev 1 mixed them.
- Take the steel mass from GBH's model (170.3 kg) and apply what is not modelled as weight; never a factor.
- 500 kg payload (4-A) on a 4 mm top plate governs at 0.82: state a minimum payload base (400 x 400) or a spreader.
- On levellers alone the case tips (FS 1.23) and slides (1.40): the floor fixings are structural. Model feet both ways
  and report fixing tension/shear (0.9D + 1.6L uplift combos, seismic x 2.5), no concrete capacity until cores.
- Welds on 2 mm tubes: 3 mm fillet (J2.4); check the wall at the toe for normal stress against 0.9 Fy t (J4-1) and
  shear against 0.6 Fy t (J4-3). Comparing bending stress with the shear capacity alone wrongly gave 1.09.
- Robot's box section is heavier than EN 10219 (320 vs 294 mm2): fine for strength, but remove the excess before
  the stability check.
- Hidden Word hung on Documents.Open; `docx_to_pdf.ps1` now runs Word visibly with a plain Open.

## Design Basis Rev 02 (review meeting, 29 Nov 2026)

- Payloads by two load categories only: S 250 kg and L 500 kg, one category per type (so one frame per type).
  A type is L if any of its cases holds more than 250 kg. Check the object schedule per case: in Rev V3 only
  12.04_SC_03 (OB237 stone, 413.5 kg, an 800 x 800 case) needs L, so all of Type 4 is L.
- The CG object schedule writes decimals with commas ("72,5kg", "5,22kg"): parse the comma, or 72.5 kg reads as 725.
- Reviewer positions: Ip 1.5 for showcases (code gives 1.0; adopted, Fp min 0.038 Wp at or below grade);
  deflection span/480, span/500 for glass, door and hood supports; glass 80-85 mm outside 50 x 50 frames
  modelled; plinths load the bottom deck; all showcases anchored, fixity as the detail acts; FX..MZ at every support.
- Existing concrete: assessment R01 (35 MPa design, rebound 25.9-62.1 MPa) and ACES cores (29.0-40.1 MPa basement,
  30.5 MPa lower ground). Anchors use f'c 25 MPa until stage 2 cores. 20.7 MPa has no source.
- Word COM: never add a paragraph after one that a table follows (Next() lands inside the table, and CopyTable's
  fallback then overwrote another table). Insert after the heading instead; at the end of the document use
  Content.InsertParagraphAfter and Paragraphs.Last. A plain Open + ExportAsFixedFormat in visible Word exported
  the review PDF when docx_to_pdf.ps1 hung again. pdf_pages.ps1 -Pages through powershell -File reads "2,4,7"
  as one number; call it with -Command.
- The user wants the basis short and plain, with every change from the review comments highlighted yellow (4 pages, no separate comment table). In a script, never name a variable like a parameter ($src is $Src: PowerShell names ignore case and the string type converts the COM object).
- Code snapshots: SBC 301-AR-18 (in .claude uploads), SBC 306-CR and 304-CR (Aseer 04_Docs/.../02_SBC) render with tools/pdf_pages.ps1 and go in Appendix A, referenced [A1]..[A12]. The AR edition sends equations and tables to SBC 301-CR-18, which we do not have. SBC 301 11.7: SDC A needs only Section 1.5 and exempts nonstructural components, so showcase seismic checks are a project rule. Never commit the code images (licensed).

## Review of 12.04_SC_01 Rev 3 (Code C, 41 comments) -> Rev 04
- Put the payload on the rims too (front rim and end rim mid-spans), not only on the deck: with 500 kg on the rim the SHS 40x40x2 rim and its joints failed (1.10 member, 1.56 joint K3). Rev 04: SHS 40x40x3 throughout (same outside size), all OK.
- Check the deck plate deflection, not only its strength: the 4 mm plate deflected 4.77 mm one-way (1.62 mm two-way) against L/480 = 0.70 mm. 6 mm plate, four edges: 0.48 mm.
- Check welded HSS joints to AISC K2/K3 (beta = 1.0: branch local yielding, sidewall yielding, K3-13), not just the fillet weld.
- Report absolute and rim-relative-to-posts displacements, Rayleigh frequency per configuration (empty, loaded, hood raised -> unit stiffness), B2, posts at K = 2, 0.93 t sensitivity, Robot box I scaling, full combination list, reaction envelope with concurrent values.
- Never give a Robot load case a number already used by a combination (20-23 collided with SLS combos 20-24 and silently mixed results).

## Location on the grids (user, 30 Nov 2026)
- Every showcase report locates the case on the building grids: key plan (tools/robot/showcase_keyplan.mjs) and a setting-out table of the centre and every fixing from two grids, so the building structural engineer can place each fixing on the slab drawings.
- Read the position from the NRS layout DWG (AutoCAD core console DXFOUT, then the block insertion and rotation). The block insertion point is NOT the case centre: take the centre of the block outline (Type 4-A: 108 mm off). Model meta.location holds grids, centre, rotation.

## Fixings and lifting hoods (user, 30 Nov 2026)
- The anchor system stays the contractor's (Aseer: Hilti HIT-HY 200-A V3 + HAS-U, ETA-19/0601), but its size, grade, hef, edge distance, spacing and bracket are set by our calculation and written as a binding specification table for the drawings and the site. Drilling, cleaning, curing and torque follow the Hilti instructions (MPII); do not invent product setting values.
- Lifting hoods: closed and locked on display (visitor loads with the hood closed); opened only by trained staff with the area closed; check self-weight and uneven sharing during travel and fully open. The 0.5 kN open-hood push stays unless the responsible engineer records its removal before the basis is approved. Write it briefly, no emphasis.
- Report text: short engineer's sentences, numbers first, one idea per sentence. Calc cover: the issuer's logo only (GBH), project name, client name as text; no party, client or software logos (user, 30 Nov 2026).
