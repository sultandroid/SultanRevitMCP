---
name: iso-mechanical-fabrication-symbols
description: >-
  ISO 21920-1 (superseding ISO 1302), ISO 2553, ISO 13715, ISO 6410, ISO 2203,
  ISO 2162, and ISO 8826 mechanical and workshop fabrication symbols standard.
  Use whenever annotating surface finish/roughness, welds, undefined edge/burr
  conditions, screw threads, gears, springs, or rolling bearings on steelwork,
  showcase, hardware, or mechanical shop drawings.
---

# ISO Mechanical & Workshop Fabrication Symbols Standard

Governs manufacturing and workshop symbol annotations for custom metalwork, museum showcase frames, architectural steel, CNC hardware, and mechanisms under **ISO 21920-1 (replacing ISO 1302)**, **ISO 2553**, **ISO 13715**, **ISO 6410**, **ISO 2203**, **ISO 2162**, and **ISO 8826**.

**Rule of Integrity:** Never invent weld sizes, surface roughness values, heat treatments, or thread grades from appearance — populate strictly from structural calculations, material submittals, or supplier datasheets, and mark missing engineering inputs `TBD`.

---

## 1. Surface Texture / Roughness (ISO 21920-1, superseding ISO 1302)

Use the ISO 21920-1 graphical check-mark symbol (`√`):
- **Basic symbol (open `√`):** Any manufacturing process permitted.
- **Closed triangle (`▽` with top bar):** Material removal by machining **required**.
- **Circle inside (`√○`):** Material removal **prohibited** (as-extruded, as-cast, cold-drawn, or finished surface).
- **All-around circle** at the leader elbow: Requirement applies to the entire closed periphery of the feature.
- **Default Title Block Rule:** Place the general surface texture in the upper-right or near the title block, e.g., `Ra 3.2 (√)` — meaning all surfaces default to `Ra 3.2 µm` except those explicitly marked on the views.

| Typical `Ra` (µm) | Manufacturing / Architectural Finish | Typical Application |
| :---: | :--- | :--- |
| **`Ra 0.4–0.8`** | Precision grinding / mirror-prep polishing | Bearing journals, sliding roller shafts, precision sealing faces |
| **`Ra 1.6`** | Fine CNC turning / milling | Mating machined brackets, precision aluminium sliding tracks |
| **`Ra 3.2`** | Standard CNC / machined finish | General machined steel/aluminium components, tapped blocks |
| **`Ra 6.3–12.5`** | Saw-cut, laser-cut, structural mill finish | Hidden structural steel carcasses, concealed plates before powder coating |

*(For architectural coatings/blasting on steelwork, pair with surface preparation notes such as `ISO 8501-1 Sa 2½` and coating system `ISO 12944 C2/C3`, e.g., RAL powder coat thickness `60–80 µm`.)*

---

## 2. Welding Symbols on Drawings (ISO 2553)

Always state **`WELDING SYMBOLS TO ISO 2553 (SYSTEM A)`** in the general notes.

**ISO 2553 System A (Dual Reference Line — Continuous + Dashed Identification Line):**
- Symbol placed on the **continuous line** = weld on the **arrow side** of the joint.
- Symbol placed on the **dashed identification line** = weld on the **other side** of the joint.
- Symmetric double-sided welds omit the dashed line.

**Standard Callout Anatomy:**
`[Size: a or z] [Elementary Symbol] [Supplementary Symbol] [n × l (e)]  —<  [Tail: Process / Quality / Position]`

| Element | Code / Symbol | Meaning & Example |
| :--- | :--- | :--- |
| **Fillet Weld** | Right triangle `⊿` | Prefix **`a`** = throat thickness (`a4`), or **`z`** = leg length (`z6`). Never omit `a` or `z`! |
| **Butt Welds** | `\|\|` (Square), `V` (Single-V), `Y` (Single-V w/ root face), `\|/` (Single-bevel) | State penetration depth (`s`) if partial penetration. |
| **Intermittent Weld** | `n × l (e)` | Example: `a4 ⊿ 6×50 (100)` = 6 welds, 50 mm long, 100 mm pitch gap (add `Z` for staggered). |
| **Contour / Finish** | Flat `—`, Convex `⌢`, Concave `⌣`, Ground flush `G` | Always specify **`G` (grind flush)** on visible architectural/showcase frames or glass-seating faces! |
| **All-Around Weld** | Circle `○` at leader bend | Continuous weld around entire joint perimeter. |
| **Field / Site Weld** | Flag `⚑` at leader bend | Weld performed on site during installation (not in workshop). |
| **Tail Reference** | Process (ISO 4063) & Quality (ISO 5817) | Example: `135 / ISO 5817-C` (`135` = MAG/MIG steel, `141` = TIG stainless/aluminium, `111` = SMAW; `ISO 5817-B/C/D`). |

