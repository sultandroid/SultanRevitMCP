---
name: revit-iso128-drawings
description: >-
  Mandatory ISO 128, ISO 129-1, ISO 3098, ISO 4157, ISO 5455, ISO 6433, ISO 7200,
  ISO 7010, ISO 14617, and IEC 60617 technical drawing, annotation, tagging, and
  plan symbol standard for all Revit sheets (plans, RCPs, enlarged hall plans,
  general building sections, detail sections, elevations, and joinery shop
  drawings). Always load and follow before creating, formatting, dimensioning,
  annotating, tagging, or auditing any Revit drawing sheet.
---

# Revit Technical Drawing Standard (ISO 128 / ISO 129-1 / ISO 5455)

Apply these rules **strictly and unconditionally** to every Revit drawing sheet (GA plans, enlarged interior plans, general building sections `A-301`/`A-302`, hall detail sections `ID-601`/`ID-602`, and joinery shop drawings `ID-701`–`ID-703`).

---

## 1. Visual Display — Pure ISO 128 Hidden Line (NEVER Color Shading)
- **Always use `set_view_display(view_id=..., style="HLR")` (Hidden Line)** on every technical drawing sheet view.
- **Never add shaded color fills or `ShadingWithEdges`** to technical construction drawings.
- Use **ISO 128 line weights and division-coded vector linework only** (`set_element_overrides` with `line_color` and `line_weight`, zero solid surface color fills) on a clean white background:
  - **Div. 05 — Structural Steel (`Structural Columns`, `Structural Framing`):** Crimson linework (`RGB 195, 30, 30`) on enlarged plans; **Halftone** for existing tent structure on building sections.
  - **Div. 06 — Architectural Woodwork / Setworks (`Casework`):** Timber Brown (`RGB 145, 75, 20`, weight 3).
  - **Div. 08 — Doors & Glazed Openings (`Doors`):** Deep Teal (`RGB 0, 145, 150`, weight 4).
  - **Div. 09 — Partitions (`Walls`):** Dark Charcoal (`RGB 40, 45, 55`, weight 4) with ISO diagonal cut hatch; **Floors:** Halftone subtle hatch only (zero solid grey fill).
  - **Div. 12 — Exhibition Furniture & Loose Items (`Furniture`, `Furniture Systems`, `Planting`, loose movable FF&E):** Burnt Orange (`RGB 215, 90, 20`, weight 3) on plans; loose/movable staff chairs always **Halftone** (`halftone: true`). **In ALL Section Views (`Section`):** EVERY furniture element and loose item MUST ALWAYS be overridden to **Halftone (`halftone: true`), Dashed Outline Only (`line_pattern: "Dash"`, `line_weight: 1`, `hide_patterns: true`, `surface_transparency: 100`)** via `set_element_overrides`, so movable furniture never fills with heavy ink or blocks architectural wall finishes, dados, or joinery behind it (exception: dedicated furniture fabrication elevations like `ID-702B/D` where the furniture piece itself is the subject).
  - **Div. 26 — Electrical (`Electrical Fixtures`):** Magenta (`RGB 175, 20, 185`).
  - **Div. 26 — Lighting Fixtures (`Lighting Fixtures`):** **ALWAYS Halftone (`halftone: true`) AND 50% Surface Transparency (`transparency: 50`)** across every plan, reflected ceiling plan (RCP), section, elevation, and 3D view (`set_view_overrides(view_id=..., categories=["Lighting Fixtures"], halftone=True, transparency=50)`), so chandeliers, pendants, tracks, downlights, uplights, and concealed LED housings never obscure or overpower the architectural walls, ceilings, or setworks behind them.
  - **BIM Tag & Annotation Color Standard (Distinct from Black Geometry & ISO Blue Dimensions):**
    - **Keynotes, Leaders & Wall Tags:** Deep Architectural Crimson (`RGB 165, 30, 35`) — pops cleanly off black linework and contrasts with ISO Blue (`RGB 0, 90, 195`) dimensions.
    - **Room / Hall Identifiers & Door Tags:** Deep Architectural Teal (`RGB 0, 110, 125`).
    - **Finish & Material Tags:** Deep Architectural Green (`RGB 20, 115, 65`).
  - **NEVER Write Graphic Display Settings in Tags or Notes:** Never include `"HALFTONE"`, `"50% TRANSP."`, or `"SHOWN HALFTONE"` inside drawing tags, keynotes, or sheet notes — tags must state only real BIM marks, specifications, dimensions, datums, and discipline ownership.

