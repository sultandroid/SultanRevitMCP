# Scan to model (existing conditions from a point cloud)

How to turn a laser scan (ReCap .rcp/.rcs) into a native existing-conditions model through SultanRevitMCP. Learned on a hotel ballroom survey, Dec 2026.

## 1. Get the scan local first

- A OneDrive / SharePoint scan is often an online-only placeholder. `link_point_cloud` refuses it, because Revit would freeze while it downloads. Set it to "Always keep on this device" and wait until the attributes drop `0x1000` / `0x400000`.
- Check free space first: an .rcs can be 10+ GB. Make other folders online-only rather than deleting anything.
- Never edit the scan files. Link, do not import.

## 2. Link and find the real extents

- `link_point_cloud` (placement `origin`). Its bounding box is the header extent and includes stray points through doors and windows (300 m for a 60 m hall). Do not model from it.
- `sample_point_cloud` reads real points (box filter, `count`, `spacing_mm`). Sample coarse first (spacing 300) and read percentiles: the floor is the big Z peak, and the 5–95 % X/Y range is the room.
- Render plan density images from slabs of points (floor band, wall band 1–4.5 m, ceiling band) and read them. They show the room shape, recesses, columns and furniture at once.

## 3. Align (provisional when there is no control)

- Find the room axis by testing angles: the angle that makes the wall points' histograms sharpest is the wall direction (0.05 deg steps).
- `rotate_elements` the point cloud about the internal origin by minus that angle, `move_elements` it down by the floor elevation, then pin it. FFL becomes 0 and walls run along X and Y.
- Without survey control this is provisional. Record the angle, the Z shift and the scan's own floor elevation in a notes view, say that model north is not true north, and leave shared coordinates unset.
- Put the point cloud on phase Existing. Otherwise it is hidden in existing-conditions views (Phase Existing, Show Complete).

## 4. Model from measurements, then fit

- Do not auto-trace the wall band: drapes, columns and furniture make a jagged outline. Write the outline as a clean CCW polygon from measured faces (histogram peaks of the wall band, outlines per 250 mm bin).
- Then fit each axis-aligned segment to the scan: move it by the median signed distance of the wall points nearest to it, a few passes. Report median / 80 % / 95 % deviation as the wall check.
- Walls: one wall per segment on the interior face (centreline offset half the wall thickness outward). Floor edge 5 mm inside the faces.
- Columns, curved ceilings and chandeliers have no native family that fits: use `create_direct_shape` in the right category (Columns, Ceilings, Lighting Fixtures) and say so in the report.
- Overhead obstructions (chandeliers, bulkheads, vault steps) matter most for events: take the envelope per 500 mm height band and the lowest point, and state the clear height under each.
- Set Phase Created = Existing (by phase id), SF_PhaseStatus Existing-Retain, SF_ExistingSource Survey, SF_Maturity Gross on every element.

## 5. Find doors in views, not in the numbers

- Closed doors leave no points beyond the wall, so the numbers cannot find them. Make elevation sections of each wall with the point cloud shown and look: EXIT signs, door leaves, frames and drapes are plain to see.
- Measure door sizes from the rendered elevation (known FFL and soffit give the scale), cut them as head walls over the opening, and flag leaves hidden by drapes or stages as VERIFY ON SITE.

## 5a. Arches: one family per arch, fitted to the scan

The user's rule: every arch is its own family, shaped from the scan. A flat rectangular head, or a recess left open to the soffit, is not accurate.

- **Find them all.** Look at every wall elevation and at the recess mouths. A plan outline taken from the wall band leaves the mouths open to the soffit, so the arch over each recess is missing. End walls can be curved in plan at arch height. A plan slice at +5.8 to 6.8 m shows the facet lines, which the low wall band does not.
- **Measure with `tools/scan_arch.mjs`.** `sampleFrame` samples one wall plane in tiles, because `sample_point_cloud` returns at most 200,000 points per call. `reveal` reads the soffit and jambs as cells that span three or more depth bins. A door leaf, grille or drape is thin, so it is not read as the arch. `depthPng` draws a depth image of a wall, which shows where each arch frame sits.
- **Take the profile from many arches.** Repeated arches share one profile:
  - Take the median of every half-arch.
  - Fit one circle to the head (least squares).
  - Carry the circle on below the springing. The lowest-soffit reading cannot see a horseshoe lobe, which is wider than the springing.
  - Keep the stepped shoulders as measured.
  - Give each arch its own jambs, front face and soffit depth.