---

## 3. Edges of Undefined Shape (ISO 13715)

Prevent sharp burrs, injured installers, or interfering corner radii by specifying edge conditions globally in the title block and locally where critical:
- **`+` (External overhang / burr allowed):** e.g., `+0.2` (external edge may have burr/flash up to `0.2 mm`).
- **`-` (Undercut / broken / chamfered edge):** e.g., **`-0.5`** on external edges = **break all sharp edges / deburr `0.1–0.5 mm`** (mandatory for all handled steel, sheet metal, aluminium extrusions, and showcase hardware!).
- **Global Note:** Place the ISO 13715 edge symbol near the title block (e.g., `ISO 13715: -0.3` for external edges / `+0.3` for internal corner fillets) so fabricators do not leave razor-sharp laser-cut edges.

---

## 4. Screw Threads & Threaded Parts (ISO 6410-1 to 6410-3)

Never model or draw realistic helical thread geometry on 2D shop drawings — use ISO 6410 simplified representation:
- **External Threads (Bolts / Studs):** Major diameter = **thick continuous line (`01.2`)**; minor (root) diameter = **thin continuous line (`01.1`)**; end-view minor circle drawn as **¾ thin continuous circle** (open quadrant typically top-right).
- **Internal Threads (Tapped Holes):** Minor (tap drill) diameter = **thick continuous**; major (thread) diameter = **thin continuous** (¾ circle in end view); thread runout ends with a thick line across the hole.
- **Complete Thread Callout:** `[Thread Form & Size] × [Pitch if fine] - [Tolerance Class] - [Depth]`, e.g.:
  - `M10 × 25 DEEP (TAP DRILL Ø8.5 × 32 DEEP)`
  - `M8-6H THRU` (standard coarse pitch omitted unless fine pitch like `M10×1.25`)
  - `2× M6-6H, ⌴ Ø11 × 6.5 DEEP` (for socket head cap screws)

---

## 5. Gears, Springs & Rolling Bearings (ISO 2203, ISO 2162, ISO 8826)

- **Gears (ISO 2203):**
  - Tip circle = **thick continuous (`01.2`)**; pitch circle = **thin long-dashed dotted (`04.1`)**; root circle = **thin continuous (`01.1`)** (or omitted in unsectioned views).
  - Never draw individual gear teeth on full assembly drawings — supply a concise **Gear Data Table** (`Module m`, `Teeth z`, `Pressure Angle α`, `Pitch Dia d`, `Profile Shift x`, `Material/Hardness`).
- **Springs (ISO 2162-1 to 2162-3):**
  - Draw helical compression/extension/torsion springs in **simplified representation** (straight zigzag lines or end coils + centerlines) and accompany with a **Spring Data Box** (wire dia `d`, mean coil dia `D`, free length `L0`, solid length `Lc`, active coils `n`, spring rate `R`, end grinding).
- **Rolling Bearings (ISO 8826-1 & 8826-2):**
  - **General simplified representation (`ISO 8826-1`):** Rectangular outline with thin diagonal cross (`X`) inside the bearing section (sufficient for assembly drawings).
  - **Detailed simplified representation (`ISO 8826-2`):** Shows bearing type (deep-groove ball, angular contact, thrust, tapered roller) with standardized internal geometry without drawing individual rolling elements.
  - Always identify bearings by exact **ISO/manufacturer designation** (e.g., `6002-2RS`, `6204-ZZ`) and specify shaft/housing fits per ISO 286.

---

## 6. Pre-Issue Verification Checklist

- [ ] General surface texture (`ISO 21920-1`) and general edge deburring (`ISO 13715`) are stated near the title block.
- [ ] Every ISO 2553 weld symbol explicitly states `a` (throat) or `z` (leg), arrow/other side, process (`135`/`141`), and flush-grind (`G`) on exposed faces.
- [ ] No helical threads are drawn literally; all tapped holes include thread size, depth, and clearance/counterbore data.
- [ ] Gears, springs, and bearings use ISO simplified symbols paired with COTS designations or data tables.
- [ ] No unverified weld sizes, steel grades, or anchor ratings were guessed without calculation/submittal backing.
