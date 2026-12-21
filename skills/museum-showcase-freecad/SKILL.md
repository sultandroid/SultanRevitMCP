---
name: museum-showcase-freecad
description: >-
  End-to-end fabricator-grade BIM modeling, verification, ISO shop-drawing
  generation, and mechanism animation workflow for Glasbau Hahn (GBH) museum
  showcases in FreeCAD 26.3 (Aseer Museum Art project). Use whenever modeling,
  auditing, fixing, or generating workshop drawings for any Type 1 or other
  museum showcase in FreeCAD.
---

# Museum Showcase BIM Modeling & ISO Fabrication Workflow (FreeCAD 26.3)

Use this skill whenever modeling, auditing, or producing fabricator shop drawings for **Aseer Regional Museum** showcases (e.g., `12.05_SC_01`, `12.06_SC_01`, `12.06_SC_02`, `12.04_SC_*`, `11.03_SC_*`) based on **Glasbau Hahn (GBH)** drawings and material submittals.

Load the structured machine-readable rulebook and exact 1:1 mm profile coordinates from:
- [showcase_modeling_lessons.json](./references/showcase_modeling_lessons.json)

---

## 1. Live FreeCAD 26.3 Connection & File Safety Rules
1. **Operate Live via Bridge (`http://127.0.0.1:9875`):** Never kill or restart the user's open FreeCAD window. Send Python scripts via `POST /exec` using `exec(open(r"<scratch_script.py>").read())` (avoid complex PowerShell inline Python quoting).
2. **OneDrive Windows `MAX_PATH` (260-char) Safe Save:** Never call `doc.save()` directly on deep OneDrive paths (FreeCAD appends a 37-char UUID temp suffix). Always save via:
   ```python
   doc.saveCopy(tmp_short_path)
   shutil.copyfile(tmp_short_path, doc.FileName)
   ```
   Apply the same temp-file + `shutil.copyfile` pattern for `TechDrawGui.exportPageAsPdf()`.
3. **FreeCAD 26.3 API Gotchas:**
   - `Arch.makeStructure` has no `.Role` attribute in 26.3 — guard with `if hasattr(st, "Role"):` and set `st.IfcType`.
   - `InitGui.py` runs without `__file__`; resolve paths via `FreeCAD.getUserAppDataDir()`.
   - Restore original `Visibility`, `Transparency`, and `Placement` inside `try`/`finally` after any temporary inspection or animation script.

---

## 2. Structural Steel Modeling (100% Native BIM + EN 10219)
1. **Native BIM Members Only:** Model all steel as `Arch::Structure` linked to standard `EN 10219` / `ISO 5261` profile objects in `00_Steel_Profiles_and_Material` (`SHS 40x40x4`, `RHS 100x50x4`, `SHS 80x80x3`, material `Steel_S235_EN10219`). Never use generic `Part::Feature` boxes.
2. **Fabricator Consolidation & Equal Modular Bays:**
   - Equalize structural bays (e.g., `6 × 1383.33 mm = 8300 mm` with `2 mm` bolted splice gaps) and door bays (`3 × 2720 mm`, `5 mm` glass joints) to minimize unique cut marks.
   - Keep base rails, deck rails, front/back head rails, and bulkhead chords **continuous** wherever fabricatable; keep top frame datum dead-level (`Z = +2403.0 mm`).
   - Enforce **exact left–right symmetry** across the showcase centerline (`0` asymmetric members, brackets, levellers, or silica gel drawers).
3. **Detail E Base & Floor Fixation (Follow Design Exactly):**
   - Base rails at `Z = +55..+95 mm`; vertical posts seated **on top** at `Z = +95 mm` (never running down to `Z = 0`).
   - Add symmetric `M10` leveller feet (`MA-0024`, `Z = 0..55 mm`) + `L 50x50x6` floor fixation brackets + Hilti `HAS-U M10x190` anchors (`Z = -166..+18 mm`).
4. **Color-Code by Section Type & Zero-Clash Audit:** Verify `0.000 mm³` overlap across steel-to-steel, steel-to-plates, steel-to-door-gear, and steel-to-glazing/drawers.

---

## 3. Original GBH DWG Extraction & Exact Component Rules
**Never invent simplified boxes for proprietary GBH profiles.** Always convert the original GBH `.dwg` headlessly via AutoCAD Core Console (`accoreconsole.exe /i <copy.dwg> /s export_dxf.scr`) and extract exact 1:1 mm vertices (note: GBH Details B & D are drawn at **5:1 scale** — divide DXF coordinates by `5.0`).