---

## 2. Dimensions — ISO 129-1 Technical Blue & Grid-Referenced Set-Out
- **All dimensions must be ISO Technical Blue (`RGB 0, 90, 195` → Revit COLORREF integer `12802560`)** set on the Linear Dimension Style (`Color` type parameter).
- **Outside Hierarchical Chains (ISO 129-1):**
  - Place parallel chains strictly **outside** the building/room envelope with uniform spacing (`≥ 10 mm` paper spacing).
  - Order strictly from innermost to outermost: **Tier 1** (wall thicknesses & openings) → **Tier 2** (structural grid-to-grid bays) → **Tier 3** (overall building/room dimension).
  - Never allow dimension lines or witness ticks to cross dimension text.
- **Interior Arrangement Dimensions (Plans):**
  - Dimension all furniture and setworks arrangements **strictly relative to Structural Grids (`1`, `2`, `A`, `B`, ...)** rather than finish wall faces, so site engineers can set out directly from primary grid chalk lines.

---

## 3. Sections & Elevations Standard (`A-301`, `A-302`, `ID-601`, `ID-602`, etc.)
Apply all five requirements to every building and hall section sheet:

1. **Tent Structure in Halftone:**
   - Set `Roofs`, `Structural Framing`, and `Structural Columns` (and tent upright `Generic Models`) to **`halftone: true`** (`set_view_overrides`) so the existing Al Fares tent membrane and trusses recede cleanly behind the foreground exhibition architecture.
2. **Grids Extending Cleanly Over the Drawing:**
   - Never leave grid bubbles floating inside rooms or overlapping walls/ceilings.
   - Grid centerlines (`HKU ISO Grid Line`, dash/centerline pattern, thin weight 1) must extend continuously from below the ground slab cleanly **above the highest roof/tent peak**, terminating in crisp, aligned grid bubbles (`1..11`, `A..F`) clear of all structure.
3. **Outside Dimensions (ISO 129-1 Blue):**
   - **Top Outside:** Grid-to-grid chain (`5000 mm` bays) + overall building/hall span right beneath the extended grid bubbles.
   - **Left Outside:** Key vertical datum heights (e.g. `FFL ±0.000 → Ceiling +4500 → Soffit +8500 → Tent Peak +10725`) + overall height.
4. **Clean, Non-Overlapping Section Lines:**
   - Hide stray perpendicular detail/interior section callouts (`set_view_categories(hide=["Sections"])`) inside building sections so no unrelated section markers cut across rooms.
   - Keep section view titles clean and single-line (`set_viewport_no_title` + uniform ISO sheet header notes), never wrapping over grid lines or scale text.
5. **Non-Overflowing Level Annotations:**
   - Never allow Revit default `Levels` labels to dump across the middle of the drawing or overflow into adjacent viewports.
   - Place clean, well-spaced **ISO 128 elevation datum callouts strictly outside the right margin** of each section view (showing only key architectural/structural levels relevant to that section, with zero text overlap).

---

## 4. Scales, Legends, Tags & Title Block Governance (ISO 5455 / ISO 6433 / ISO 7200)
- **Balanced ISO 5455 Scales:** Choose the largest standard ISO scale (`1:10`, `1:20`, `1:25`, `1:50`, `1:100`) that fits cleanly inside the A1 drawing frame (`841 × 594 mm`) with legends and zero overlap. Always populate the Title Block `SCALE` box (e.g. `1 : 25 (A1)`, `1 : 100 (A1)`).
- **Mandatory Project Title Block (`title_block_type_id: 505179`):** Always create and maintain sheets using the project's full right-sidebar ISO A1 Title Block (`505179` — Moqtana client header, `NOTES/STANDARDS`, `KEY PLAN` slot at `{x: 761, y: 294}`, `REVISIONS`, `PROJECT`, `DRAWING TITLE`, `DRAWING NO.`, `REV`, `SCALE`, `DATE`, `DRAWN BY / CHECKED BY / APPROVED BY`). **Never** create sheets with the bare bottom-strip `462583` (`HKU A1 Exhibition`) or default Autodesk `4428` title block.
- **Enlarged Hall Plans:** Crop strictly to the target hall only; include native BIM tags (`Door Tags`, `Room Tags`, `Wall Tags`), clean callout tags for all setworks/furniture, and a **compact, monochrome ISO 128 Legend Table** (`1:1` Drafting View).
- **Zero Unapproved Branding:** Never include `"Samaya"`, `"Samaya Factory"`, `"samaya-factory.com"`, or `"-SF-"` originator codes in title blocks, footers, notes, or sheet text. Use neutral project document numbering (`HKU-MUS-ZZ-GF-DR-...`) and `"Do not scale. Check all dimensions on site."`.
- **Mandatory Visual QA:** Always run `export_view_image` on every modified sheet and inspect with `read_file` before saving to verify zero text overlaps, zero color shading, crisp blue dimensions, halftone tent structure, and clean non-overflowing level/grid annotations.

