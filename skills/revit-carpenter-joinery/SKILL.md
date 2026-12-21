---
name: revit-carpenter-joinery
description: Master architectural carpenter and joiner standard for bespoke museum counters, setwork, casework, and custom furniture in Autodesk Revit. Always load and follow before modeling, modifying, detailing, or auditing any reception counter, joinery piece, cabinet, bench, showcase, or bespoke millwork.
---

# Master Architectural Carpenter & Joinery Standard (Revit)

Follow this standard whenever modeling, modifying, detailing, or reviewing bespoke furniture, reception counters, cabinets, setwork, wall joinery, or shop drawings in Revit.

## 1. Design & Logo Preservation Rule (Non-Negotiable)
1. **Never overwrite or redesign an approved architectural/interior piece** when modifying functional ergonomics (such as adding a 2-level counter height or rear storage).
2. **Always preserve the original approved silhouette, proportions, materials, and logo/artwork families** (e.g., bilingual calligraphy, emblems, sculpted reliefs, illuminated display inserts).
3. When an existing Revit family already contains the approved geometry and 3D vector logos (such as `HKU - Reception counter with applied artwork`), **retain that family and adjust only its height/level parameters** (or attach precision rear/internal joinery assemblies cleanly to it) rather than replacing it with generic boxes.
4. Always cross-check against the approved client renders (`01_Design/Renders_PDF` and `01_Design/Renders_Photos`) before finalizing geometry.

## 2. True Multi-Layer Carpenter Construction (Substrate vs. Finish)
Never model bespoke joinery as monolithic undifferentiated blocks. Separate structural core from architectural finish cladding:
- **Structural Carcass / Substrate:** `18 mm` birch plywood or moisture-resistant MDF (`MR-MDF`), screwed & dowelled, backed by a concealed welded **SHS `40×40×3 mm`** (or `50×30×3 mm`) steel cantilever subframe for unsupported spans, stone claddings, or heavy visitor transaction ledges.
- **Architectural Wood Veneer Panels:** `18–19 mm` MR-MDF core + `0.6 mm` book-matched architectural hardwood veneer + **`2 mm` solid hardwood lipping** on all exposed edges with `1.5–2 mm` eased/chamfered arris (zero raw substrate edge ever exposed).
- **Stone / Solid-Surface Cladding:** `20–30 mm` honed limestone, travertine, or solid-surface countertops and aprons fixed with concealed stainless steel Z-clips / structural silicone over waterproofed marine-ply backing; heavy plinth bases (`20–30 mm` split or honed volcanic basalt) anchored mechanically to a recessed steel/ply sub-plinth.

## 3. Professional Material-to-Material Joints (Zero Raw Butt Joints)
Every transition between dissimilar materials MUST be detailed as a master carpenter builds it:
- **Wood-to-Stone / Stone-to-Plaster / Veneer-to-Stone:** ALWAYS insert a recessed **`5×5 mm` to `6×10 mm` anodised dark-bronze or matte-black aluminium shadow-gap angle (`L 15×15×2 mm`)** between dissimilar materials. Never butt wood veneer raw against stone or plaster.
- **Outside Corners & Waterfall Returns:** Detail **45° mitred waterfall joints** reinforced internally with concealed Lamello Clamex / steel corner L-brackets and hardwood spline keys — never exposed butt-joint end-grain.
- **Floor Contact & Moisture Isolation:** Never sit veneered panels or MDF directly on finished flooring. Always detail a recessed **`80–100 mm` toe-kick plinth** (set back `40–80 mm` from front/rear faces) with a **`15–16 mm` recessed dark floor shadow reveal**, EPDM moisture barrier strip, and concealed adjustable stainless levelling feet (`M10` gliders).
- **Stepped Two-Level Counter Interface (`900 mm` Visitor / `750 mm` Staff):**
  - Separate the lower worktop (`815–850 mm`) and upper `900 mm` visitor transaction cap with a crisp **`5–10 mm` recessed dark-bronze shadow reveal**.
  - Maintain a **`4 mm` continuous shadow reveal** between the `750 mm` staff desktop underside (`Z = 710 mm`) and the tops of under-desk drawer pedestals (`Z = 706 mm`) and rear carcass panels.
