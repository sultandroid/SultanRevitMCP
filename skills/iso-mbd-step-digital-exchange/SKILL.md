---
name: iso-mbd-step-digital-exchange
description: >-
  ISO 16792 (3D Model-Based Definition / PMI) and ISO 10303 (STEP AP214/AP242)
  standard — with ISO 16739-1 (IFC 4.3) BIM handoff alignment — for 3D digital
  product definitions, neutral CAD exchange, CNC/fabricator handoff packages,
  and cross-suite MCAD/BIM verification. Use whenever exporting STEP/IFC models,
  authoring 3D PMI/MBD views, or validating neutral geometry exchanges.
---

# ISO 3D Model-Based Definition (MBD) & Digital Exchange Standard

Governs 3D digital deliverables and neutral geometry exchange across FreeCAD, SolidWorks, NX, Creo, AutoCAD, Fusion, and Revit under **ISO 16792** (Digital Product Definition Data Practices), **ISO 10303** (STEP), and **ISO 16739-1** (IFC handoff).

---

## 1. 3D Model-Based Definition & PMI (ISO 16792)

When delivering a 3D CAD model as an engineering/fabrication master (Model-Based Definition, MBD) or hybrid 3D + simplified 2D package:

- **Model-as-Master Governance:** State explicitly in the model attributes and accompanying drawing/transmittal whether the **3D CAD dataset is the geometric master** (supplemented by key inspection drawings) or whether **2D drawings govern**.
- **Annotation Planes:** Organize all 3D Product Manufacturing Information (PMI — dimensions, ISO 1101 GD&T frames, ISO 5459 datums, ISO 21920-1 surface finish, ISO 2553 welds, and notes) on clean, orthogonal **annotation planes** parallel to primary model faces. Never let 3D annotations float skewed or buried inside solid bodies.
- **Saved Views (Capture Views):** Provide a standardized set of named saved views so any downstream viewer or fabricator can inspect without guesswork:
  1. `01_ISO_OVERVIEW` (clean 3D assembly/part orientation)
  2. `02_DATUMS_AND_ENVELOPE` (primary A/B/C datums + critical overall dimensions)
  3. `03_DETAIL_PMI_*` (dedicated views per functional subsystem, mounting interface, or machining setup)
  4. `04_SECTION_CUT_*` (internal clearances, gaskets, fasteners, glazing seats)
  5. `05_NOTES_AND_BOM` (screen-aligned general tolerances, material/coating specs, revision metadata)
- **Associativity:** Every 3D PMI annotation must remain **semantically associated** to its exact B-Rep face, edge, or feature set (never unlinked floating 3D text).
- **Zero-Redundancy Rule:** Do not duplicate full PMI across multiple views; assign each requirement to one clear saved view and reference general tolerances (`ISO 22081` / `ISO 2768-mK`) in the notes view.

---

## 2. Neutral 3D CAD Exchange — STEP (ISO 10303)

Use **STEP** as the primary neutral B-Rep exchange format for mechanical, metalwork, CNC, glazing, and showcase fabrication handoffs (never send lossy STL/OBJ meshes for precision fabrication):

| Application Protocol | File Extension | When to Use |
| :--- | :---: | :--- |
| **AP242 (ISO 10303-242)** *(Preferred)* | `.stp` / `.step` | Modern default: preserves exact B-Rep solids, assembly hierarchy, XCAF colors/layers, metadata, kinematics, and semantic 3D PMI (ISO 16792). |
| **AP214 (ISO 10303-214)** | `.stp` / `.step` | Broad legacy compatibility for assemblies, colors, and layers when a fabricator's CAM/CNC software does not yet import AP242. |
| **AP203 (ISO 10303-203)** | `.stp` / `.step` | Basic geometry-only fallback (avoid unless explicitly requested — drops colors and modern PMI). |

**STEP Export & Verification Protocol:**
1. **Units & Coordinate Origin:** Export strictly in **millimetres (`mm`)** aligned to a documented project/assembly datum origin (`0,0,0` at FFL / centerline / corner datum).
2. **Clean Assembly Tree:** Name every solid and sub-assembly with meaningful fabrication marks (`ST-01_BaseRail`, `GL-01_OuterPane`) matching the ISO 7573 BOM — never leave `Solid001`, `Body`, or `Cut014`.
3. **Zero-Defect B-Rep Validation:** Before issuing any `.step` file, verify:
   - **Manifold watertight solids** (zero open shells, zero self-intersections, zero degenerate/sliver faces).
   - **Zero unintended clashes** (`0.000 mm³` interference across steel, glass, hardware, and gaskets, except documented intentional press/gasket compression).
   - **Mass / bounding-box sanity check** against the native CAD model (e.g., via `gemcad_check_step` and `gemcad_viewer_open`).
4. **Preserve Native Source:** The native parametric CAD file (`.FCStd`, `.SLDPRT`/`.SLDASM`, `.prt`, `.rvt`, `.dwg`) remains the editable source of truth; `.step`, `.dxf`, and `.pdf` are derived controlled outputs.

---

## 3. BIM / AEC Open Exchange Bridge — IFC (ISO 16739-1)

When handing off fabrication or architectural models into a BIM coordination environment (Revit / Navisworks / BIMcollab):
- Export to **IFC 4.3 (`ISO 16739-1:2024`)** or **IFC 4 Reference View / Design Transfer View** (or **IFC 2x3 CV 2.0** only if mandated by the project BEP).
- Map every component to its **true IFC class** (`IfcMember`, `IfcColumn`, `IfcPlate`, `IfcDoor`, `IfcWindow`, `IfcFurniture`, `IfcCovering`, `IfcLightFixture`) — avoid dumping all custom items into generic `IfcBuildingElementProxy`.
- Populate standard `Pset_*` property sets, `Material`, `FireRating`, `LoadBearing`, `IsExternal`, and unique `Tag`/`Mark` matching schedules and drawings.
- Verify shared coordinates, project north, and clean geometry in an independent viewer before transmittal; log coordination issues via **BCF 2.1**.

---

## 4. Release Package Manifest (Transmittal Integrity)

Bundle digital deliverables in a self-contained, auditable release folder containing:
1. **Native Master Model(s)** (when contractually required)
2. **Neutral Exchange Model(s):** `.step` (AP242/AP214) and/or `.ifc`
3. **2D Controlled Drawings:** Vector `.pdf` (true plotted scale) + `.dwg`/`.dxf` (if required)
4. **BOM & Verification Evidence:** `.csv`/`.xlsx` parts list + clash/B-Rep check report + transmittal/manifest listing file names, revisions, units, coordinate datum, and SHA-256 hashes.

---

## 5. Pre-Issue Verification Checklist

- [ ] Export protocol (`STEP AP242`/`AP214` or `IFC 4.3`) matches fabricator/consultant requirements and BEP.
- [ ] Units are `mm` and origin/datum matches the 2D drawings and project coordinates.
- [ ] Every part/sub-assembly in the STEP/IFC tree carries a clean BOM-matching name and proper IFC class.
- [ ] B-Rep integrity, volume/mass, and zero-clash checks pass on the exported file (re-opened independently).
- [ ] 3D PMI saved views (if MBD) are legible, semantically linked, and uncluttered.
- [ ] Release package includes revision, status, units, and checksum manifest.