---

## 5. Legend & Schedule Tables — Compact Monochrome ISO 128 (ZERO Color Fills)
All legend tables (Materials & Finishes, CSI Division Key, Items & Setworks Schedules) MUST strictly follow **ISO 128 / ISO 3098 / ISO 7200 plain monochrome tabular drafting**:
- **Zero Color Fills or Swatches:** Never use solid color header banners (no navy/blue/grey filled header bars) and never draw colored swatch rectangles inside legend tables. Every table must be **pure black linework and black text on a clean white background**.
- **ISO 128 Line Hierarchy:**
  - Outer perimeter frame & header separator rule: continuous thick black line (`HKU ISO Table Outer`, weight `4`, `RGB 20,20,20`).
  - Internal column & row gridlines: continuous thin black/charcoal line (`HKU ISO Table Grid`, weight `1`, `RGB 45,45,45`).
- **Maximum Compactness & Human Engineer Writing (ISO 3098):**
  - **Write Like a Real Architectural / Site Engineer — Zero Fluff:** Never write verbose AI-style essays, stacked parentheticals, marketing adjectives, or redundant clauses inside tables, legends, notes, or view titles. Keep every table cell to **3–8 direct plain words**, strictly 1 line per row (`CODE | FINISH | LOCATION` or `ITEM | SPEC | LOCATION`).
  - Keep legend tables **as compact as possible** so they never crowd the drawing zone:
    - Table width: **`170–280 mm`** maximum (paper mm at `1:1`; `170–186 mm` for sidebar legends).
    - Header row height: **`6.0–7.0 mm`** (`1.8–2.0 mm` uppercase black text).
    - Data row height: **`5.0–6.5 mm`** (`1.5–1.6 mm` regular black text, crisp & legible at A1/A3).
  - Limit sheet general notes to **3–4 short numbered engineer lines** (dimensions, key interfaces, site verification only). Keep view titles short and direct (e.g. `1. ENLARGED PLAN | 1 : 10`, `2. FRONT ELEVATION | 1 : 10`, `6. FINISHES & NOTES`).
  - Combine Materials & Finishes + CSI Division Key into one stacked compact block tucked cleanly into an open grid cell or corner with ≥ `10 mm` clearance from all plans, dimensions, and borders.

---

## 6. Wall Stencil Paintings, Upper-Wall Gobo Projections & Lighting Fixtures — Always Halftone
All architectural wall stencil bands, upper-wall projected calligraphy/text, AND all lighting fixtures across every exhibition hall MUST ALWAYS be shown **Halftone** (with **50% surface transparency** on all `Lighting Fixtures`) and clearly distinguished by discipline:
1. **Lighting Fixtures Always Halftone + 50% Transparent:**
   - Apply `set_view_overrides(view_id=..., categories=["Lighting Fixtures"], halftone=True, transparency=50)` to **every** floor plan, enlarged hall plan, reflected ceiling plan (`RCP`), building/hall section, elevation, and 3D view — including chandeliers, pendants, linear tracks, downlights, in-ground uplights, and concealed LED channels — so lighting hardware remains legible without heavy black linework or opaque occlusion.
2. **Stencils & Gobo Projections Halftone Always (`halftone: true`):**
   - Apply `set_element_overrides(view_id=..., element_ids=[...], halftone=True)` on **every** geometric stencil frieze AND **every** upper-wall projected Arabic calligraphy element across **all** floor plans, enlarged hall plans, general building sections, hall detail sections, feature elevations, and fabricator elevation views so graphics and light projections never overpower solid architectural partitions, doors, arches, reliefs, or joinery.