- **Splayed arches** (portals with banded voussoirs) narrow and drop going inward. Fit a circle to each 200 mm depth slice and build one solid per slice in a single direct shape. Where drapes hide the inner slices, use the matching arch's slices and flag it.
- **Build:**
  - `create_direct_shape` the face profile, with its loop running jamb, up the left side, apex, down the right side, then the other jamb, extruded through the arch depth.
  - Then `make_unit_family` with `Metric Generic Model.rft`, mark `ARCH-<name>`.
  - Set the phase and the SF_ parameters again afterwards.
  - On a slanted facet, keep the x and y values unrounded. Rounded points give "Non-planar CurveLoop".
- **Check by looking.** Cut a close-up section through the first arch with the scan shown, and fix the profile before building the rest. The first S1 try had a vertical drop where the scan showed a lobe. Delete the check sections after.

## 5b. Audit: every scan point against the model, layer by layer and zone by zone

Run `tools/scan_audit.mjs <config.json>` before you report the model. It samples the whole scan in tiles, reads the model with `export_model_mesh`, and measures each scan point's distance to the nearest model face. It reports results by height layer and by zone, and draws heat maps: plans per layer, plus cross and long sections with the model cut drawn in black.

- **Leave out what is not meant to be modelled:**
  - loose set-up inside the room (more than 0.9 m from the walls, below +3.2 m)
  - points beyond the doors
  - points inside envelope elements (`envelope_categories`, for example chandelier drums)
- **Read the maps, not only the numbers:**
  - A red band at one height across a whole bay is a missing element (end columns, a beam, a lower soffit).
  - A red edge along a shape is a wrong outline (a vault that is octagonal, not square).
  - Orange along curved corners is a simplification (coves, mouldings). Report it rather than patch it.
- **Wall fit:** for each wall, take the median signed distance of the scan points near its room face. Move only walls with a tight spread (20–80 % range under 130 mm). Moving one wall drags the walls joined to it (the jamb pieces and the head move together, and the recess sides re-trim). Move each connected group once, then measure again.
- **Coves on stepped coffers and vaults.** Build each bay as plates plus one profiled fill per side and per riser band (between the plate below and the plate above). One crown plate covers the whole vault outline, with no flat ring at mid-height unless the scan shows one.
  - **The profile:** the room-side surface, inward from the model outline, in 25 mm height bins. Take the 10th percentile of the points in the middle 60 % of the side; that is the first surface out from the wall, so it skips mouldings further in.
  - **Cleaning:** a running median of 7, then an outlier filter against a median of 15. Do not force a cove shape: some risers bulge out at their foot (corbel bands).
  - **The solid:** extrude the region between the outline and the profile along the side. At inside corners, the union of the side extrusions is the correct mitre.
  - **Loose bins:** keep bins with 4 or more points. A 20-point minimum dropped real data on sparsely scanned curved ends and made the audit worse.
  - **Result:** on the Hilton ballroom the vault layer went from median 39 / 95 % 457 mm to 14 / 54 mm.
- **Report:** the overall median / 80 % / 95 % and the same per layer, what the audit fixed, and what stays simplified. Put the same summary in the model's notes view. Hilton ballroom, Dec 2026, after fixes: median 23 mm, 80 % within 180 mm. Floor 2 mm; coffer-step layer 95 mm (coves and mouldings).

## 6. Keep the event separate

- Tables, stages and AV in the scan are the last event's set-up. Do not model them as existing; note them on the plan. Event layouts go in their own model or phase.

## 7. Close out

- Plan, RCP, long and cross sections with key heights dimensioned, a 3D view, wall elevations and a notes view (alignment, checks, open items).
- Give the main 3D view a section box above the highest ceiling. A box cut below the coffers made the user report "ceiling still open". Name a cut view after its cut ("3D - ... cut at +9.000"). For a view looking up, start the box 300 mm above FFL, or the floor hides the ceiling.
- Save, close and reopen through a helper document (see `revit-bridge.md`), then `sample_point_cloud` again to prove the link reloads with its transform.
- Check the RVT reached SharePoint: Explorer's "Availability status" column, then a SharePoint search.
