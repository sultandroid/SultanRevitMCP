---
name: iso-bim-information-management
description: >-
  ISO 19650 (Parts 1–6) and ISO 22263 BIM information management standard across
  project delivery and asset operations. Use whenever authoring a BEP, setting up
  CDE workflows, MIDP/TIDP deliverable registers, container naming, suitability
  status codes, federated discipline models, security-minded BIM (Part 5), or
  health-and-safety BIM risk information (Part 6).
---

# ISO BIM Information Management Standard (ISO 19650-1..6 & ISO 22263)

Governs BIM information management across design, fabrication, construction delivery, and asset operation under **ISO 19650 (Parts 1–6)** and **ISO 22263** (superseding withdrawn BS 1192 / PAS 1192 — never cite BS/PAS 1192 on new deliverables).

**Precedence:** Client EIR & contract BEP > project-specific skill > `standards/sultan-standards.json` (`tools/bep.mjs`) > this ISO baseline.

---

## 1. Information Hierarchy & Roles (ISO 19650-1 & ISO 22263)

| Requirement / Model | Acronym | Purpose |
| :--- | :---: | :--- |
| **Organizational Information Requirements** | `OIR` | High-level strategic asset & business information needs |
| **Asset Information Requirements** | `AIR` | Operational/FM data needed to run the built asset (`ISO 19650-3`) |
| **Project Information Requirements** | `PIR` | Key project decision-gate questions (`ISO 19650-2`) |
| **Exchange Information Requirements** | `EIR` | Contractual information specification issued to each appointed party |
| **Project Information Model** | `PIM` | Federated models, drawings & docs built during design/construction |
| **Asset Information Model** | `AIM` | Verified as-built models & FM datasets handed over for operation |

**Three Standard Party Roles:**
1. **Appointing Party** (Client / Employer)
2. **Lead Appointed Party** (Main Contractor / Lead Consultant / Turnkey Delivery Team)
3. **Appointed Party** (Task Team — e.g., Architectural, Structural, MEP, Exhibition/Joinery, Showcase Fabricator)

Structure project information along **ISO 22263** dimensions: *process/stage*, *discipline/role*, *spatial breakdown*, and *information container type*.

---

## 2. Delivery Phase Governance & BEP (ISO 19650-2)

Every new project gets a structured `project.json` and **BIM Execution Plan (BEP)** before modeling begins (`node tools/bep.mjs projects/<project>/project.json <out.html>` in `SultanRevitMCP`).

**Mandatory BEP Contents:**
1. Project identification, client EIR alignment, and key contacts/BIM roles.
2. **Federation Strategy:** Separate native models per discipline (`A`, `S`, `M`, `P`, `F`, `E`, `X`), linked by shared coordinates — never merge external disciplines destructively.
3. **Responsibility Matrix & Task Information Delivery Plans (`TIDP`):** Every model, sheet, and schedule has a named owner, target Level of Information Need (`ISO 7817-1`), format, and milestone date; rolled up into the **Master Information Delivery Plan (`MIDP`)**.
4. **Software, Versions & Coordinate System:** Exact authoring versions (e.g., Revit, AutoCAD, FreeCAD), units (`mm`), project base point, survey point, and true north rotation.
5. **QA / Clash & Exchange Gates:** Clash clearance thresholds (e.g., `80 mm` flag), pre-issue checklist, and BCF issue workflow.

---

## 3. Common Data Environment (CDE), Naming & Status Codes

All deliverables move sequentially through four controlled **CDE States**:
`WORK IN PROGRESS (WIP)` → `SHARED` → `PUBLISHED` → `ARCHIVED`

- **Container Naming Convention:**
  `<Project>-<Originator>-<Functional/Volume>-<Spatial/Level>-<Form/Type>-<Discipline/Role>-<Number>`
  *(Example: `PRJ-ORG-Z01-GF-M3-A-0001` for a 3D model, or `PRJ-ORG-Z01-GF-DR-X-101` for a joinery drawing. Never rename existing project files/sheets without explicit approval.)*
