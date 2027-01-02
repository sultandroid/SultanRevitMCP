# Material hatching

Every material shows its own hatch where it is cut in a section or detail, so the workshop can read a build-up without keynotes. There is no single world standard for joinery hatches, and they vary by country and office, so this table is the Samaya Factory standard. Use it on every project unless the user changes it.

## Rules

- **Yes, every cut view uses the material hatch system** (ISO 128: hatching shows cut areas, thin lines, neighbouring parts distinguished). It applies to all sections, plan cuts and details of shopfit workshop drawings, not only joinery sheets. Before issuing, check that each joinery material has its cut pattern and that the joinery families are Casework.
- Set the hatch on the **material** (its cut pattern), never as drawn filled regions. It then stays correct on every section and rebuild.
- Hatch shows on cut faces only. Elevations and plans show no material hatch, apart from a surface pattern where the material really has one, such as tile joints.
- Hatch every cut face, including plan cuts. For uncut faces show the real finish and only genuine surface patterns such as tile joints.
- At every scale retain the cut convention. Use the thin-layer rule below when spacing cannot print and provide an enlarged detail.
- Follow ISO 128-2 for line conventions and ISO 128-3 for cuts and sections. Use thin hatch lines and heavier dark cut outlines. The material palette and hatch table are Samaya conventions.
- Spacing is in paper millimetres. A layer thinner than about 2 mm on paper is drawn solid or as a single heavy line, as a hatch would not read.
- Each layer of a build-up is a separate solid with its own material, so an 18 + 8 + 18 build shows three layers. Hatch direction alternates between neighbouring boards of the same kind where needed to read the joint.
- The material legend sheet shows each material's hatch next to its name and finish code. Every fabrication sheet also carries its own small legend (hatch swatch, keynote number, material and code), made by `fab_sheet.mjs`, which also sets each material's hatch from this table.
- Use the actual material or finish colour throughout Revit, FreeCAD, details, exploded views and legends. Match the approved sample, finish code or manufacturer reference. Preserve identical colours when finishes match. Distinguish parts with hatch orientation, spacing and keynotes. Keep clear glass transparent in model views.
- In Revit use the material RGB for `set_material_hatch` and both legend swatches. If a pale hatch disappears, use contrasting linework over the finish colour. Flag unconfirmed finishes as provisional. Keep coordination colours in coordination views.
- Check colour and monochrome output at issue scale against the Samaya document style guide. Verify that every section layer reads and the legend pairs its hatch and colour with the material and finish code.

## Standard

| Material | Cut hatch | Angle | Spacing |
|---|---|---|---|
| EGGER board, 18 mm or 8 mm | Diagonal lines | 45° | 1.5 mm |
| FR MDF | Diagonal lines, opposite way | 135° | 1.5 mm |
| Softwood and solid hardwood (plinth, skirting, frames, oak rails and trims) | Crosshatch | 45° | 2.5 mm |
| Veneered MDF (oak veneer and others): hatched as MDF, the veneer is a skin | Diagonal lines, as FR MDF | 135° | 1.5 mm |
| Plywood, including bending plywood | Horizontal lines, as laminations | 0° | 1 mm |
| Marble and stone | Diagonal lines, wide | 45° | 4 mm |
| Solid surface (Corian and similar) | As stone: diagonal lines, wide | 45° | 4 mm |
| Metal (pegboard, gold tube, supports, brass, steel) | Solid fill in the metal's own colour: brass gold (190, 150, 60), stainless and aluminium light grey, mild steel and black-painted metal dark grey or black, copper copper-red (user, 12 Nov 2026) | | |
| Veneer, HPL, PVC and ABS edge | Solid black thin line | | |
| Cane webbing, rattan | Solid (a thin layer) | | |
| Existing concrete (material "Existing Concrete") | Crosshatch, wide; halftone as existing work | 45° | 4 mm |
| Window and door aluminium | Solid fill, aluminium grey (or the frame colour) | | |
| Glass and mirror | Diagonal lines, its own angle so it is never mistaken for a board | 60° | 1 mm |
| Mall floor finish (existing) | Diagonal lines, wide, as stone | 45° | 4 mm |
| GRP / fiberglass sign laminate | Paired thin diagonal lines for section cuts. Show a keyed sample at the plotted scale and use a solid thin-layer convention where a pair becomes illegible. | 45° | Project legend |
| Sign acrylic face, acrylic diffuser and polycarbonate lens | Diagonal lines, its own angle so it is not mistaken for board or glass | 30° | 1 mm |
| Aluminium composite panel / folded aluminium sign pan | Solid fill, aluminium grey or approved finish colour | | |
| Vinyl graphic, printed film and thin sign laminate | Solid black thin line | | |
| LED module, LED tape, driver and aluminium LED extrusion | Keynote / symbolic detail only; do not use a generic cut hatch | | |

### Illuminated sign sections

A lit-only elevation is not a section substitute. In a section, hatch the physical face, diffuser, pan, returns and metal support by their real material. Key the LED module, LED tape, driver, cable route and access panel with the sign mark and component reference. Do not hatch an abstract glow or use shaded material colour to represent illumination. See [sign fabrication](sign-fabrication.md) for the required day/unlit and night/lit-only view pair.

`fab_sheet.mjs` picks the hatch from the material name in this order: MDF, glass and mirror, timber, cane, metal, thin layers (Endura, 12 Nov 2026: "MDF 18 Oak Veneer" and "Solid Oak Rail" had come out solid black).

## Sheets made outside Revit (AutoCAD, DXF scripts, Rhino sections)

The same table and rules apply. Never fill cut parts with grey tones as a shortcut for materials (user, 02 Jan 2027: "you didn't follow the hatch as ISO").

- Draw one hatch per part, on its own thin layer, with the spacing multiplied by the view scale so it prints at the table value.
- Work out which cut parts touch, and give touching parts of the same material the other direction first, then another spacing. Check by script that no touching pair shares the same hatch. A part keeps its hatch in every view.
- Building walls and slabs: read the project's own material legend and the issued detail first, and hatch each layer by its material (user, 02 Jan 2027). Without a project legend use: hollow block, pairs of 45° lines, 4 mm apart with 1.35 mm in the pair; concrete, dots and stones (AR-CONC); structure by others, 45° crosshatch at 1.5 mm; floor finish under 1 mm on paper, solid black. Never one plain diagonal for all building parts.
- If layer thicknesses are not dimensioned, measure them on the issued detail and say they are scaled, with the scale of that detail.
- Check the concrete symbol at print size. The standard pattern often prints too thin at 1:20: scale it until dots and stones read in the section and in the legend.
- Name every material in the sheet legend. ISO 128 does not fix one symbol per material, so the legend carries the meaning.
- On sheets in a client's title block, keep hatch lines black or grey unless the user asks for finish colours.
- Steel tubes are cut as a thin black ring, empty inside. Mask the inner outline after the outer one.
- Gypsum board is not in the table yet: short thin dashes in rows, shown in the legend.
- Screens, lamps and layers whose material is not decided get no hatch. Say so under the legend.
- Views of whole parts, such as cut lists and panel drawings, show outlines only.
- Break the hatch behind text, and check the finished sheet at close range at the real scale.

## Applying it

Use the bridge's `set_material_hatch` for each physical material. Its pattern is created if missing, and is named from the hatch, for example `Hatch 45 1.5`. After a change, re-render one section and check each material reads. Do not create a hatch for a light effect, an unspecified proprietary component or an image-based finish; key it and cite the approved manufacturer source instead.
