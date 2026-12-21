---
name: iso-bim-level-of-information-need
description: >-
  ISO 7817-1 Level of Information Need standard (superseding EN 17412-1 and
  modernizing legacy LOD 100–500) for defining and auditing required geometrical
  information, alphanumerical information, and documentation per BIM deliverable
  and milestone. Use whenever writing a BEP information matrix, scoping model
  detail, or auditing Revit/FreeCAD models before issue.
---

# ISO Level of Information Need Standard (ISO 7817-1)

Applies **ISO 7817-1** to specify the **exact minimum** information required for every BIM deliverable at every project milestone — preventing both under-modeled submissions and wasteful over-modeling.

*(ISO 7817-1 supersedes EN 17412-1 and replaces vague single-number LOD labels such as "LOD 300" with three explicit, auditable pillars.)*

---

## 1. The Four Prerequisites (Context Before Specification)

Before specifying Level of Information Need for any element or package, define four mandatory prerequisites in the BEP / EIR response:
1. **Purpose:** *Why* is this information needed? (e.g., spatial coordination, clash detection, quantity take-off, CNC/workshop fabrication, FM handover).
2. **Information Delivery Milestone:** *When* is it delivered? (e.g., Concept, Schematic, Detailed Design, Shop Drawing / Fabrication, As-Built Handover).
3. **Actor:** *Who* produces it and *who* receives/uses it? (e.g., Joinery Team → Consultant / Factory CNC).
4. **Object (within Breakdown Structure):** *Which* element or system does it apply to? (classified via ISO 12006-2 / IFC class).

---

## 2. The Three Mandatory Pillars of ISO 7817-1

Define every deliverable explicitly across all three pillars — never rely on a bare "LOD" number alone:

### Pillar A — Geometrical Information (5 Aspects)
1. **Detail:** Symbolic / schematic, simplified bounding envelope, nominal architectural/structural geometry, or exact fabrication geometry (true extrusions, miters, fasteners, clearances).
2. **Dimensionality:** `0D` (point), `1D` (line/axis), `2D` (plan/elevation symbol), or `3D` (solid B-Rep volume).
3. **Location:** Relative (within room/zone) vs. absolute (tied to project grids, FFL, and georeferenced coordinates).
4. **Appearance:** Symbolic monochrome, schematic discipline color (coordination), or realistic finish/material texture (renders/client sign-off).
5. **Parametric Behavior:** Non-parametric static shape vs. parametric family/script driven by type/instance dimensions and constraints.

### Pillar B — Alphanumerical Information (2 Aspects)
1. **Identification:** Unique ID, `IfcGUID`, Mark/Tag (`SC-01`, `D-GF-04`), Classification code (`Uniclass` / `OmniClass`), System/Room assignment.
2. **Information Content:** Strictly the properties required for the stated purpose (e.g., fire rating, acoustic rating, glass make-up, steel grade, electrical load, manufacturer/model, warranty). Never create empty junk parameters.

### Pillar C — Documentation
Explicit non-model documents linked to the object/package: 2D ISO shop drawings (`.pdf`/`.dwg`), structural calculations, material submittals, test certificates (fire/security glass `EN 356`), datasheets, installation method statements, and O&M manuals.

---

## 3. Practical Deliverable Matrix (Legacy LOD Mapping)

Use this baseline matrix when authoring project BEPs (override whenever client EIR dictates tighter/lighter rules):

| Project Stage (Legacy Equivalent) | Geometrical Information | Alphanumerical Information | Documentation |
| :--- | :--- | :--- | :--- |
| **Concept / Space Planning** *(~LOD 100–200)* | `3D` gross massing/bounding envelopes; approximate location; symbolic appearance | Room/zone ID, gross area (`m²`), system category, `SF_Maturity = Gross` | Concept GA plans, area schedule |
| **Coordination / Design Dev** *(~LOD 300)* | `3D` accurate overall size, position, orientation & MEP/structural reservation zones; relative to grids/FFL | Classification code, Mark, generic material/finish, fire/acoustic target, design loads | Coordinated GA plans, RCPs, sections, BCF clash log |
| **Interface Coordination** *(~LOD 350)* | `3D` true build-ups, wall/ceiling framing zones, brackets, access clearances, penetrations & supports | Specific performance specs, MEP connection loads (`V/Hz/W`), phase/existing status | Builder's work / penetration drawings, coordination views |
| **Fabrication / Shop Drawing** *(~LOD 400 — Joinery, Metalwork, Showcases)* | `3D` exact 1:1 mm profiles, real wall thickness, laminated glass layers, gaskets, hinges, locks, fasteners, zero-clash verified | Exact Material Code (`MA-xxxx`), Steel/Alloy grade, RAL/finish, Manufacturer, Datasheet Ref, Cut lengths/mass | ISO shop drawings, BOM (`ISO 7573`), CNC DXF / STEP (`AP242`), material submittals |
| **As-Built / AIM Handover** *(~LOD 500)* | Field-verified `3D` geometry & coordinates (simplified where heavy fasteners harm FM performance) | Serial numbers, install dates, warranty end dates, maintenance interval, COBie / `Pset_*` asset fields | Redline-verified As-Built drawings, O&M manuals, commissioning certificates |

---

## 4. Anti-Overmodeling & Quality Guardrails

- **Do Not Model Unused Geometry:** Do not model internal screw threads, hidden upholstery foam, or micro-chamfers inside a `1:100` building GA Revit model — put fabrication-level detail in dedicated fabrication models (FreeCAD / detail families) and link or keep bounding reservations in the federated building model.
- **Separate Reservations from Final Geometry:** Tag placeholder/reservation volumes explicitly (`SF_Maturity = Reservation` or `Gross`) so they are visually distinct (transparent/dashed in coordination views) and never mistaken for approved fabrication geometry.
- **Machine-Checkable Delivery:** Translate each milestone's alphanumerical requirements into **buildingSMART IDS** rules so models can be verified automatically before issue.

---

## 5. Pre-Issue Verification Checklist

- [ ] Every deliverable in the BEP/MIDP defines Geometrical, Alphanumerical, and Documentation needs (not just a bare "LOD" number).
- [ ] Geometry matches the milestone's purpose with zero unverified fabrication claims on gross/reservation geometry.
- [ ] Required alphanumerical fields are populated (no blanks or `"TBD"` left silently unflagged) and match schedules 1-to-1.
- [ ] Linked documentation (shop drawings, submittals, datasheets) matches the exact model marks and revisions.
