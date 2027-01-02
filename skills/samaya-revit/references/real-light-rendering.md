# Renders with real light (Blender Cycles)

Use for mockup and setwork renders that must look like the built room.

## Show the room, not only the item
- Read the ceiling plan, ceiling details, floor finish plan and wall codes around the item. Model them on separate context layers.
- Check the item against the ceiling and the floor pattern. Moving the setwork forward can close a light gap or cut a floor border. Report it.
- Trace decorative patterns from the detail drawing. Do not invent a pattern.
- Compare the result with the designer's own render of the same place.

## Light
- Light only with the fittings on the drawings: strip lights, lit panels, spot lights, screens. No hidden studio lights, world light at zero.
- Enter output in lumens. Emission strength = lumens per m2 / 683 / pi. Screen = cd/m2 / 683. Spot light watts = candela x 4 pi / 683.
- Measure the result: a small grey plane (albedo 0.5) at 0.8 m, lux = luminance x pi / 0.5 x 683. Hide the plane from diffuse and glossy rays. Compare with the lighting report.
- Take the colour temperature from the lighting report. Set the camera white balance between the lamp and daylight (about 4500 K for 3000 K lamps), so the light stays warm but not orange.

## Model and material
- Two parts must not share a face: it renders as black lines.
- Small bevel on every visible edge (0.7 mm wood, 2 mm plaster).
- Map textures by object coordinates, so copied bays match. Add fine grain over a photo texture for 4K.
- Polished floor: roughness about 0.2 with soft variation.

## Speed
- Test at 25 to 40 % size, 32 to 64 samples. Final at 3840 px, 128 samples with denoise.

## Report
- List what comes from the drawings, with sheet numbers, and what is assumed (shades, lumen output, screen picture).
