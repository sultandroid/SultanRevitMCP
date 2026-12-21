---
name: iso-construction-bim-drawings
description: >-
  ISO 7519, ISO 9431, ISO 4157, ISO 8560, ISO 7518, ISO 11091, ISO 13567,
  ISO 19650, ISO 14617, ISO 7010, and IEC 60617 architectural, fit-out,
  landscape, CAD layer, graphical symbol, tagging, and BIM construction drawing
  standard. Use whenever setting up or auditing building GA plans, RCPs,
  elevations, sections, room/equipment tags, plan symbols, structural grids,
  demolition/rebuilding drawings, CAD layers, or ISO 19650 CDE naming/status codes.
---

# ISO Construction, CAD Layers & BIM Drawing Standard

Governs architectural, interior fit-out, exhibition, landscape, and multidisciplinary BIM drawing packages under **ISO 7519, ISO 9431, ISO 4157, ISO 8560, ISO 7518, ISO 11091, ISO 13567, and ISO 19650**.

**Precedence:** Client EIR/BEP & consultant CAD standard > project-specific skill > `standards/sultan-standards.json` / `revit-iso128-drawings` > this ISO baseline.

---

## 1. General Arrangement & Construction Drawings (ISO 7519 & ISO 9431)

- **Horizontal Plan Cut Plane:** Cut floor plans at **`+1200 mm` to `+1500 mm` above FFL** (adjusted locally only where high windows or showcases require clarity, noted explicitly).
- **Orientation & North Arrow:** Maintain identical orientation across all plans in a project set; include a clean **North Arrow** and **Key Plan** (highlighting the active zone/hall) on every enlarged plan and detail sheet.
- **Reflected Ceiling Plans (RCPs):** View upward (mirroring floor plan orientation so grids align identically with GA plans); show ceiling soffit elevations (`+3200 mm`), bulkheads, shadow gaps, access panels, lighting/MEP grids, and Gobo/AV ceiling mounts.
- **Elevation Datum Markers:** Clearly distinguish **Finished Floor Level (`FFL`)**, **Structural Slab Level (`SSL`)**, and **Suspended Ceiling Level (`CLG`)** using standardized ISO elevation triangles (`▽` / `△`) strictly outside the drawing envelope.
- **Sheet Space Allocation (ISO 9431):** Reserve clear, non-overlapping regions for Drawings, Right-Column Notes/Legends/Schedules, and Title Block.

---

## 2. Designation Systems: Buildings, Floors & Rooms (ISO 4157-1 to 4157-3)

Maintain a single consistent numbering hierarchy across plans, door/finish schedules, and BIM parameters:
- **Buildings / Blocks (`ISO 4157-1`):** `B01`, `B02` (or agreed project zone codes `Z01`, `EXH`).
- **Storeys / Levels (`ISO 4157-1`):** `B1` (Basement 1), `GF` / `00` (Ground Floor), `01` (First Floor), `RF` (Roof).
- **Rooms & Spaces (`ISO 4157-2` & `4157-3`):** Sequential logical path numbering prefixed by level (e.g., `GF-01`, `GF-02`, or zone-coded `12.05`, `12.06`), paired with a concise Room Name, Area (`m²`), and Finish Schedule reference inside a clean **Room Tag** centered in open floor space (never over furniture or dimension lines).
- **Doors, Windows & Setworks:** Reference by room/level or unique mark (`D-GF-01`, `W-01`, `CW-01`, `SC-01`) synced 1-to-1 with schedules.

---

## 3. Modular Lines & Structural Grids (ISO 8560)

- **Grid Bubble Convention:**
  - **Numeric grids (`1, 2, 3...`)** left-to-right along the primary horizontal axis.
  - **Alphabetic grids (`A, B, C...`; skip `I` and `O`)** along the perpendicular axis.
  - Use **long-dashed dotted thin lines (`ISO 128-2 Type 04.1`)** extending cleanly **outside all walls, roofs, and dimension chains** to aligned grid bubbles (`Ø 8–10 mm` paper size).
- **Modular / Set-Out Grids:** Distinguish primary structural grids from secondary modular planning/ceiling/exhibition set-out grids using lighter line weight or dashed-dot-dot style and explicit `MOD` / `CL` tags.
- **Never leave grid bubbles floating inside rooms or colliding with walls, ceilings, or section headers.**

---

## 4. Demolition, Existing & Rebuilding Drawings (ISO 7518)

When working in existing structures (retrofits, pavilions, tent shells, museum fit-outs):

| Work Status | ISO 7518 Visual Convention | Notes |
| :--- | :--- | :--- |
| **Existing to Remain** | Thin continuous outline, **Halftone / Grey** (`RGB 150–160`), no dark cut fill | Recedes cleanly behind new work (`SF_PhaseStatus = Existing`). |
| **To Be Demolished / Removed** | **Dashed lines** (or cross-hatched thin dashed / red-dashed in color coordination sets) with `DEMO` tag | Clearly call out structural/MEP make-safe interfaces. |
| **New Construction / Fit-Out** | **Thick continuous cut outlines (`0.50–0.70 mm`)** + standard ISO 128 material cut hatch | Foreground visual priority on all sheets. |

---

## 5. Landscape Drawing Practice (ISO 11091)

For site plans, museum plazas, courtyards, and external works:
- Show existing vs. proposed contours (dashed existing, continuous proposed), spot levels, fall/gradient arrows (`1:50` / `2%`), drainage channels, paving material hatches, hardscape kerbs, and standardized canopy/tree/shrub symbols with clear botanical/size schedules.
- Coordinate underground utilities and structural slab waterproofing levels cleanly against softscape soil build-up depths.