- **Standard Suitability Status Codes** *(confirm against project National Annex / BEP)*:
  - `S0` — Work in Progress (internal team only)
  - `S1` — Suitable for Coordination (Shared)
  - `S2` — Suitable for Information (Shared)
  - `S3` — Suitable for Review and Comment (Shared)
  - `S4` — Suitable for Stage Approval (Shared)
  - `A1..An` — Authorized & Accepted (Published — e.g., `A4` Construction / `A5` Fabrication)
  - `CR` — As-Constructed / Record Information (AIM handover)
- **Revision Coding:**
  - `P01, P02...` (WIP/Shared preliminary; optional `.01` WIP sub-revisions like `P01.01`)
  - `C01, C02...` (Published contractual revisions)

---

## 4. Operational Phase & Information Exchange (ISO 19650-3 & ISO 19650-4)

- **Operational Trigger Events (`ISO 19650-3`):** Maintain the `AIM` across scheduled and unscheduled trigger events (handover, renovation, fit-out replacement, equipment renewal) by checking containers out to `WIP`, updating, verifying, and republishing to `AIM`.
- **Information Exchange Criteria (`ISO 19650-4`):** Every formal information exchange must pass five verifiable checks before acceptance:
  1. **Schema & Format Validity** (native + agreed openBIM IFC/PDF/STEP).
  2. **Naming, Status & Revision Compliance** against the project BEP/MIDP.
  3. **Coordinate & Federation Alignment** (zero drift between disciplines).
  4. **Completeness vs. Level of Information Need** (`ISO 7817-1`).
  5. **Zero Unresolved Critical Clashes / Broken Links.**

---

## 5. Security-Minded BIM (ISO 19650-5)

Apply whenever projects involve sensitive assets (museums, heritage artifacts, government buildings, security/access-control systems, or restricted infrastructure):
- **Triage First:** Determine whether the project requires a **Security Management Plan (SMP)** and **Security Breach/Incident Management Plan**.
- **Access & Redaction Control:** Separate sensitive security models/layers (e.g., showcase locks, CCTV/alarm zones, vault access routes, structural blast zones) into restricted containers with role-based CDE permissions; redact sensitive details from general contractor or public tender exports.
- **No Sensitive Secrets in Metadata:** Never embed passwords, API keys, private server paths, or unapproved internal notes inside BIM parameters, IFC exports, or drawing footers.

---

## 6. Health & Safety Information in BIM (ISO 19650-6)

Embed structured H&S risk information directly in the federated model and CDE rather than burying it in disconnected spreadsheets:
- Tag high-risk construction, installation, and maintenance hazards on relevant BIM elements/zones (e.g., working at height on tent/ceiling frames, heavy glass leaf lifting for museum showcases, confined access panels, live 230/400 V MEP risers, fire-stopping penetrations).
- Record for each risk object: **Hazard ID**, **Risk Category**, **Lifecycle Stage** (Construction / Maintenance / Demolition), **Residual Risk Level**, and **Required Mitigation / Safe Method** — exportable as BCF topics or H&S risk schedules linked to the 3D zone.

---

## 7. Pre-Issue Verification Checklist

- [ ] Project BEP exists and aligns with client EIR (never citing obsolete BS/PAS 1192).
- [ ] Every container name, suitability status code (`S0`–`A*`), and revision (`P01`/`C01`) matches the MIDP/BEP.
- [ ] Discipline models are federated cleanly via shared coordinates with zero destructive merges.
- [ ] ISO 19650-4 exchange checks pass before moving containers from `WIP` to `SHARED` or `PUBLISHED`.
- [ ] Security-sensitive zones (`ISO 19650-5`) and H&S hazards (`ISO 19650-6`) are properly segregated/tagged.
