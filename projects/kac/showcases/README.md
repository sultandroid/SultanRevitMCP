# KAC showcases: zone model, set-out and steel

King Abdullah Center (KAHF PME), ground floor: 17 showcases in 8 types (A-H), modelled through SultanRevitMCP into
`KAHF-PME-SIC-ID-Showcases_Setwork_Model.rvt`. Each unit is 4 families: Showcase fit-out, Setwork fit-out,
SC-Steel, SW-Steel. Everything is generated from the design boxes; nothing is drawn by hand.

Run every script from this folder with Revit open and the bridge on port 48884 (`rpc.mjs`).

## Pipeline

| Step | Script | What it does |
|---|---|---|
| Design geometry | `geom.mjs` (`fam.json`, `parts.json`) | Design bodies and glass per type, read from the LOD 200 design families |
| Split | `split2.mjs` | Showcase (glazed case: plinth, glass zone, head) vs setwork (end bays, piers, bulkhead, column cladding), then the box clean-up rules below |
| Zones | `zones.mjs` | Fit-out boards and steel from the zone boxes (`buildType(key)`) |
| Checks | `clash.mjs`, `fitclash.mjs` | Every solid as an oriented box; triangles exact; any penetration over 1 mm is a clash. Target 0 |
| Members | `study.mjs` | Smallest standard tube per role (AISC 360-16 LRFD, Aseer design basis Rev 02) |
| Build | `buildz2.mjs [A-H]` | Builds the 4 families per type, places them at the LOD 200 location + `mv.json`, deletes the old copies |
| Set-out | `sym.mjs`, `setout2.mjs`, `applymoves.mjs` | Measures fronts and centres, computes the set-out moves, moves the instances |
| Plan | `plandata.mjs`, `drawplan.ps1` | Clean coloured plan with grids and set-out centrelines (no shadows) |
| Views | `boxes2.mjs`, `look.mjs`, `lookwalls.mjs`, `labels.ps1` | Coloured 3D views (showcase blue, setwork grey) and labelled pictures |

## Zone rules (wall module D = 559)

- Depth: 0-18 glass / skin, 0-100 pull-and-slide track zone (bottom 640-720, top guide 2887-2937),
  100-150 front steel line, display to 447, lining, 459-541 back band (SHS 80 wall tubes), 541-559 back skin.
- Height: kick 0-60 (18 board set back 40), plinth steel, deck 720, glass zone 720-2887, head box 2887-3087,
  20 mm shadow gap, bulkhead above.
- Every wall case: glass zone 458 deep + 100 mm back band (added where the design left it out).
- Box clean-up: overlaps cut back (setwork gives way to showcase, plan cuts first), slivers under 30 mm dropped,
  slots under 30 mm closed, setwork grows to the face line of a neighbour (400 mm, bulkheads 700 mm),
  flush pieces joined, glass bands lined up with their plinth.
- Each case is one unit: a case end hidden behind another case stops at that case's front.
- Dead corners (behind two crossing case fronts) carry no setwork.
- Setwork within 30 mm of a case front is set on the front line.
- Skirting: every face you can see stands on the set-back kick; at open ends the steel stays 63 mm in.

## Set-out (17 Dec 2026)

- Hall SC-01 to SC-08: centre (-9740.5, -14322). Fronts flush with the partition faces, rows mirrored about
  the long axis, SC-01/04, SC-02/03, SC-05/06 centric, tables SC-07/08 mirrored on the cross axis.
- Lobby SC-09/10 mirrored on x = 5766 (already exact), fronts flush with the angled walls.
- SC-11/12 one front line, mirrored between the return walls (x = 18500).
- SC-13/14 centred in their niches (niches 1173 / 1201 mm are narrower than the 1218 mm case: RFI).
- SC-17 centred in its alcove (230 mm each side), back off the wall.
- Architecture to coordinate: hall partitions and lobby walls run through the cases (cut back at each case);
  bottom-right hall partition 75 mm and bottom middle partition 133 mm off their mirror lines.

## Opening

Pull-and-slide on all wall cases (panes pull out 30 mm, slide on a full-length track, park over the next pane),
made by Samaya Factory; tables keep a lifting hood. Deck front rail with 2 parked panes: SHS 50x50x3, 0.85 (S).
Prototype one 1400 mm pane before the zones are frozen.
