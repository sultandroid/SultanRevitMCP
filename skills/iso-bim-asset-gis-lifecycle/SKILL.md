---
name: iso-bim-asset-gis-lifecycle
description: >-
  ISO 81346-12 (RDS-CW reference designations), ISO 23262 (GIS/BIM
  interoperability), ISO 15686-4 (service life planning using BIM), ISO 55000
  (asset management alignment), ISO 13567 (BIM-to-CAD layer mapping), and COBie
  FM handover standard. Use whenever setting up georeferencing/shared
  coordinates, asset tagging/RDS codes, service-life data, COBie/AIM handover
  packages, or BIM-to-DWG layer exports.
---

# ISO BIM Reference Designations, GIS, Asset Lifecycle & Handover Standard

Governs cross-lifecycle BIM coordination, geospatial alignment, standardized system tagging, service-life data, Facility Management handover, and clean CAD layer extraction under **ISO 81346-12, ISO 23262, ISO 15686-4, ISO 55000, ISO 13567**, and **COBie**.

---

## 1. Reference Designation Systems for Construction Works (ISO 81346-12 / RDS-CW)

When a project requires unambiguous, machine-readable equipment, system, and spatial identifiers (especially MEP, BMS, industrial, and museum technical systems), structure tags using **ISO 81346-12** aspect prefixes:

| Prefix | Aspect | Meaning | Example |
| :---: | :--- | :--- | :--- |
| **`=`** | **Function** | *What* system/function it performs | `=HVA01` (HVAC System 01), `=ELP02` (Power Distribution 02) |
| **`-`** | **Product** | *Which* physical component/unit | `-AHU01` (Air Handling Unit 1), `-DB03` (Distribution Board 3), `-SC01` (Showcase 01) |
| **`+`** | **Location** | *Where* it sits spatially | `+B01.GF.R12` (Building 01, Ground Floor, Room 12) |

- **Combined Full Reference:** `+B01.GF.R12=ELP02-DB03` uniquely identifies Distribution Board 03, serving Power System 02, located in Building 01 Ground Floor Room 12 — eliminating duplicate `"DB-1"` collisions across buildings and disciplines.

---

## 2. GIS & BIM Interoperability / Georeferencing (ISO 23262)

Keep site GIS data (`CityGML`, shapefiles, survey DWGs, topography) and building BIM models (`Revit`, `IFC`, `FreeCAD`) locked to one verified coordinate contract:
1. **Explicit Coordinate Reference System (CRS):** Record the exact EPSG code (e.g., `UTM Zone 37N / WGS84` or local KSA `Ain el Abd / UTM` / `SANSRS`) and vertical datum (`MSL` / `EGM96`) in the BEP and `IfcMapConversion` / `IfcProjectedCRS`.
2. **Project Base Point vs. Survey Point:**
   - Keep modeling geometry near the **Internal Origin (`0,0,0`)** (within `< 10 km` in Revit) to avoid floating-point graphics and boolean inaccuracies.
   - Store real-world Easting (`E`), Northing (`N`), Elevation (`Z`), and **True North** rotation angle on the **Survey Point** (`acquire_coordinates` / shared coordinates).
3. **Consistent Scale & Units:** Verify metre-to-millimetre conversion (`1 m = 1000 mm`) and grid convergence / scale factor whenever linking survey or GIS terrain into BIM — never eyeball or manually nudge linked models.

---

## 3. Service Life Planning Using BIM (ISO 15686-4)

Embed durability and replacement-cycle intelligence into key architectural, MEP, and exhibition/showcase components so owners can plan lifecycle maintenance (LCC/OPEX):
- Record for maintainable/replaceable components (e.g., silicone airtight gaskets, silica gel cassettes, LED drivers/Gobo projectors, HVAC fans, coatings, waterproofing membranes):
  - **Reference Service Life (`RSL`):** Expected baseline years (e.g., `10 yr` gaskets/LED drivers, `25 yr` laminated glass/powder-coated steel, `50 yr` primary structure).
  - **Estimated Service Life (`ESL`):** Adjusted for local environment (e.g., KSA desert UV/heat exposure, coastal corrosion `ISO 12944 C3/C4`, museum climate control `20°C / 50% RH`).
  - **Inspection & Replacement Interval:** Scheduled maintenance cycle (`Annual`, `5-Year`) and required spares/consumables.

---

## 4. Asset Management & COBie Handover (ISO 55000 & ISO 19650-3)

Bridge construction delivery (`PIM`) cleanly into organizational Asset Management (`AIM` under **ISO 55000** & **ISO 19650-3**):
- **Maintainable Asset Register:** Identify which BIM elements are tracked operational assets (do **not** flood FM databases with non-maintainable screws, mortar, or drywall studs — focus on equipment, doors/locks, lighting, HVAC/MEP, fire systems, finishes, and specialty showcases).
- **COBie Structured Hierarchy:** Verify every asset maps cleanly across the core COBie relationships before export:
  `Facility` → `Floor` → `Space` → `Zone` → `Type` (shared specs, manufacturer, warranty, replacement cost, expected life) → `Component` (unique instance Mark, Serial Number, BarCode/QR, Installation Date, Space link) → `System` (functional grouping) → `Document` / `Spare` / `Job`.
- **Single Source of Truth:** Generate COBie / asset schedules directly from the verified BIM model parameters — never maintain disconnected hand-edited spreadsheets that drift from the as-built `AIM`.

---

## 5. BIM-to-CAD Layer Extraction (ISO 13567)

Whenever exporting 2D DWG/DXF deliverables from a BIM model (Revit / FreeCAD) for contractors, authorities, or CNC shops:
- Configure an explicit **Export Layer Mapping Table** adhering to **ISO 13567** (`<Agent>-<Element>-<Presentation>[-<Status>]`, e.g., `A-WALL-M-N`, `S-GRID-T`, `E-LITE-S`) or the client's contracted CAD layer table.
- Verify that cut vs. projection lineweights, hatching layers (`*-H`), text/annotations (`*-T`), and existing/halftone elements (`*-E`) map cleanly with **zero production geometry dumped onto layer `0` or `Defpoints`**.

---

## 6. Pre-Issue Verification Checklist

- [ ] Project CRS (EPSG), vertical datum, Survey Point, and True North rotation are documented and aligned across all federated models (`ISO 23262`).
- [ ] Maintainable systems and assets carry unique, collision-free tags / `ISO 81346-12` RDS codes where specified.
- [ ] Key maintainable components carry service-life (`RSL`/`ESL`) and maintenance interval parameters (`ISO 15686-4`).
- [ ] COBie / AIM asset handover tables link cleanly (`Facility → Floor → Space → Type → Component`) with zero orphan elements (`ISO 55000`).
- [ ] BIM-to-DWG exports follow mapped `ISO 13567` layers with zero unmapped geometry on layer `0`.
