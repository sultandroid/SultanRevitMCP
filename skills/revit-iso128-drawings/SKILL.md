---
name: revit-iso128-drawings
description: >-
  Mandatory ISO 128, ISO 129-1, ISO 5455, ISO 6433, and ISO 7200 technical drawing
  standard for all Revit sheets (plans, enlarged hall plans, general building sections,
  detail sections, elevations, and joinery shop drawings). Always load and follow
  before creating, formatting, dimensioning, tagging, or auditing any Revit drawing sheet.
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
  - **Div. 12 — Exhibition Furniture (`Furniture`):** Burnt Orange (`RGB 215, 90, 20`, weight 3); loose/movable staff chairs always **Halftone** (`halftone: true`).
  - **Div. 26 — Electrical (`Electrical Fixtures`):** Magenta (`RGB 175, 20, 185`).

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
- **Maximum Compactness (ISO 3098 Typography):**
  - Keep legend tables **as compact as possible** so they never crowd the drawing zone:
    - Table width: **`170–185 mm`** maximum (paper mm at `1:1`).
    - Header row height: **`6.0–6.5 mm`** (`2.0 mm` uppercase bold black text, `HKU ISO Table Header - 2.0mm Black`).
    - Data row height: **`5.0–5.5 mm`** (`1.6 mm` regular black text, `HKU ISO Table Body - 1.6mm Black`, crisp & legible at A1/A3).
  - Combine Materials & Finishes + CSI Division Key into one stacked compact block (`~180 × 100 mm`) tucked cleanly into an open sheet corner with ≥ `10 mm` clearance from all plans, dimensions, and borders.

---

## 6. Wall Stencil Paintings & Upper-Wall Gobo Light Projections — Always Halftone
All architectural wall stencil bands AND upper-wall projected calligraphy/text across every exhibition hall MUST ALWAYS be shown **Halftone** and clearly distinguished by discipline:
1. **Halftone Always (`halftone: true`):**
   - Apply `set_element_overrides(view_id=..., element_ids=[...], halftone=True)` on **every** geometric stencil frieze AND **every** upper-wall projected Arabic calligraphy element across **all** floor plans, enlarged hall plans, general building sections, hall detail sections, feature elevations, and fabricator elevation views so graphics and light projections never overpower solid architectural partitions, doors, arches, reliefs, or joinery.
2. **Strict Discipline Separation & Mandatory Sheet Annotations:**
   - **Geometric Wall Stencil Bands** (e.g., Reception lower geometric band `CW-FRZ-RC-01` at `+4,500..+5,300 mm`, Mountain `CW-FRZ-MO-01`, Introduction `IN-WP-01`, Queue/Passage/Hero Table `E14 WF05` friezes & gold fillets): annotate as **"STENCIL PAINTING — AS PER GRAPHIC DESIGN (SHOWN HALFTONE ALWAYS)"**.
   - **Upper-Wall Calligraphy / Words** (e.g., Reception upper Arabic calligraphy `LT-GBO-RC-01` at `+5,680..+6,815 mm` on N/E/S walls and any similar high-wall calligraphic words): **NOT** painted stencil — they are **Div. 26 Gobo Light Projections** cast from ceiling-mounted Gobo projectors onto matte water-based painted walls (`PT-WTR-RC-01`). Annotate on all hall plans, sections, elevations, and Reflected Ceiling Plans (`RCP`) as **"GOBO LIGHT PROJECTION — AS PER LIGHTING & GRAPHIC DESIGN (DIV. 26, SHOWN HALFTONE ALWAYS)"**.
