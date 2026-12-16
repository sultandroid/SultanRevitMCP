# KAC showcase steel study

King Abdullah Center, 015.rvt, 17 showcases in 8 types. Samaya Factory technical office, 16 Dec 2026. Study level: hand checks per member role, to be confirmed by the analytical model before fabrication.

## Design basis (Aseer Rev 02 adopted, KAC object schedule to confirm)

| Item | Value |
|---|---|
| Payload category | S 250 kg per case (L 500 kg checked as sensitivity) |
| Payload placing | spread on the deck, and as a point on the front rim at mid-span |
| Visitor push | 1.9 kN horizontal at +1100 |
| Maintenance | 1.0 kN vertical on the head and bulkhead |
| Glass | 12 mm laminated, 0.30 kN/m2 |
| Cladding | 18 mm MDF, 0.135 kN/m2; fabric 0.05 kN/m2 |
| Deflection | frame and deck L/480; members carrying glass L/500 |
| Steel | S235, EN 10219 cold-formed hollow sections, wall 3 mm minimum (3 mm fillet welds) |
| Code | SBC 301 loads, SBC 306 / AISC 360-16 LRFD; combinations 1.4D, 1.2D + 1.6L; KL/r 200 max |

## Spans taken from the model

| Member | Span |
|---|---|
| Case posts and deck supports | 1000 max |
| Setwork wall tubes | 1500 max apart, 4321 high (floor to top) |
| Glass zone | +720 to +2887, depth 459 |
| Case head | +2887 to +3087 |
| Space behind the glass for steel | 82 mm |

## Results: lightest market tube that passes (S 250 kg)

Sections from the Saudi market list only: SHS 20 to 150 and RHS 40x20 to 150x100, wall 3 mm minimum. No SHS 70 or RHS 60x30 (not stocked).

| Scope | Member | Section | Util | M / phiMn (kNm) | Defl / limit (mm) | KL/r |
|---|---|---|---|---|---|---|
| SC | Deck front rail (carries the front glass) | SHS 50x50x3 | 0.74 | 1.09 / 1.99 | 1.5 / 2.0 |  |
| SC | Deck middle / back rails and deck ties | RHS 50x25x4 | 0.90 | 0.99 / 1.51 | 1.9 / 2.1 |  |
| SC | Case frame: base rails, plinth posts, back posts, head rails, back-panel rails | SHS 40x40x4 | 0.94 | 0.87 / 1.48 | 1.9 / 2.1 | 148 |
| SC | Head rail over the glass (restrains the glass top) | SHS 40x40x3 | 0.65 | 0.41 / 1.21 | 1.0 / 2.0 |  |
| SC | Case end posts and head back rail | RHS 40x20x3 | 0.91 | 0.41 / 0.74 | 1.9 / 2.1 |  |
| SW | Setwork wall tube (floor to top, top fixed to the building) | RHS 120x60x3 | 0.86 | 2.49 / 8.29 | 4.6 / 9.0 | 172 |
| SW | Setwork wall tube, top fixed, push shared by 2 tubes | SHS 80x80x3 | 0.69 | 1.25 / 5.45 | 5.0 / 9.0 | 138 |
| SW | Setwork wall tube, if the top can not be fixed (free cantilever) | SHS 120x120x3 | 0.91 | 3.34 / 12.74 | 6.9 / 28.8 | 182 |
| SW | Bulkhead rails, posts and end-bay rings | RHS 50x25x4 | 0.92 | 0.65 / 1.51 | 2.9 / 3.1 |  |

## L 500 kg sensitivity

| Member | Section needed |
|---|---|
| Deck front rail (carries the front glass) | SHS 60x60x3 (0.76) |
| Deck middle / back rails and deck ties | RHS 60x40x3 (0.93) |
| Case frame: base rails, plinth posts, back posts, head rails, back-panel rails | SHS 50x50x3 (0.83) |
| Head rail over the glass (restrains the glass top) | SHS 40x40x3 (0.65) |
| Case end posts and head back rail | RHS 40x20x3 (0.91) |
| Setwork wall tube (floor to top, top fixed to the building) | RHS 120x60x3 (0.86) |
| Setwork wall tube, top fixed, push shared by 2 tubes | SHS 80x80x3 (0.69) |
| Setwork wall tube, if the top can not be fixed (free cantilever) | SHS 120x120x3 (0.91) |
| Bulkhead rails, posts and end-bay rings | RHS 50x25x4 (0.92) |