3. **Strict Discipline Separation & Mandatory Sheet Annotations:**
   - **Geometric Wall Stencil Bands** (e.g., Reception lower geometric band `CW-FRZ-RC-01` at `+4,500..+5,300 mm`, Mountain `CW-FRZ-MO-01`, Introduction `IN-WP-01`, Queue/Passage/Hero Table `E14 WF05` friezes & gold fillets): annotate as **"STENCIL PAINTING — AS PER GRAPHIC DESIGN"** (render halftone graphically; never write "halftone" in the tag text).
   - **Upper-Wall Calligraphy / Words** (e.g., Reception upper Arabic calligraphy `LT-GBO-RC-01` at `+5,680..+6,815 mm` on N/E/S walls and any similar high-wall calligraphic words): **NOT** painted stencil — they are **Div. 26 Gobo Light Projections** cast from ceiling-mounted Gobo projectors onto matte water-based painted walls (`PT-WTR-RC-01`). Annotate on all hall plans, sections, elevations, and Reflected Ceiling Plans (`RCP`) as **"GOBO LIGHT PROJECTION — AS PER LIGHTING & GRAPHIC DESIGN (DIV. 26)"** (render halftone graphically; never write "halftone" in the tag text).

---

## 7. Sheet Organization, Viewport Balancing & Enlarged Plan Section-Line Hygiene
Always organize every sheet cleanly before issuing — never leave floating viewports, bloated crops, giant dead margins, or unrelated section markers cluttering a drawing:

1. **Balanced Viewport Stacking & Scale Optimization:**
   - Check `drawing_info` on every sheet (`841 × 594 mm` A1 frame, drawing zone `x = 20..690`, `y = 20..574`).
   - **Multi-Section Sheets (`A-301`, `A-302`, etc.):** Stack landscape building sections **vertically one above the other** (never cramped side-by-side when wide) so structural grids (`1..11` or `F..A`) align vertically dead-straight from top view to bottom view. Upgrade scale (`1:75` / `1:50` / `1:100`) to the largest clean scale that balances left/right/top/bottom margins with zero border or title-block collision, and update all view headers and the Title Block `SCALE` field to match.
   - **Portrait Detail Section Sheets (`ID-601`, `ID-602`, etc.):** Keep tall portrait sections side-by-side with aligned `FFL ±0.000` floor datums and uniform spacing.
2. **Enlarged Plan Section-Line Hygiene (`ID-501`, `ID-502`, etc.):**
   - **Hide ALL Unrelated Sections:** Never allow general building sections (`A-301`/`A-302`), joinery/counter detail cuts (`ID-701`), fabricator relief elevations (`ID-704`), or neighboring-hall sections to appear on an enlarged hall plan. Set `"Hide at scales coarser than"` (`= 20` on `1:10` detail sections) so detail cuts never pollute `1:25`+ plans.
   - **Eliminate Bloated Section Tails:** When native Revit hall sections (`ID-601`/`ID-602`) have wide crop boxes (to hold section dims/level labels) that project floating section heads meters outside the room on enlarged plans, hide raw `"Sections"` in the enlarged plan view (`set_view_categories(hide=["Sections"])`) without shrinking the section views' crops, and draw crisp, symmetrically paired **ISO 128-40 broken cutting-plane stubs, directional arrows, and reference callout boxes (`RC-AA / ID-601`, `RC-BB / ID-601`, `RC-CC / ID-602`, `RC-DD / ID-602`)** strictly **outside all blue dimension chains** on all 4 sides, aligned to the exact section cut planes and clear of grid bubbles, walls, furniture, and dimensions.
   - **Tighten Crop Box to the Target Room:** Always re-verify `drawing_info` after cleaning sections so the enlarged plan viewport shrinks cleanly around the target hall + dimensions + section callouts (`≥ 15 mm` gutter to right sidebar).
3. **Aligned Monochrome Sidebar (`186 mm` Standard Column):**
   - Stack the Compact Materials & CSI Legend, Items/Setworks Schedule, and Framed General Notes into one uniform-width (`186 mm`) right column **top-aligned** with the enlarged plan, with tight frame bottoms (no oversized empty boxes) and clean `10–15 mm` vertical spacing between blocks.