Verify every showcase door & sealing assembly against these exact GBH rules:
1. **GBH Extruded Aluminium Glass-Holder Rail (`EN AW-6060 T66`):**
   - Exact **26-vertex twin-track profile (`20.75 × 77.0 mm`)**, bonded to the **rear face** of the glass via `1.50 mm` structural silicone (`MA-0033`) — **no front-face lip**.
   - Outer roller cavity (`27.0 × 13.75 mm`) with chamfered `7.5 mm` crown seat for `Ø25.4 × 8 mm` rollers (`0.3–1.3 mm` vertical, `1.3–4.5 mm` axial running clearance is normal & required).
   - Outer `4.0 × 12.0 mm` recess seats the **`L 20 × 15 × 3 mm`** aluminium retaining angle over a `2.0 mm` glass edge setting cushion. Bottom rail is the exact vertical mirror of top rail.
2. **2-Layer Laminated AR Security Glass (`MA-0036`, `EN 356 P4A`):**
   - Model explicitly as **`5.00 mm` inner pane + `1.52 mm` PVB interlayer (`Glass_PVB_Interlayer`) + `5.00 mm` outer pane = `11.52 mm`**.
3. **Airtight Gasket & Retaining Bar (`MA-0017`):**
   - Model as **hollow WHITE D-profile silicone** (`BSP Sipro 7.0 × 4.0 mm`, `0.50 mm` uniform wall + `0.50 mm` adhesive base, `60 Shore A`, **White** per approved sample — never a solid black box).
   - Always include the **`30.0 × 8.0 mm` `EN AW-6060 T66` Gasket-Holder Bar** behind it, seated flush on the hanger bracket flange (`0.000 mm³` overlap).
4. **2-Part Dust Brush Seals:**
   - Model as **`4.00 mm` brush pile + `1.00 mm` carrier backing = `5.00 × 19.24 mm`** bridging flush between glass front face and removable `13 mm MDF + 6 mm Corian` fascia rear face, matching symmetric door bay lengths.
5. **2-Stage Security Locking System (`MA-0026` + `MA-0022`):**
   - **Stage 1 (`MA-0026`):** `Abloy CL 291` key-retaining cylinder (`Ø16.7 × 44.3 mm`) + mounting holder, concealed behind magnetic fascia (`Ø25 mm` magnet catches).
   - **Stage 2 (`MA-0022`):** Mechanical cam lock (T-key) + **`Ø10 mm` horizontal stainless closing rod + half-round closures** inside the `C 30 × 71` roller channel (Stage 2 unlock + Stage 4 anti-fallback safety lock).
6. **Complete `BIM_Specs` Metadata:** Populate `Material_Code`, `Specification`, `Manufacturer`, `Standard`, `Datasheet_Ref`, and `Coating_Finish` on every component matching `07 - Material Submittals`.

---

## 4. ISO Fabricator Shop Drawings & Cutaway Product Animations
1. **Native FreeCAD TechDraw Sheets + Project Title Block:**
   - Use an A1 (`841 × 594 mm`) SVG project title block template (`ISO 128` First-Angle Projection, Client/PMC/Consultant/Contractor/Design/Specialist blocks, Revision Schedule, ISO standards block).
   - Create live-linked `TechDraw::DrawPage` sheets (`GA`, `Steel Fabrication`, `GBH Details`, `Security & Kinematics`, `BOM Spreadsheet`) and export native vector PDFs via `TechDrawGui.exportPageAsPdf()` (using a short local temp path to avoid Windows `MAX_PATH`).
   - Cite all applicable ISOs: `ISO 128`, `ISO 129-5`, `ISO 5261`, `ISO 2553`, `ISO 5845-1/-2`, `ISO 10721-2 / EN 1090-2 EXC2`, `ISO 13920-B/F`, `ISO 2768-mK`, `ISO 8501-1 (Sa 2½)`, `ISO 12944 (C2/C3 RAL 1013)`.
2. **Product-Director Mechanism Videos:**
   - Shoot from **inside/rear cutaway angles** with semi-transparent hanger/roller brackets (`55–72%`) and an **unobstructed open-end cross-section camera** (avoid adjacent bay fascia blocking the lens).
   - Keep the bonded `GBH 20.75×77` rail moving **with** the glass leaf during `+X` slide while the `C 30×71` roller carriage stays on the extended `Ø20` shafts.
   - Always inspect a storyboard contact sheet visually before delivering the MP4.
