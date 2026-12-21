---
name: iso-bim-classification-data-templates
description: >-
  ISO 12006-2, ISO 12006-3, ISO 23386, ISO 23387, ISO 22014, and ISO 16757 BIM
  classification, data dictionaries (bSDD), product data templates (PDT), BIM
  object libraries, and MEP electronic product catalogues standard. Use whenever
  classifying BIM elements, authoring Revit/FreeCAD families or object libraries,
  defining shared parameters, or structuring manufacturer product data.
---

# ISO BIM Classification, Data Dictionaries & Object Library Standard

Governs consistent element classification, shared parameter governance, Product Data Templates, BIM family authoring, and MEP product catalogues under **ISO 12006-2, ISO 12006-3, ISO 23386, ISO 23387, ISO 22014, ISO 16757**, and **buildingSMART bSDD**.

---

## 1. Construction Classification Framework (ISO 12006-2)

Every modeled construction object must carry a consistent classification code aligned to the project's chosen **ISO 12006-2**-compliant system (confirm in BEP — typically **Uniclass 2015** for international/UK-aligned projects, **OmniClass / CSI MasterFormat** for US/KSA projects):

| ISO 12006-2 Facet | Uniclass 2015 Table | Typical Use in Deliverables |
| :--- | :---: | :--- |
| **Complexes / Entities** | `Co` / `En` | Museum complex, exhibition hall building |
| **Spaces** | `SL` | Gallery space, reception hall, conservation store |
| **Elements / Functions** | `EF` | Structural frame, partition wall, suspended ceiling |
| **Systems** | `Ss` | Drywall partition system, showcase glazing system, HVAC supply |
| **Products** | `Pr` | Specific door leaf, Abloy lock cylinder, laminated AR glass, LED spotlight |

- **One System Per Project:** Never mix Uniclass and OmniClass randomly inside the same classification parameter; store additional schemes (e.g., CSI Division `05/06/08/09/12/26` for specs & drawings) in dedicated mapped parameters.

---

## 2. Object-Oriented Dictionaries & Property Governance (ISO 12006-3, ISO 23386 & bSDD)

- **Shared Vocabulary (`ISO 12006-3` / `bSDD`):** Map recurring object types and properties to **buildingSMART Data Dictionary (bSDD)** URIs wherever available so terms mean the exact same thing across Revit, FreeCAD, IFC, and client FM databases.
- **Property Authoring Rules (`ISO 23386`):** Whenever creating custom shared parameters (e.g., `SF_PhaseStatus`, `SF_Maturity`, `Material_Code`, `FireRating`):
  1. Assign a **persistent GUID** (use a single controlled Revit Shared Parameters file — never ad-hoc duplicate project parameters with the same name).
  2. Define an unambiguous **Name**, **Definition**, **Data Type** (`Text`, `Length mm`, `Number`, `Yes/No`), **Units** (`SI / mm / W / K`), and **Allowed Values / Enumeration** (e.g., `Existing | New | Demolition`).
  3. Never duplicate a built-in IFC/Revit property under a new name (reuse standard `FireRating`, `AcousticRating`, `Manufacturer`, `Model`, `URL`).

---

## 3. Product Data Templates — PDTs (ISO 23387)

Structure manufacturer and specialist submittal data (glass, locks, gaskets, steel sections, luminaires, HVAC units) using **ISO 23387 Data Templates** before importing into BIM:
- A **PDT** defines the standardized blank schema of technical properties for a product type (derived from product standards such as `EN 356` security glass, `EN 10219` steel hollow sections, `EN 13964` suspended ceilings).
- A **Product Data Sheet (PDS)** is a completed PDT filled with one manufacturer's certified values (`Manufacturer`, `Model`, `Material_Code`, `Standard`, `Datasheet_Ref`, performance ratings, environmental/EPD fields).
- Keep unverified or pending submittal values explicitly blank or marked `TBD` — never copy dummy values from another product.

---

## 4. Standardized BIM Object & Family Authoring (ISO 22014)

Apply **ISO 22014** rules whenever creating or auditing reusable Revit `.rfa` families or FreeCAD BIM library components:
1. **Correct Category & Subcategories:** Assign the true BIM category and IFC class (`Casework`, `Doors`, `Furniture`, `Lighting Fixtures`, `Structural Framing`) with clean subcategories for cut, projection, hidden, and symbolic lines.
2. **Clean Origin & Orientation:** Place the insertion origin (`0,0,0`) at a logical physical datum (center-front-bottom on `FFL` for counters/showcases; hinge/centerline on wall face for doors; center-top for ceiling fixtures). Front face must align consistently with standard orientation.
3. **Multi-Scale 2D/3D Representation:**
   - **Coarse:** Bounding outline + simple 2D symbolic lines for `1:100` GA plans.
   - **Medium:** Accurate architectural profile + door swings/clearances for `1:50`–`1:25` plans.
   - **Fine:** Full fabrication detail for `1:10`–`1:5` sections and joinery/showcase shop drawings.
4. **File Size & Parametric Stability:** Keep families lightweight (avoid unpurged imported DWG meshes or high-poly NURBS); flex all key dimensional parameters (`Width`, `Height`, `Depth`) across min/max ranges to verify zero constraint failures.
5. **Metadata Completeness:** Populate `Type Mark`, `Description`, `Assembly Code` / Classification, `Manufacturer`, `Model`, `Material`, and `URL` / Submittal Reference.

---

## 5. MEP Electronic Product Catalogues (ISO 16757)

When modeling or importing HVAC, plumbing, fire-protection, or electrical equipment families (AHUs, diffusers, valves, pumps, DB panels, luminaires):
- Follow **ISO 16757** structured technical data and geometry separation:
  - **Connection Ports:** Accurate MEP connectors (`Supply Air`, `Return Air`, `Chilled Water`, `230/400 V 60 Hz Electrical`) with exact nominal diameter, flow direction, system classification, pressure drop, and electrical load.
  - **Maintenance & Access Space:** Explicitly model non-clashing **clearance/service zones** (filter withdrawal, panel door swing `900–1000 mm`, valve access) on a dedicated subcategory so clash detection catches blocked access.
  - **Dynamic Performance Data:** Link sizing/selection curves or rated operating points cleanly via typed parameters rather than static text notes.

---

## 6. Pre-Issue Verification Checklist

- [ ] Every modeled object carries a valid ISO 12006-2 classification code matching the BEP scheme.
- [ ] Shared parameters come from one controlled file with zero duplicate parameter names (`ISO 23386`).
- [ ] Product submittals and custom components carry complete ISO 23387 metadata (`Material_Code`, `Manufacturer`, `Standard`, `Datasheet_Ref`).
- [ ] Reusable BIM families follow ISO 22014 (clean datum origin, proper category, multi-level detail, flexed constraints, zero imported mesh bloat).
- [ ] MEP equipment families include valid connectors and service/access clearance zones (`ISO 16757`).