4. **Joinery & Detail Sheet Grid Organization (`ID-701`, `ID-702`, `ID-703`, etc.):**
   - **Strict Orthographic Grid Arrangement (`3×2` or `2×2`):** Organize all views on a clean, explicit sheet grid with subtle thin divider rules (`<Thin Lines>`) and horizontally/vertically aligned view headers. Stack Plan → Front Elevation → Rear Elevation directly along one orthographic vertical centerline in Column 1, and stack Detail Sections → Compact Single Legend/Spec Key in Column 2.
   - **Zero Viewport Crop Borders:** Always set **`Crop Region Visible = 0` (`No`)** on EVERY model viewport and Key Plan placed on a sheet so no ugly crop rectangles box the drawings.
   - **Compact Single Legend or Direct Tags:** Never use oversized full-width double legend strips at the bottom of detail sheets. Fit a single compact monochrome Materials & Spec Key neatly inside one grid cell, complemented by direct callout tags on the views.
    - **Explicit Key Plan Highlighting:** Never leave a blank generic building Key Plan on a detail or hall sheet. Always highlight the exact target room or setwork element footprint (e.g., bold crimson hatched box + pointer arrow + mark label `FF-RC-04`) directly inside the sheet's Key Plan view (`KP - ...`).
5. **Dedicated Sheet Required for EVERY Sculpture & Sculpted Relief (ID-704 Benchmark — Sections + Reference Grids):**
   - **Every** sculpture, freestanding sculptural feature, or sculpted wall relief (e.g. Reception `CW-RC-MRL-01` → `ID-704`, Mountain `CW-MO-MTN-01` → `ID-705`, Mountain reliefs `CW-MO-RLF-01` → `ID-706`, Introduction contour relief `CW-RLF-IN-01` → `ID-707`, Uhud terrain relief `FF-IN-01` → `ID-708`, Passage rock walls `P09-GR-001/002` → `ID-709`) **MUST have its own dedicated fabrication & setting-out sheet** on **`title_block_type_id: 505179`** following the **6-view `ID-704` benchmark**:
     - **Orthographic elevation(s)** at a readable ISO 5455 scale (`1:25` / `1:30`).
     - **Orthogonal live section cut(s)** (`S1-S1`, `S2-S2`, `S3-S3`) showing true relief depth/profile, structural backing/framing, floor/wall/ceiling interfaces, and max height/projection (`Hide at scales coarser than = 35` so detail cuts never pollute `1:40+` hall plans/sections).
     - **Dedicated `500 × 500 mm` dashed blue `HKU ISO Sculpture Ref Grid`** overlay with explicit coordinate labels (`M0..Mn`, `+0.500..+4.500`) **paired with extended structural building grids** (`HKU ISO Grid Line` + `[1]..[E]`), outside ISO 129-1 blue dimensions, and right-margin ISO 128 elevation datum ticks.
     - **Setting-Out Plan** (`1:40`/`1:50`) with structural grids, section cut markers (`S1-S1`/`S2-S2`/`S3-S3`), and grid-referenced blue set-out dimensions.
     - **Stacked `1:10` Monochrome Fabrication Interface Details** (`DraftingView` `1:1`, `135 × 205 mm` two-box frame) covering sub-frame anchors, shadow reveals, trims, and concealed LED coves — plus a **`1:500` highlighted Key Plan** at `{x: 761, y: 294}` inside the right sidebar.
     - **Halftone surrounding context** (adjacent walls/dados/stencils/tent/lighting halftone so the sculpture reads bold in foreground), full ISO 19650 `HKU Sheet Group` / `Sub-Group` / container ID metadata, and **zero cut-list tables**.

6. **Fabrication-Split Rule for Major Setworks (Panorama Stage benchmark `ID-506C` / `ID-506D`):**
   - When an element is fabricated by a separate trade (stage, platform, ramp system, mezzanine), never leave it as one detail on a shared hall/flooring sheet. Split it into its own sheets in the area tree (`<hall>C`, `<hall>D` …):
     - **Sheet C — Set-Out & Structure:** set-out plan dimensioned to grids (centre, diameter, ramp run/width, ramp positions), structural framing plan (cut above the chassis, steel in crimson), 3D isometric of the frame, and short fabrication notes (steel grade, coating, ISO 2553 weld note, ISO 13715 edges, tolerances).
     - **Sheet D — Sections & Details:** orthogonal sections through the element and each ramp, plus `1:5`–`1:15` details: edge build-up, ramp head junction, ramp foot threshold, post base plate.
   - Mark weld sizes, design loads and anchors **TBD by structural engineer** — never invent them. State ramp slope and the accessibility approval status honestly.

