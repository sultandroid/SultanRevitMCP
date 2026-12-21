---
name: iso-dimensioning-gps-tolerances
description: >-
  ISO 129-1, ISO 129-5, ISO 1101, ISO 5459, ISO 286, ISO 2768-1, ISO 22081, and
  ISO 8015 dimensioning and Geometrical Product Specifications (GPS / GD&T)
  standard for architectural, structural metalwork, joinery, and precision
  mechanical fabrication drawings. Use whenever dimensioning plans, sections,
  steelwork, millwork, or machined hardware, or specifying tolerances, fits, and datums.
---

# ISO Dimensioning & GPS Tolerancing Standard

Governs all dimensioning, structural steelwork set-out, limits & fits, general tolerances, datums, and GD&T callouts across Revit, AutoCAD, and FreeCAD deliverables under **ISO 129-1, ISO 129-5, ISO 1101, ISO 5459, ISO 286, ISO 2768-1, ISO 22081, and ISO 8015**.

---

## 1. Fundamental Dimensioning Rules (ISO 129-1)

- **Units:** Express all dimensions in **millimetres (`mm`)** without repeating the unit suffix on every value; state `ALL DIMENSIONS IN MILLIMETRES UNLESS OTHERWISE NOTED` in the title block. Elevation levels may use metres to 3 decimals (`+4.500 m` or `+4500 mm` — stay strictly consistent per project).
- **Functional Datum Strategy:** Dimension from real functional/setting-out datums — structural grids (`1, 2, A, B`), Finished Floor Level (`FFL ±0.000`), mating/mounting faces, or assembly centerlines — never from arbitrary finish surfaces.
- **No Over-Dimensioning (No Closed Chains):** Never dimension every sub-segment AND the overall total unless one redundant value is explicitly marked as an auxiliary/reference dimension in parentheses, e.g., `(1250)`.
- **Outside Hierarchical Chains:** Place dimension chains outside the object/building envelope (`≥ 10 mm` from outline, `≥ 7–10 mm` between parallel rows), ordered innermost to outermost:
  1. **Tier 1:** Openings, wall/profile thicknesses, local features.
  2. **Tier 2:** Structural bays, grid-to-grid spans, sub-assemblies.
  3. **Tier 3:** Overall length, width, or height.
- **Terminators:** Use **45° oblique ticks** for architectural/construction drawings and **closed filled 15°–30° arrowheads** for mechanical/fabrication drawings (never mix styles on the same view).
- **No Duplicate / Crossing Lines:** Dimension each feature **once** in the view where its shape is clearest; never cross dimension lines or run witness lines through dimension text; avoid dimensioning to hidden dashed lines.
- **Standard Feature Prefixes:** `Ø` (diameter), `R` (radius), `SØ` / `SR` (spherical), `□` (square), `t=` (thickness), `C` (45° chamfer, e.g., `2×45°`), `⌴` (counterbore), `⌵` (countersink), `↧` (depth).

---

## 2. Structural Metalwork Dimensioning (ISO 129-5)

Apply to structural steel frames, showcase steel carcasses, trusses, canopies, and heavy welded fabrications:
- Dimension **system lines (neutral axes / bolt gauge lines)** and **node-to-node / center-to-center** distances first, plus clear internal/external envelope tolerances where glazing or joinery mates.
- Call out standard section designations directly along the member axis using ISO 5261 / EN designations (e.g., `SHS 40×40×4`, `RHS 100×50×4`, `L 50×50×6`, `PL 10×120×250`).
- Specify bolt groups concisely as: `4× Ø12 HOLE FOR M10` with pitch/gauge (`e1, e2, p1, p2`) from plate edges and system lines.
- Show gusset plate slopes with right-triangle slope symbols (base `100` or `1000` with rise value).

---

## 3. GPS Fundamentals & Datum Systems (ISO 8015 & ISO 5459)

- **Independency Principle (ISO 8015):** By default under ISO GPS, every size tolerance and geometrical tolerance applies **independently** — size does not automatically control perfect form at Maximum Material Size unless the **Envelope Requirement `Ⓔ`** (ISO 14405-1) is explicitly added after the size (e.g., `Ø20 h6 Ⓔ`).
- **Datum Reference Frame (ISO 5459):**
  - Establish a 3-2-1 datum hierarchy (`Primary | Secondary | Tertiary`, e.g., `[A | B | C]`):
    - **Primary Datum (`A`)**: Main mounting/seating plane (constrains 3 DoF).
    - **Secondary Datum (`B`)**: Perpendicular alignment edge or primary bore axis (constrains 2 DoF).
    - **Tertiary Datum (`C`)**: Stop face or clocking pin/slot (constrains 1 DoF).
  - Attach datum triangles directly to the feature outline, extension line, or aligned with the dimension arrows (for a datum axis/centerplane). Avoid letters `I`, `O`, `Q`, `X`, `Y`, `Z`.