---

## 6. CAD Layer Organization & Naming (ISO 13567-1 & 13567-2)

When producing or exporting DWG/DXF deliverables without a stricter client layer table, structure layer names using ISO 13567 fields:

`<Agent>-<Element>-<Presentation>[-<Status>][-<Scale>]`

- **Agent (1–2 chars):** `A` (Architecture), `I` (Interior / Exhibition), `S` (Structure), `M` (HVAC), `P` (Plumbing), `E` (Electrical), `F` (Fire), `L` (Landscape).
- **Element (classification code or clear 4-char tag):** e.g., `WALL`, `DOOR`, `CLNG`, `CASE`, `STEL`, `GLAZ`, `GRID`, `DIMS`, `TEXT`, `ANNO`, `HATC`.
- **Presentation (`M`/`D`/`T`/`H`):** `M` (Model geometry), `D` (Dimensions), `T` (Text/Tags), `H` (Hatching), `S` (Symbols).
- **Status (optional):** `E` (Existing), `N` (New), `D` (Demolition), `T` (Temporary).
- **Examples:** `A-WALL-M-N`, `S-GRID-T`, `I-CASE-M-N`, `A-WALL-M-E`, `E-LITE-S`.
- **Hard Rule:** Never draw production geometry on layer `0` or `Defpoints`.

---

## 7. BIM Information Management & Delivery (ISO 19650-1 to 19650-6)

- **Container File & Sheet Naming:** Follow the project BEP hyphenated convention:
  `<Project>-<Originator>-<Volume/Zone>-<Level>-<Type>-<Role>-<Number>`
  *(Example: `HKU-MUS-ZZ-GF-DR-A-101`, where `DR` = 2D Drawing, `M3` = 3D Model, `SH` = Schedule, `SP` = Specification).*
  Never rename existing project sheets without explicit user approval.
- **CDE Workflow States:** `WIP` (Work in Progress) → `SHARED` (Coordination / Review) → `PUBLISHED` (Approved Construction / As-Built) → `ARCHIVED`.
- **Suitability Status Codes (verify against project BEP/National Annex):**
  - `S0`: Work in Progress
  - `S1`: Suitable for Coordination
  - `S2`: Suitable for Information
  - `S3`: Suitable for Review and Comment
  - `S4`: Suitable for Stage Approval
  - `A1..An`: Authorized & Accepted (Published / IFC)
- **Revision Control:** Use `P01, P02...` (Preliminary / WIP & Shared) and `C01, C02...` (Contractual / Published), recording date, description, and author in the revision schedule on every issue.
- **Level of Information Need (ISO 7817-1):** Model geometry, alphanumeric data, and documentation strictly to the required deliverable stage (e.g., GA coordination vs. LOD 400 joinery/showcase fabrication) without unnecessary model bloat.
- **Discipline Federation:** Keep separate native models per discipline (`A`, `S`, `M`, `E`, `X`), linked by shared coordinates — never merge external disciplines destructively.

---

## 8. Graphical Plan Symbols & Discipline Tags (ISO 14617, IEC 60617 & ISO 7010)

Standardize all schematic and plan annotations so every contractor, Civil Defense reviewer, and consultant reads symbols unambiguously:

| Discipline / Plan Type | Standard | Symbol & Tagging Rules |
| :--- | :--- | :--- |
| **HVAC, Plumbing & Mechanical Diagrams** | **ISO 14617 (series)** | Standardized symbols for valves, dampers, pumps, sensors, diffusers, flow arrows, and pipe/duct line conventions; tag equipment with unique IDs (`AHU-01`, `VAV-03` or `ISO 81346-12` RDS). |
| **Electrical Plans, RCPs & Schematics** | **IEC 60617** *(+ IEC 60445)* | Standardized symbols for luminaires, Gobo projectors, sockets, switches, DB panels, and detectors drawn clean in monochrome (`IEC 60445` phase colors permitted only on circuit layouts). |
| **Fire, Egress & Life-Safety Plans** | **ISO 7010** | Standardized safety signs: Fire-fighting (`F`, e.g., extinguisher, hose reel, call point), Emergency/Exit (`E`, running-man egress & directional arrows), Warning (`W`), Mandatory (`M`), Prohibition (`P`). |

**Mandatory Symbol & Tag Hygiene:**
- **Graphic Legend on Every Plan Sheet:** Place a compact monochrome `SYMBOL | CODE | DESCRIPTION | QTY` legend (drafting view at plan scale) on every MEP, RCP, electrical, and life-safety sheet; quantities must match the live model.
- **Zero Tag Collisions:** Keep Room (`ISO 4157`), Door, Wall, Equipment (`ISO 81346-12`), and Material tags crisp, horizontally aligned, and outside dense geometry using `ISO 128-2` leaders (dot inside surface / arrow on edge). Never stack tags on top of grids, dimensions, or door swings.

---

## 9. Pre-Issue Verification Checklist

- [ ] Every plan has a North Arrow, aligned ISO 8560 grids extending clear of structure, and highlighted Key Plan.
- [ ] Room numbers, door/setwork marks, and schedule quantities match the live model (`ISO 4157`).
- [ ] Existing context and demolition follow ISO 7518 halftone/dashed conventions with zero confusion against new work.
- [ ] All MEP, electrical, and life-safety plan symbols follow `ISO 14617` / `IEC 60617` / `ISO 7010` with a matching graphic legend.
- [ ] DWG/DXF exports follow ISO 13567 layer naming with zero production entities on layer `0`.
- [ ] File names, revision indices, and suitability status codes conform to the project BEP / ISO 19650.