7. **Showcase Fabrication Sheet Rule (In-Wall & Freestanding Showcases — `ID-710` benchmark):**
   - Provide a dedicated showcase fabrication sheet covering both **recessed in-wall showcases** and **freestanding display showcases**:
     - Orthographic elevations (`1:20`) with external `W × H × D` dimensions, plus a `1:5` typical in-wall section detailing glass thickness/coating, bezel/reveal, liner, backboard, rear partition closure, and concealed LED wash/baffle with crimson leaders.
     - Freestanding showcase elevations (`1:20`) isolated cleanly without background room partitions behind them, dimensioned to overall plinth/hood extents with material callouts.
     - A compact monochrome **Showcase Fabrication Schedule** (`CODE | TYPE | LOCATION | EXTERNAL SIZE W×H×D (mm) | GLASS | BODY/CARCASS | FINISH (MATERIAL) | COLOUR CODE | LIGHTING | QTY`). Never invent RAL/NCS colour codes when not fixed in approved design data — mark them **`TBC (sample)`** requiring physical finish sample approval before production.

---

## 7A. Graphic-Division Sheets (Graphic Dept Issue — `GR-100`..`GR-106` benchmark)
Graphic items (stencils, gobo calligraphy, name walls, titles, graphic panels, gold motifs/fillets, facade signage) get their own sheet series in sheet group `09 - Graphic Design (Graphic Dept)`:
1. **`GR-100` Index sheet:** whole-museum location plan with graphics drawn bold crimson over halftone walls, area labels pointing to each GR sheet, and a compact monochrome **Graphic Register** (`CODE | ITEM | TYPE | AREA | SHEET`).
2. **One sheet per area:** one graphic elevation per wall (section views, 1:50–1:60), isolated to graphics + host walls/doors/portals. **Graphics bold black, context halftone.** This is the only exception to the "stencils always halftone" rule in §6, because the graphic is the subject of the sheet.
3. **Tags:** one tag per graphic group in an aligned column outside the wall (viewer's left), crimson leaders, text = mark + description + `B.O. / T.O.` levels. Stack tags top-down with measured text height so they never overlap.
4. **Dimensions:** Tier-1 chain of graphic start/end points below FFL, Tier-3 overall wall length, vertical datum chain (FFL, graphic B.O./T.O., ceiling) on the right.
5. **Grids:** hide live grids in elevations where their 3D heads land mid-wall; draw ISO grid lines + bubbles above the ceiling instead.
6. **Notes:** position & size only; artwork, colours and fonts per approved graphic design; stencil = "as per graphic design"; gobo = "as per lighting & graphic design (Div. 26)".
7. New section views must use `Hide at scales coarser than = 1:5` so their markers never appear on plans.

---

## 8. Annotations, Leaders, Tag Hygiene & Plan Symbols (ISO 128-2 / 3098 / 4157 / 6433 / 7010 / 14617 / IEC 60617)
Apply disciplined ISO tagging and annotation rules across every Revit plan, RCP, section, elevation, and detail sheet:
1. **ISO 128-2 Leader Terminations:**
   - **Filled dot** when a callout leader terminates **inside** a wall, panel, floor, or finish surface.
   - **Closed arrowhead** when a leader terminates **on an edge or outline**.
   - Keep leader elbows aligned on clean vertical/horizontal axes outside the geometry; **never cross leaders** with dimensions, gridlines, or other tags.
2. **Consistent Tag Grammar (`ISO 4157` / `ISO 6433` / `ISO 81346-12`):**
   - Place Room Tags (`ISO 4157`) centered in clear open floor zones (never on top of furniture or dimensions).
   - Keep Door, Wall, Setworks, and Item Balloons (`ISO 6433`) aligned in tidy rows with zero overlaps; every tag/mark must match schedules and BIM parameters 1-to-1.
   - Use structured unique equipment/system tags (`ISO 81346-12` where required by BEP) for MEP/DB/AV/showcase assets.
3. **Standard Plan Symbols & Graphic Legends (`ISO 14617` / `IEC 60617` / `ISO 7010`):**
   - Use **IEC 60617** symbols for electrical/lighting/Gobo/RCP plans, **ISO 14617** for HVAC/plumbing diagrams, and **ISO 7010** for fire-fighting & emergency egress plans.
   - Always include a compact monochrome graphic legend (`SYMBOL | CODE | DESCRIPTION | QTY`, matched to live Revit counts) on every electrical, RCP, MEP, or life-safety sheet.
