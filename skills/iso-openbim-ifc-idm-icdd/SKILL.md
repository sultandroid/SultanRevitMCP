---
name: iso-openbim-ifc-idm-icdd
description: >-
  ISO 16739-1 (IFC 4 / IFC 4.3), ISO 29481 (Parts 1–3 IDM / idmXSD), and
  ISO 21597 (Parts 1–2 ICDD) openBIM data exchange standards — paired with
  buildingSMART BCF and IDS. Use whenever configuring IFC exports, auditing
  IFC entity/property mapping, defining Exchange Requirements (IDM), packaging
  ICDD linked containers, writing IDS audit rules, or logging BCF clash issues.
---

# ISO openBIM Exchange Standard (IFC, IDM, ICDD, BCF & IDS)

Governs vendor-neutral openBIM exchange, workflow specification, linked container delivery, automated model checking, and issue collaboration under **ISO 16739-1 (IFC)**, **ISO 29481-1..3 (IDM)**, **ISO 21597-1..2 (ICDD)**, **BCF**, and **IDS**.

---

## 1. IFC Open Data Schema & Export Rules (ISO 16739-1)

Use **IFC 4.3 (`ISO 16739-1:2024`)** or **IFC 4** as the default neutral BIM schema (use **IFC 2x3 CV 2.0** only when mandated by legacy client software or BEP).

- **Model View Definition (MVD) Selection:**
  - **Reference View (`IFC4 RV` / `IFC4.3 RV`):** Default for coordination, clash detection, QTO, and client review (clean tessellated/extruded read-only geometry).
  - **Design Transfer View (`IFC4 DTV`):** Only when the recipient must edit/convert parametric geometry downstream.
- **Mandatory Spatial Hierarchy:** Every IFC file must carry a clean, unbroken spatial tree:
  `IfcProject` → `IfcSite` → `IfcBuilding` (or `IfcFacility`) → `IfcBuildingStorey` (exact elevation matching `FFL`) → `IfcSpace` / Elements.
- **Strict IFC Class Mapping (Zero Proxy Dumping):**
  - Never allow custom Revit families, `DirectShape`, `Generic Models`, or FreeCAD `Part::Feature` solids to export blindly as `IfcBuildingElementProxy` when a real IFC class exists:
    - Structural frames/posts/rails → `IfcMember` / `IfcColumn` / `IfcBeam` / `IfcPlate`
    - Doors & showcase glass doors → `IfcDoor` (predefined type `DOOR` / `TRAPDOOR`)
    - Glazed partitions / showcases / display units → `IfcFurniture` / `IfcCurtainWall` / `IfcWindow` / `IfcPlate` (`GLAZING`)
    - Suspended ceilings & gypsum bulkheads → `IfcCovering` (`CEILING` / `CLADDING`)
    - Lighting, Gobo projectors, electrical DBs → `IfcLightFixture`, `IfcElectricDistributionBoard`, `IfcOutlet`
- **Standard Property Sets (`Pset_*`):** Map model parameters into standard `Pset_*` groups (e.g., `Pset_WallCommon`, `Pset_DoorCommon`, `Pset_FurnitureTypeCommon`) with `Reference`, `IsExternal`, `LoadBearing`, `FireRating`, and `AcousticRating`. Use custom `Pset_Project_*` only for truly project-specific fields.
- **Export Verification:** Always open the exported `.ifc` in an independent viewer (e.g., Solibri, BIMvision, BlenderBIM/Bonsai, or FreeCAD) to verify spatial hierarchy, coordinates, classes, materials, and `IfcGUID` persistence before transmittal. Native `.rvt`/`.FCStd` stays the editable master.

---

## 2. Information Delivery Manual — IDM (ISO 29481-1 to 29481-3)

Define structured repeatable BIM exchanges between teams using the three-part **IDM** framework:
1. **Process Map (`ISO 29481-1`):** BPMN workflow showing actors, milestones, decision gates, and data exchanges (e.g., *Exhibition Designer → Joinery/Showcase Fabricator → MEP Coordinator → Consultant Review*).
2. **Exchange Requirements (`ER`):** Plain-language + structured list of exactly what geometry, properties, and documents are required at each process handoff (aligned with `ISO 7817-1` Level of Information Need).
3. **Interaction Framework & Data Schema (`ISO 29481-2` & `ISO 29481-3`):** Define sender/receiver roles, request/acceptance transactions, and machine-readable `idmXSD` definitions so exchanges are auditable and repeatable.

---

## 3. Information Container for Linked Document Delivery — ICDD (ISO 21597-1 & 21597-2)

When delivering a multi-file handover package where 3D BIM models must stay explicitly linked to 2D PDFs, schedules, datasheets, and inspection records, package as an **ICDD container (`.icdd`, ZIP-based)**:
- **Part 1 (`ISO 21597-1` Container Structure):**
  - `index.rdf`: Container metadata, creator, version, and document manifest.
  - `Payload documents/`: IFC models, STEP files, PDF shop drawings, CSV BOMs, test certificates.
  - `Payload triples/`: RDF linksets connecting specific `IfcGUID` elements to their exact datasheet PDFs, drawing sheets, or inspection photos.
- **Part 2 (`ISO 21597-2` Link Types):** Use typed semantic links (`DirectedLink`, `Directed1toNLink`, `IsIdenticalTo`, `Controls`, `HasPart`, `Elaborates`, `Supersedes`) so downstream systems can trace every element to its evidence without manual searching.

---

## 4. Automated Auditing (IDS) & Issue Tracking (BCF)

- **Information Delivery Specification (`IDS 1.0` — buildingSMART):**
  - Encode project BEP/EIR requirements into `.ids` XML rules (`Applicability`: IFC entity/predefined type/classification → `Requirements`: required `Pset` property, material, classification, or naming regex).
  - Run automated IDS checks on every `.ifc` before changing CDE status from `WIP` to `SHARED` or `PUBLISHED`.
- **BIM Collaboration Format (`BCF 2.1` / `BCF 3.0`):**
  - Never report 3D clashes solely in unlinked screenshots or chat text — issue structured `.bcfzip` topics (`node tools/bcf.mjs issues.json out.bcfzip` in `SultanRevitMCP`).
  - Every BCF topic must include: **Title**, **TopicType** (`Clash`, `Clearance`, `Info`, `Error`), **Status**, **Priority**, **AssignedTo**, exact **`IfcGUID`s** of involved elements, **3D Camera Viewpoint**, and a clear **Snapshot PNG**.
  - Flag every hard clash (`> 0 mm³`) and every sub-threshold clearance violation (e.g., `< 80 mm` MEP/structure flag) as a tracked BCF topic until resolved and closed.

---

## 5. Pre-Issue Verification Checklist

- [ ] IFC version (`IFC 4.3` / `IFC 4`) and MVD match the project BEP and transmittal note.
- [ ] Spatial hierarchy (`Site → Building → Storey → Space`) and shared coordinates verify cleanly in an independent IFC viewer.
- [ ] Zero avoidable `IfcBuildingElementProxy` exports; `Pset_*` properties and `IfcGUID`s are intact.
- [ ] Automated IDS ruleset passes (or documented exceptions are logged).
- [ ] All coordination clashes and clearance flags are packaged as BCF topics with `IfcGUID`s and camera viewpoints.
- [ ] Multi-document handovers maintain explicit element-to-document traceability (ICDD where required).