## Adopted sizes (utilisation at S 250 kg)

| Member | Before | Util | Adopted | Util |
|---|---|---|---|---|
| Deck front rail (carries the front glass) | SHS 40x40x4 | 1.30 | **SHS 50x50x3** | 0.74 |
| Deck middle / back rails and deck ties | SHS 40x40x4 | 1.07 | **SHS 50x50x3** | 0.61 |
| Case frame: base rails, plinth posts, back posts, head rails, back-panel rails | SHS 40x40x4 | 0.94 | **SHS 50x50x3** | 0.56 |
| Head rail over the glass (restrains the glass top) | RHS 60x30x4 | not on market list | **SHS 50x50x3** | 0.40 |
| Case end posts and head back rail | RHS 100x50x4 | 0.06 | **SHS 50x50x3** | 0.24 |
| Setwork wall tube, top fixed, push shared by 2 tubes | SHS 80x80x3 | 0.69 | **SHS 80x80x3** | 0.69 |
| Bulkhead rails, posts and end-bay rings | SHS 40x40x4 | 1.09 | **SHS 50x50x3** | 0.62 |

## Zoning: every part has its own box (16 Dec 2026)

The case and the setwork are built from the same boxes, so nothing shares a space. Wall module, depth from the front face and height from the floor (mm):

| Depth band | Use | Height band | Use |
|---|---|---|---|
| 0-18 | glass 12 / cladding skin 18 | 0-60 | kick: board 18 recessed 40 (40-58); feet and base rails behind it |
| 18-68 | front steel line: bottom rail, front posts, deck front rail, head rail | 60-110 | front bottom rail on top of the kick |
| 68-447 | display, no steel | 110-670 | plinth steel (posts, ties) |
| 447-459 | fabric lining 12 | 670-720 | deck rails (front, middle, back) |
| 459-541 | back steel band: SHS 80 wall tubes (461-541) | 720-738 | deck board 18 |
| 541-559 | back skin 18 | 720-2887 | glass zone: only the wall tubes in the back band |
| | | 2887-3087 | case head box: head rail, head top rails under the 18 skin line |
| | | 3087-3107 | 20 mm shadow gap between the showcase head and the setwork above |
| | | 3107-top | bulkhead / column cladding (setwork): bottom board 18, then bulkhead steel; only under bodies that rise above the head |

Rules that keep the boxes clear:

