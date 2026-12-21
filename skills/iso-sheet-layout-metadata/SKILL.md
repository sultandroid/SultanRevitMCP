---
name: iso-sheet-layout-metadata
description: >-
  ISO 216, ISO 5457, ISO 7200, ISO 7573, ISO 5455, ISO 3098, ISO 6433, and ISO 9431
  standard for drawing sheet sizes, borders, title blocks, scales, lettering,
  annotations, item reference balloons/tags, and parts lists / BOMs across Revit,
  AutoCAD, and FreeCAD. Use whenever creating or auditing drawing sheets, title
  blocks, callout tags, legends, schedules, or fabrication BOM packages.
---

# ISO Sheet Layout, Scales, Lettering & Metadata Standard

Applies **ISO 216**, **ISO 5457**, **ISO 7200**, **ISO 7573**, **ISO 5455**, **ISO 3098**, **ISO 6433**, and **ISO 9431** to all architectural, interior fit-out, joinery, and fabrication drawing sheets.

**Precedence:** Client/consultant approved title block & numbering > project-specific skill > `standards/sultan-standards.json` > this ISO baseline.

---

## 1. Sheet Sizes & Frame Layout (ISO 216 & ISO 5457)

All sheets use **ISO 216 A-series** trimmed sizes (aspect ratio $1 : \sqrt{2}$). Landscape orientation is standard for A0–A3; portrait is standard for A4.

| Format | Trimmed Size (mm) | Left Filing Margin | Top / Right / Bottom Margin | Recommended Drawing Frame |
| :--- | :---: | :---: | :---: | :--- |
| **A0** | `1189 × 841` | `20 mm` | `10 mm` (or `20 mm` project std) | `1159 × 821 mm` |
| **A1** | `841 × 594` | `20 mm` | `10 mm` | `811 × 574 mm` |
| **A2** | `594 × 420` | `20 mm` | `10 mm` | `564 × 400 mm` |
| **A3** | `420 × 297` | `20 mm` | `10 mm` | `390 × 277 mm` |
| **A4** | `297 × 210` | `20 mm` | `10 mm` | `267 × 190 mm` |

**Mandatory ISO 5457 Frame Features:**
- **Drawing frame line:** Continuous wide (`0.70 mm`).
- **Grid Reference System:** Letters (`A, B, C...`) top-to-bottom on left/right edges; numbers (`1, 2, 3...`) left-to-right on top/bottom edges (`50 mm` nominal zone length).
- **Centering Marks:** Four `0.70 mm` strokes at midpoints of all four frame edges for reprographics/microfilm alignment.
- **Trimming Marks:** Corner marks at trimmed sheet boundaries for plotter roll cutting.
- **Construction Sheet Space Allocation (ISO 9431):** Divide sheet cleanly into:
  1. **Drawing Space** (left & center primary area),
  2. **Text / Legend / General Notes Space** (fixed-width vertical sidebar column on the right, directly above the title block, `≥ 10–15 mm` gutter from views),
  3. **Title Block** (bottom-right corner, legible when folded to A4).

---

## 2. Title Block Data Fields (ISO 7200)

Maximum title block width: **`180 mm`** (fits A4 portrait width `210 - 20 - 10 = 180 mm`). Never invent unapproved company branding or override client-mandated title blocks.

| Field Category | Required ISO 7200 Fields | Rules |
| :--- | :--- | :--- |
| **Identification** | Document / Drawing Number, Revision Index, Sheet Number (`1/3`), Date of Issue | Unique per deliverable; use `YYYY-MM-DD` (ISO 8601) plus Hijri date if required on KSA submittals. |
| **Legal / Ownership** | Legal Owner / Client, Project Title, Originator / Designer | Populate strictly from verified project metadata; never leave template placeholder text. |
| **Descriptive** | Document Title, Supplementary Title, Document Type (GA Plan, Section, Shop Drawing) | Clear, concise engineering title matching the sheet index / MIDP. |
| **Technical** | Primary Scale(s) with Sheet Size (`1 : 25 @ A1`), Projection Symbol (ISO 5456-2), Units (`mm`), General Tolerance (`ISO 2768-mK` / `ISO 22081`) | **Scale Truth:** Never print a fit-to-page PDF with a numeric scale claim — verify exact plotted scale. |
| **Administrative** | Approval / Review Status (`WIP`, `IFR`, `IFA`, `IFC`), Prepared By / Checked By / Approved By | Leave consultant approval/stamp boxes blank until formally reviewed; never self-mark as approved. |

---

## 3. Recommended Drawing Scales (ISO 5455)

Use **only** standard ISO 5455 ratios. Pick the largest clean scale that fits comfortably inside the drawing space with dimensions and legends.

