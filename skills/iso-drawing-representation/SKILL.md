---
name: iso-drawing-representation
description: >-
  ISO 128 (Parts 1, 2, 3, 71) and ISO 5456 (Parts 1–4) drawing representation
  standard for all 2D technical deliverables across Revit, AutoCAD, and FreeCAD.
  Use whenever setting up line types and weights, leader/reference lines and
  callout annotations, orthographic First-Angle or Third-Angle projections,
  axonometric/isometric views, sections, cuts, hatching, detail blow-ups, or
  simplified mechanical representations.
---

# ISO Drawing Representation Standard (ISO 128 & ISO 5456)

Apply these representation rules (**ISO 128-1** fundamental requirements, **ISO 128-2** lines, **ISO 128-3** views/sections/cuts, **ISO 128-71** simplified mechanical representations, and **ISO 5456-1..4** projections) to every 2D technical drawing deliverable (GA plans, elevations, building/detail sections, joinery and steel fabrication shop drawings, and mechanical part/assembly drawings).

**Precedence:** Client/consultant CAD standard or BEP > project-specific skill > `standards/sultan-standards.json` / `revit-iso128-drawings` > this ISO baseline.

---

## 1. Line Conventions & Weight Hierarchy (ISO 128-2)

Line widths follow the $\sqrt{2}$ geometric progression: **`0.13, 0.18, 0.25, 0.35, 0.50, 0.70, 1.00, 1.40, 2.00 mm`**.

- **Mandatory Contrast Ratio:** Maintain a minimum **2 : 1** ratio between thick (cut/visible) and thin (dimension/hatch/leader) lines (e.g., `0.50 mm` thick / `0.25 mm` thin, or `0.70 mm` extra-thick / `0.35 mm` thick / `0.18 mm` thin).
- **Monochrome Print Truth:** Line **type** and **weight** carry meaning on issued sheets — never rely on solid color fills or color-only coding to distinguish geometry (color is permitted only for controlled coordination views or discipline linework where explicitly specified).

| ISO 128-2 Type | Line Style | Width Group | Primary Drawing Application |
| :--- | :--- | :--- | :--- |
| **01.2** | Continuous wide (thick) | Thick (`0.50–0.70 mm`) | Cut outlines, visible edges, section boundary frames |
| **01.1** | Continuous narrow (thin) | Thin (`0.18–0.25 mm`) | Dimension & extension lines, leaders, hatching, bend lines, imaginary intersections |
| **01.1 (freehand/zigzag)** | Continuous narrow freehand / zigzag | Thin (`0.18–0.25 mm`) | Limits of partial or interrupted views and broken sections |
| **02.1** | Dashed narrow | Thin (`0.18–0.25 mm`) | Hidden outlines, concealed edges, overhead beams/soffits, door swings |
| **04.1** | Long-dashed dotted narrow | Thin (`0.18–0.25 mm`) | Centerlines, axes of symmetry, pitch circles, structural grids |
| **04.2** | Long-dashed dotted wide | Thick (`0.50–0.70 mm`) | Cutting plane ends & direction changes, special surface treatment zones |
| **05.1** | Long-dashed double-dotted narrow | Thin (`0.18–0.25 mm`) | Adjacent/existing context outlines, extreme positions of moving parts (e.g., open showcase doors), centroidal lines |

**Drafting Hygiene:**
- Centerlines and symmetry axes must extend **`2–5 mm`** (paper space) past the feature outline and cross cleanly on dashes, never on gaps.
- Dashed lines meeting a visible line or corner must meet on a dash, not a gap.
- Minimum spacing between parallel lines: `≥ 0.7 mm` (paper space) or `≥ 2×` the widest line width.

### Leader Lines & Reference Lines (ISO 128-2, formerly ISO 128-22)
Every callout, tag, and note leader must follow strict ISO 128-2 termination and routing rules:
- **Filled Dot (`Ø 1.0–1.5 mm` paper):** Use when the leader terminates **inside** a part surface, room, or filled layer.
- **Closed Arrowhead (`15°–30°`):** Use when the leader terminates **on an edge, outline, or interface line**.
- **No Terminator (Plain End):** Use when the leader attaches directly to a **dimension line**.
- **Routing & Alignment:** Draw leaders with thin continuous lines (`01.1`) inclined at `30°–60°` (never parallel to adjacent outlines or `45°` hatching), landing onto a crisp horizontal reference line (`landing`). Align adjacent callout landings on a common vertical axis; **never cross leaders** with each other, dimension lines, or text.

---

## 2. Projection Methods & View Alignment (ISO 5456-1 to 5456-4)

- **Default Projection (ISO 5456-2):** Use **First-Angle Projection** (`ISO / European / KSA default`) unless the client standard specifies Third-Angle.
  - **First-Angle layout:** Top view placed **below** front view; Left-side view placed to the **right** of front view; Right-side view placed to the **left** of front view.
  - **Third-Angle layout:** Top view placed **above** front view; Left-side view placed to the **left** of front view.
  - Always display the corresponding **ISO 5456-2 truncated-cone projection symbol** inside the title block whenever multi-view orthographic projections appear.