- **Recessed Display Inserts / Lightboxes:** Frame flush illuminated glass/acrylic display trays with a **`6–8 mm` mitred brushed-brass or bronze bezel** and removable service access from below for LED driver maintenance.

## 4. Cabinetmaking Hardware, Reveals & Ergonomics (ISO 9241)
- **Drawer & Door Reveals:** Uniform **`2–3 mm` horizontal and vertical reveals** between adjacent fronts (`4 mm` at top shadow gap under worktops).
- **Pulls & Locks:** `45°` top-edge finger-pull chamfers or recessed brushed-brass J-pulls; concealed full-extension soft-close runners (Blum Tandembox or approved equal); cylinder gang-locks on staff security drawers.
- **Reception Desk Ergonomics:**
  - **Visitor Transaction Level:** **`+900 mm`** (`90 cm`) FFL.
  - **Staff Working Desk Level:** **`+750 mm`** (`75 cm`) FFL (`40 mm` laminated/veneered top, `550–600 mm` clear working depth).
  - **Knee-Well Clearance:** Minimum **`650 mm` clear height** (`Z = 0..650 mm`) and **`530–600 mm` clear width** per seated operator; under-desk sliding keyboard trays mounted at `Z = 650 mm` on ball-bearing slides.
  - **Staff Circulation Aisle:** Minimum **`900–1000 mm`** clear behind the staff desktop edge, shown with **halftone staff task chairs** (`halftone: true`) centered on each knee-well.

## 5. Concealed MEP & Wire Management (Staff Side)
Every staffed reception counter or desk MUST include modeled, serviceable wire management:
- **Flush Desktop Grommets:** `Ø60 mm` brushed-brass cable grommets centered per workstation (`~85–100 mm` from rear modesty face).
- **Under-Desk Cable Trough:** Continuous folded-steel powder-coated U-trough (`120×100 mm`) below desktop for surge strips, PSU bricks, and Cat6A patch looms.
- **Power & Data Boxes:** Recessed 4-gang switched power + dual Cat6A RJ45 data boxes accessible inside each workstation knee-well / service zone.
- **Ventilated CPU / UPS / NVR Bay:** Dedicated lockable or magnetic-access cabinet (`450–460 mm` wide) with bottom intake and top exhaust ventilation louvres + adjustable shelf + rear cable pass-through.
- **Vertical Floor Cable Risers:** Concealed `60×40 mm` vertical spines dropping directly to floor-slab power/data outlets.

## 6. Joinery Fabrication Shop Drawings (ISO 128 Compliance)
Combine this skill with `revit-iso128-drawings`:
- **4 Mandatory Fabrication Views:**
  1. **Enlarged Plan (`1:20`)** showing overall dimensions, logo/lightbox setout, desktop grommets, concealed rear drawer layout (dashed), and halftone staff chairs.
  2. **Visitor Front Elevation (`1:20`)** showing the exact preserved design, logos, material breaks, shadow gaps, and recessed plinth.
  3. **Staff Rear Elevation (`1:20`)** showing the `750 mm` desktop, lockable 3-drawer pedestals with `3 mm` reveals, ventilated CPU/UPS bay, sliding keyboard trays, cable trough, power/data boxes, and vertical floor cable spines.
  4. **Typical Cross-Section (`1:10` / `1:15`)** cutting through both levels (`900 mm` visitor / `750 mm` staff), concealed SHS steel brackets, 45° mitred waterfall joints, `5 mm` bronze shadow gaps, plinth moisture reveal, and wire trough.
- **Callouts & Joint Specs:** Tag every material transition (`5×5 mm bronze shadow gap`, `45° mitred waterfall joint`, `2 mm solid oak lipping`, `16 mm floor shadow plinth`, `SHS 40×40×3 concealed bracket`, `3 mm drawer reveal`).
- **Visual QA:** Always export and visually inspect every joinery sheet (`export_view_image` + `read_file`) to confirm logos, joints, shadow gaps, and zero text overlap before saving.
