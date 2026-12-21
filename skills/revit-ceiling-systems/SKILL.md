---
name: revit-ceiling-systems
description: >-
  Standard architectural suspended flat gypsum board ceiling system for Revit
  projects: +300 mm wall-fixed structural steel ceiling frame for low-level
  ceilings, standard galvanized C-channel & Omega furring suspension grid
  (EN 13964 / ASTM C645), acoustic rockwool, and 15x15 mm extruded aluminium
  perimeter shadow-gap trim. Always load before modeling, auditing, or detailing
  flat gypsum ceilings in Revit.
---

# Standard Flat Gypsum Ceiling Systems (+300 mm Steel Frame, C/Omega & Shadow Gap)

Apply this standard unconditionally to **all flat gypsum board ceilings** in exhibition halls, museum interiors, retail arcades, and back-of-house spaces.

---

## 1. Low-Level Flat Ceilings (Unified Level 2 at `+4.500 m`) — Mandatory `+300 mm` Wall-Fixed Steel Frame
All low-level halls share **one uniform Level 2 ceiling datum at `+4.500 m` FCL** (do not split low halls across different heights such as `+4.000 m` and `+4.500 m`). Because low-level flat ceilings sit far below high roof/tent structures (`+8.725 m` to `+10.725 m`), **never hang low-level ceilings directly from high roof purlins with excessive drop rods**. Always construct a dedicated wall-supported steel framing deck exactly **`+300 mm` above the finished gypsum soffit (`+4.800 m`)**:

1. **Wall-Fixed Perimeter Steel Ledger:**
   - Profile: **`RHS 80×40×3 mm`** (S275 / S355 painted anti-rust grey) running continuously around all enclosing partition walls at **`FCL + 300 mm`** (soffit of steel = `FCL + 300 mm`).
   - Fixing: Bolted directly through the wall cladding into internal **`SHS 150×100×3 mm`** structural wall studs using **`L 75×75×6 mm`** steel angle cleats and **`2× M10` Grade 8.8 through-bolts** `@ 1200 mm c/c` max.
2. **Primary Spanning Steel Frame Beams:**
   - Profile: **`RHS 100×50×3 mm`** (S275) spanning the short room direction between opposite wall ledgers at **`1200 mm c/c`**, soffit flush at **`FCL + 300 mm`** (`top at FCL + 400 mm`).
   - Connection: Welded or bolted (`L 75×75×6` end cleats + `2× M10` bolts) to the perimeter wall ledger.
   - Serviceability: Maximum deflection **`L / 360`** under ceiling dead load + MEP/lighting fixtures (upsize to `RHS 120×60×4` for clear spans `> 4.5 m`).
3. **3D BIM Modeling Requirement (`Structural Framing`):**
   - Model the actual 3D wall-fixed perimeter ledgers and spanning beams (`RHS 80×40×3` + `RHS 100×50×3`) in the `Structural Framing` category at exact elevation `Z = FCL + 300 mm` so they appear accurately in building sections (`A-301`/`A-302` in halftone) and clash-detection checks.

---

## 2. Standard Suspended Gypsum Board Grid (All Flat Ceilings — EN 13964 / ASTM C645)
Apply the exact same standard galvanized suspension system to **ALL flat ceilings** (both low-level ceilings hung from the `+300 mm` steel frame AND high-level `+8.500 m` flat ceilings hung from the roof/tent eave structural chord):

| Layer | Component | Standard Specification | Spacing / Fixing |
|---|---|---|---|
| **1** | **Suspension Hangers** | Galv. `M6` threaded rod or `Ø4 mm` heavy wire rod + steel beam clamp & adjustment spring clip | **`1200 × 1200 mm c/c`** |
| **2** | **Primary C-Channels** | Standard galvanized steel **`C 38×12×0.9 mm`** (`MF7` / `CD`) | **`1200 mm c/c`** (max `600 mm` from walls) |
| **3** | **Omega Furring Channels** | Standard galvanized steel **`Ω 50×22×0.6 mm`** (`MF5` / hat profile) perpendicular to C-channels | **`400 mm c/c`** w/ galv. C-to-Omega cross-lock clips |
| **4** | **Acoustic Insulation** | **`50 mm`** mineral rockwool blanket (`45 kg/m³`) laid continuously over Omega grid | Uncompressed, cut neatly around downlights |
| **5** | **Gypsum Board Lining** | **`12.5 mm`** tapered-edge regular (or MR in wet/MEP zones) gypsum plasterboard | `25 mm` bugle-head drywall screws `@ 200 mm c/c` (`150 mm` at edges), staggered joints |
| **6** | **Surface Finish** | Paper joint tape + 2× skim coat + 1× alkali-resistant primer + 2× low-VOC matte acrylic paint | Level 4 / Level 5 gallery lighting finish |

---

## 3. Perimeter Shadow-Gap Trim System (Zero Raw Wall-Ceiling Butt Joints)
Every flat gypsum ceiling perimeter MUST terminate in a crisp recessed architectural shadow gap rather than a raw taped corner joint:
- **Profile:** Extruded aluminium stepped shadow-gap wall angle (**`MF6A` / `20×15×1.2 mm`**), factory matte-black anodized or powder-coated (`RAL 9005`).
- **Shadow Reveal Geometry:** **`15 × 15 mm`** continuous recessed dark shadow channel around all perimeter walls and columns.
- **Fixing & Movement Tolerance:**
  - Screw-fix the vertical leg of the aluminium shadow-gap angle through the wall gypsum into wall studs (`SHS 150×100`) at **`400 mm c/c`**.
  - Seat the `12.5 mm` ceiling gypsum board onto the lower horizontal lip leaving a **`5 mm` thermal/deflection expansion clearance** from the vertical step face (finish board edge with skim coat lip).
  - Never fix the ceiling Omega furring directly to the wall perimeter shadow angle (floating perimeter prevents seismic/thermal cracking).

---

## 4. Mandatory IFC Detail Sheet (`A-502` Standard — Combine with `revit-iso128-drawings`)
Every project containing flat gypsum ceilings MUST include a pure monochrome **ISO 128** Ceiling Standards Detail Sheet (`A-502`) featuring:
1. **Detail 01 (`1:10`):** Full cross-section showing `175 mm` partition wall (`SHS 150×100`), `+300 mm` wall-fixed `RHS 80×40` ledger + `L 75×75×6` cleat (`2× M10`), `RHS 100×50` spanning beam, `M6` hanger rod, `C 38×12`, `Ω 50×22`, `50 mm` rockwool, `12.5 mm` gypsum board, and `15×15 mm` shadow gap — dimensioned in **ISO 129-1 Technical Blue**.
2. **Detail 02 (`1:2`):** Enlarged fabricator blow-up of the **`15×15 mm` Extruded Aluminium Shadow-Gap Trim (`MF6A`)**, `5 mm` expansion gap, `12.5 mm` gypsum board, `25 mm` screw, `Ω 50×22` hat profile, C-to-Omega clip, and `C 38×12` channel.
3. **Detail 03 (`1:20`):** Reflected steel framing & `1200 × 400 mm` C/Omega suspension grid layout plan showing beam bays (`1200 c/c`), C-channels (`1200 c/c` dashed), Omega furring (`400 c/c`), hanger points (`1200×1200`), and perimeter shadow gap.
4. **Compact Monochrome ISO 128 Schedule (`1:1`):** Zero color fills/swatches — pure black ISO 128 table listing all 9 ceiling components + room-by-room flat ceiling zone schedule (`CLG-L1` at `+4.500 m` for all low halls, `CLG-H1` at `+8.500 m` for high halls) + concise engineer-written General Notes.