- **Strict Orthographic Alignment:** Align primary views strictly horizontally and vertically along common datums/centerlines. Never scatter unrelated orthographic views arbitrarily across a sheet.
- **Arrows Method (Reference Arrows):** When a view cannot sit in strict projected position (e.g., large architectural elevations or split sheets), label the viewing direction arrow with an uppercase letter (`A`, `B`, ...) and title the displaced view `VIEW A` (plus sheet cross-reference if on another sheet).
- **Axonometric Views (ISO 5456-3):** Use standard **Isometric** (`30° / 30°`, equal `1:1:1` axes) for 3D assembly, cutaway, and exploded fabrication references; use **Dimetric** (`7° / 42°`) when one primary face needs emphasis. Never dimension directly on axonometric views unless explicitly labeled as reference/envelope dimensions.
- **Perspective Views (ISO 5456-4):** Reserve central projection strictly for architectural presentation/coordination context — never as dimensioned fabrication views.

---

## 3. Views, Sections, Cuts & Hatching (ISO 128-3)

- **Cutting Plane Indication:**
  - Show cutting plane start, end, and direction changes with **wide long-dashed dotted strokes (`04.2`)** and directional viewing arrows pointing into the cut.
  - Label both ends with matching uppercase letters (`A–A`, `B–B`; avoid `I`, `O`, `Q`, `S`, `X`, `Z` where ambiguous) placed outside all dimension chains and clear of geometry.
  - Cross-reference sheet numbers whenever a section is placed on a different sheet (`A–A / ID-601`).
- **Section Types:** Use **Full**, **Half** (symmetric parts), **Offset/Stepped** (show bent cutting-plane strokes), **Local/Broken-out** (freehand/zigzag boundary), or **Revolved/Removed** sections to reveal internal geometry without duplicating full views.
- **Hatching Rules (ISO 128-3):**
  - Use **thin continuous lines (`01.1`)** angled at **`45°`** to principal outlines or symmetry axes (avoid angles parallel to major edges).
  - Adjacent contacting parts in an assembly section **must** use opposite hatch directions (`+45°` vs. `-45°`) or clearly different hatch pitch.
  - Same part cut in multiple regions of the same view **must** keep identical hatch angle and pitch.
  - **Never hatch** through standard solid fasteners (bolts, nuts, washers, pins, shafts, keys, ribs/webs cut longitudinally) — show them uncut.
  - Very thin sections (`≤ 2 mm` plotted thickness, such as sheet metal, glazing, or gaskets) may be shown as solid dark fill with a crisp white separation gap (`≥ 0.7 mm`) between adjacent thin layers.
  - Break hatching around any dimension text or label that unavoidably sits inside a hatched region.
- **Enlarged Detail Views:** Circle the source region with a **thin continuous line** (or broken detail boundary) labeled with an uppercase letter (`DETAIL B`), and label the enlarged view `DETAIL B (SCALE 1 : 2)` with its exact numeric scale.

---

## 4. Simplified Mechanical Representations (ISO 128-71)

- Use simplified/schematic conventions for repetitive features (hole patterns, slotted arrays, perforated panels, knurling, long constant-section extrusions) with explicit count × pitch callouts instead of drawing redundant dense geometry.
- Use **interrupted/broken views** (freehand or zigzag thin break lines) for long uniform members (rails, frames, ducts, shafts), always stating the **true full length** in the dimension value.

---

## 5. Platform Delivery Notes

- **Revit (`revit-mcp`):** Enforce `set_view_display(style="HLR")` (Hidden Line) and `Crop Region Visible = 0` on all sheet views; pair with `revit-iso128-drawings` for division linework, halftone context, and section-stub hygiene.
- **AutoCAD (DWG/DXF):** Plot strictly through monochrome CTB/STB with explicit lineweight table; keep model space 1:1 and linetypes scaled via `PSLTSCALE = 1` / `MSLTSCALE = 1`.
- **FreeCAD (`TechDraw`):** Set `ProjectionType = First Angle`, configure `LineWidth` (`0.50 mm` visible / `0.25 mm` hidden & dimension), apply SVG/PAT material hatches, and verify exported PDF vector weights.

---

## 6. Pre-Issue Verification Checklist

- [ ] Visual style is crisp Hidden Line / vector monochrome (no unintended shaded fills on construction sheets).
- [ ] Thick-to-thin line contrast ratio is at least `2:1` on plotted PDF.
- [ ] Projection symbol in title block matches actual view placement (First-Angle or Third-Angle).
- [ ] Every section label (`A–A`) matches its cutting plane, arrow direction, and cross-referenced sheet.
- [ ] Adjacent cut parts have contrasting hatch angles/spacing; bolts, shafts, and longitudinal ribs are not hatched.
- [ ] No overlapping lines, floating section tails, or broken centerlines.