- **Full Size:** `1 : 1`
- **Enlargement (Details / Profiles / Extrusions):** `2 : 1`, `5 : 1`, `10 : 1`, `20 : 1`, `50 : 1`
- **Reduction (Shop Drawings / Joinery / Assemblies):** `1 : 2`, `1 : 5`, `1 : 10`, `1 : 20`, `1 : 25` *(architectural/fit-out standard)*
- **Reduction (Plans / Sections / Elevations / Site):** `1 : 50`, `1 : 100`, `1 : 200`, `1 : 500`, `1 : 1000`, `1 : 2000`, `1 : 5000`
- **Multiple Scales on One Sheet:** Put the dominant scale in the title block (`1 : 25` or `AS SHOWN (1:25 / 1:5)`) and state the exact scale beneath every non-primary view title.

---

## 4. Lettering & Typography (ISO 3098)

Standard nominal text heights $h$ follow the $\sqrt{2}$ series: **`1.8, 2.5, 3.5, 5.0, 7.0, 10.0, 14.0, 20.0 mm`** (paper height at 1:1).

| Sheet Element | A1 / A0 Paper Height | A3 / A4 Paper Height | Style |
| :--- | :---: | :---: | :--- |
| **Sheet / View Titles** | `5.0–7.0 mm` | `3.5–5.0 mm` | Uppercase, upright sans-serif (`ISOCPEUR` / `Arial`) |
| **Section / Detail Labels & Grid Bubbles** | `3.5–5.0 mm` | `3.5 mm` | Bold uppercase |
| **Dimensions, Callouts & General Notes** | `2.5–3.5 mm` | `2.5 mm` | Regular upright; minimum `2.5 mm` on A1 so A3 half-size prints stay `≥ 1.75 mm` legible |
| **Compact Schedule / Legend Tables** | `1.8–2.5 mm` | `1.8–2.0 mm` | Regular upright, 1 line per row, crisp monochrome black on white |

**Writing & Bilingual Rules:**
- Write concise, human-engineer notes (3–8 words per table cell; zero marketing fluff or paragraph essays).
- Keep all horizontal text reading left-to-right and vertical text reading bottom-to-top.
- For bilingual Arabic/English deliverables (KSA), use TrueType Unicode fonts (`Arial` + `Cairo` or `Tahoma`) — never SHX for Arabic — and visually verify joined RTL rendering in the exported PDF.

---

## 5. Item References & Parts Lists / BOMs (ISO 6433 & ISO 7573)

- **Part Reference Balloons / Callouts (ISO 6433):**
  - Assign sequential integer item numbers (`1, 2, 3...`) or structured fabrication marks (`ST-01`, `GL-01`, `HW-01`) to every distinct component in an assembly.
  - Identical parts receive the **same** item number; call out at least once (add `×4` quantity suffix if helpful).
  - Align balloons and tags cleanly in horizontal/vertical rows **outside** the part outline (clockwise or top-to-bottom reading order); leader lines must never cross each other or dimension lines.
  - Leader termination (`ISO 128-2`): **filled dot** when terminating **inside** a part surface; **arrowhead** when terminating **on an edge/outline**.
  - **Consistent Tag Shapes Across Sheets:** Keep one disciplined shape language per deliverable set — e.g., **Circle (`Ø 7–9 mm` paper)** for ISO 6433 item balloons, **Rectangle / Pill** for Room, Door, Window, and Wall tags (`ISO 4157`), **Hexagon / Diamond** for Material/Finish keynotes (`PT-01`, `MA-0036`) — never let tag boxes overlap geometry, dimensions, or grid bubbles.
- **Parts List / Bill of Materials (ISO 7573):**
  - Place either directly **above the title block** (building upward from bottom to top, item `1` at bottom) or in a dedicated top-to-bottom schedule table on a separate A4/sheet schedule.
  - Mandatory columns: `ITEM NO.` | `QTY` | `DESCRIPTION / PROFILE` | `PART / REF NO.` | `MATERIAL / FINISH` | `REMARKS / MASS`.
  - **Single Source of Truth:** BOM quantities and marks must match the live 3D BIM/CAD model — never hand-type conflicting totals.

---

## 6. Pre-Issue Verification Checklist

- [ ] Sheet size matches ISO 216 and has proper ISO 5457 borders, margins, and zone grid.
- [ ] Title block has all ISO 7200 fields completed with zero placeholder text and zero unapproved branding.
- [ ] Every view scale is an ISO 5455 ratio and matches the true plotted PDF scale (`1:X @ A1`).
- [ ] All plotted text is legible at both full size (A1) and half-size check prints (A3) with zero overlaps.
- [ ] Every ISO 6433 balloon maps 1-to-1 to an ISO 7573 BOM row and matches live model quantities.
- [ ] Legend and schedule tables are crisp monochrome black-on-white with no cluttered color banners.