1. No steel inside the glass zone: the case end posts were removed; the head box hangs on the wall tubes with cantilever ties.
2. Wall tubes stand in the back band, per segment (end bay / case), clear of the skins at the cuts, and stop under whatever is above them.
3. Tube plates 200x80x10 stay inside the tube band and the segment.
4. Base rails and levelling pads sit behind the kick board; the front bottom rail sits on top of the kick.
5. No internal top skins between stacked boxes; a top skin only where nothing sits on the box.
6. At angled corners (SC-01 to SC-04, SC-17) each module keeps to its free length; piers and solid bays use their longest free run.
7. Fit-out overlaps are resolved in priority: glass, deck, glazing channel, lining, LED, case skins, setwork skins, kick boards.
8. Showcase and setwork never touch at the head: a 20 mm shadow gap. The case head has its own top board and the bulkhead its own bottom board; both stop at the wall-tube band, so the tubes run on up through the gap and carry the bulkhead.
9. Cut slivers under 30 mm (left from cutting the design bodies at the module ends) are dropped.
10. At the angled corner (SC-01 / SC-02) the 45° design corner pier is removed and the V behind the two case ends is left open; each case closes with its own end panel (user, 16 Dec 2026).
11. Wall tubes stay 38 mm in from the module ends, clear of the glass-zone end panels.
12. Design boxes are cleaned before any panel or steel is made: where two boxes overlap, the setwork box is cut back to the showcase face (of two alike, the smaller one), plan cuts first so posts keep their full height; slots under 30 mm left by a cut are closed by stretching the setwork box. On SC-17 (U590) this cut the two back corner posts back to the back case ends and closed the 12 mm slots at the side arms.
13. Alignment: a setwork box grows (up to 400 mm, bulkheads up to 700 mm) to the face line of a box it touches when the space is free; setwork pieces that sit flush on each other (within 30 mm) join into one box; glass-zone bands are cut back to line up with the plinth they stand on. SC-17: each outer corner is now one post, floor to case head, flush with the back case and the arm; the bulkhead runs over the corner.
14. Corner posts stop at the case head; the bulkhead above runs over them with the same 20 mm shadow line.
16. Each case is one unit: where a case end sits behind another case (its front looks straight into that case), the whole case stack (plinth, glass, head) stops at that case's front line. SC-17: the back cases stop at the arm fronts and the arms start at the back-case front, a clean L at each inside corner.
17. Dead corners are removed: setwork that sits behind two crossing case fronts is not seen from any case. SC-17: both outer corner posts and the bulkhead over them are gone.
18. Front line: setwork beside or over a case that is off the case front by less than 30 mm is set on the front line (SC-01/02 column cladding was 19 mm proud). The glass face stands 10 mm (wall cases) to 20–29 mm (SC-01 to SC-04) in front of the plinth, as in the design.
19. Same depth on every wall case: the glass zone is 458 mm from the front and a 100 mm back band closes it; where the design left the band out (SC-17 left arm, glass 552 mm deep) it is added, so both arm ends read the same.
20. Opening: pull-and-slide on all wall cases, made by Samaya Factory (panes pull out 30 mm and slide on a full-length track; tables keep a lifting hood). A 100 mm front zone is kept clear for it: track 640-720 and top guide 2887-2937, 0-100 from the front. The deck front rail, front plinth posts, head rail and head posts move back to 100-150.
21. Deck front rail with two panes parked over each other at mid-span (2 x 0.87 kN, 130 mm in front of the rail centre): SHS 50x50x3, 0.85 for S 250 kg (bending + torsion), deflection 0.9 / 2.0 mm; SHS 60x60x3, 0.90 for L 500 kg.
22. Set-out (17 Dec 2026): hall fronts flush with the partition faces, mirrored and centric about (-9740.5, -14322); lobby mirrored on x = 5766; SC-11/12 on one front line between their return walls; SC-13/14 centred in niches 45 / 17 mm narrower than the case (RFI); SC-17 centred in its alcove.
15. Skirting is the same everywhere: every face you can see (fronts and open ends) stands on an 18 mm kick board set back 40 mm, 60 mm high; faces against a neighbour or the wall run to the floor. At open ends all steel stays 63 mm in from the end, clear of the side kick.

## Clash check result

Every solid is checked against every other as an oriented box (penetration over 1 mm is a clash):

| Check | First run | Final |
|---|---|---|
| Steel against fit-out and steel against steel | 721 | **0** |
| Fit-out against fit-out | 211 | **0** |
| After the 20 mm head gap (new boards against the wall tubes and bulkhead rails) | 52 | **0** |
| After the corner infill (tubes moved into the freed corner, triangle on the case ends) | 4 + 3 | **0** |

## Decisions

1. **One section for the whole case: SHS 50x50x3.** The deck front rail governs (front glass + payload on the rim): 0.74. One size keeps the cut list and the welding simple.
2. **Setwork wall tubes SHS 80x80x3, fixed at the top and the bottom.** The push is shared by at least 2 tubes through the case rails: 0.69. One tube alone: 1.11; free cantilever: 1.38, so the top fixing and the sharing are both structural. SHS 70 is not on the market (user, 16 Dec 2026).
3. **The case hangs on the setwork.** The 82 mm behind the glass takes the 80 mm wall tube only (2 mm clear of the glass zone). The case has its own front posts and levelling feet; its back rails at base, deck and head bolt to the tubes with 6 mm cleats (user decision, 16 Dec 2026).
4. **Bulkhead, end bays and blocks SHS 50x50x3**; end-bay posts and posts of tall blocks SHS 80x80x3.
5. **For L 500 kg cases** the deck front rail goes to SHS 60x60x3 and the deck rails to RHS 60x40x3. Confirm with the object schedule.

## Open items

- Columns on SC-01 to SC-04 (3.9 m above the case) still bear on the case head; they need setwork posts to the floor.
- Top fixing of the wall tubes to the building (soffit or wall) to be confirmed on site.
- Joint checks (AISC K2/K3), welds, anchors, overturning and frequency: in the analytical model, as on Aseer.