---

## 4. Geometrical Tolerancing — GD&T (ISO 1101)

Specify geometrical tolerances only where functional fit, alignment, sealing, or kinematics require tighter control than general tolerances:

| Category | Characteristic | Symbol | Requires Datum? | Typical Fabrication Use |
| :--- | :--- | :---: | :---: | :--- |
| **Form** | Straightness / Flatness | `⏤` / `⏥` | No | Glass seating rails, showcase base plates, extruded tracks |
| **Form** | Circularity / Cylindricity | `○` / `⌭` | No | Precision shafts, roller bores, hinge barrels |
| **Orientation** | Perpendicularity / Parallelism / Angularity | `⊥` / `∥` / `∠` | Yes | Upright posts to base frame, parallel sliding tracks |
| **Location** | Position / Concentricity / Symmetry | `⌖` / `◎` / `⌯` | Yes | Bolted splice patterns, hinge/lock alignments, symmetric bays |
| **Profile** | Profile of a Line / Surface | `⌒` / `⌓` | Optional | Custom CNC extrusions, curved architectural panels |
| **Run-out** | Circular / Total Run-out | `↗` / `⌰` | Yes | Rotating shafts, pulleys, door rollers |

- **Feature Control Frame Order:** `[ Symbol | Tolerance Value (Ø if cylindrical, Ⓜ/Ⓛ modifier) | Primary Datum | Secondary Datum | Tertiary Datum ]`.
- Use **Theoretically Exact Dimensions (TEDs)** boxed as `[120]` whenever controlling features with Position (`⌖`) or Profile (`⌓`).

---

## 5. Limits & Fits (ISO 286-1 & ISO 286-2)

Use the **Hole-Basis System** (`H` hole, varied shaft letter) as the default so standard reamers/drills can be used:

| Fit Class | Common ISO Pair | Behavior | Typical Application |
| :--- | :--- | :--- | :--- |
| **Loose Running** | `H11 / c11` or `H9 / d9` | Large clearance | Architectural hinges, thermal-expansion pins, dirty environments |
| **Close Running / Sliding** | `H8 / f7` or `H7 / g6` | Smooth free sliding | Showcase sliding roller shafts, precision guide pins, lock rods |
| **Location Clearance** | `H7 / h6` | Snug hand assembly | Alignment dowels, removable brackets, spigot joints |
| **Transition Fit** | `H7 / k6` or `H7 / m6` | Tight location, light tap | Keyed hubs, precision gear/pulley mounts |
| **Interference / Press Fit** | `H7 / p6` or `H7 / s6` | Permanent press | Pressed bushes, fixed bearings, permanent pins |

Always state both the ISO symbol and explicit mm limits on workshop drawings if fabricators lack ISO tables (e.g., `Ø20 H7 (+0.021 / 0)`).

---

## 6. General Tolerances (ISO 2768-1 & ISO 22081)

Never clutter a drawing by tolerancing every single non-critical dimension. State a general tolerance block in the title block:

- **Linear & Angular General Tolerances (`ISO 2768-1`):**
  - **`f` (fine):** Precision CNC machined hardware.
  - **`m` (medium):** Standard default for metalwork, aluminium extrusions, and joinery assemblies (`±0.1` for `0.5–3 mm`, `±0.2` for `6–30 mm`, `±0.5` for `120–400 mm`, `±0.8` for `400–1000 mm`, `±1.2` for `1000–2000 mm`).
  - **`c` (coarse) / `v` (very coarse):** Rough flame-cut steelwork or civil concrete.
- **Geometrical General Tolerances (`ISO 22081` — modern replacement for withdrawn `ISO 2768-2`):**
  - Prefer **`General tolerances: ISO 22081`** (with explicit general surface profile tolerance `t` or datum reference in title block) on new precision mechanical drawings.
  - Legacy note **`ISO 2768-mK`** remains widely understood by regional steel/joinery shops; for welded steel frames pair with **`ISO 13920-B/F`** (general tolerances for welded constructions).
- **Never Invent Unverified Tolerances:** Do not tighten a tolerance without functional justification — tighter tolerances exponentially increase fabrication cost. Mark unknown functional limits `TBD`.

---

## 7. Pre-Issue Verification Checklist

- [ ] Units are clearly stated in the title block and consistent across all views.
- [ ] All primary dimensions reference structural grids, `FFL`, or explicit functional datums.
- [ ] Zero closed redundant chains (reference dimensions enclosed in parentheses).
- [ ] Zero overlapping text, crossing dimension lines, or dimensions attached to hidden lines.
- [ ] Title block declares the applicable general tolerance standard (`ISO 2768-mK`, `ISO 22081`, and/or `ISO 13920-B/F`).
- [ ] Every ISO 286 fit and ISO 1101 GD&T frame uses valid datums and realistic shop capability.
