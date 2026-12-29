# 0019. Remove the printer Z offset before comparing layer Z with the tower

**Status:** accepted; refines the ADR-0010 layer mapping, the ADR-0004 height check and the ADR-0015 `first_layer_height` fallback

## Context
PrusaSlicer adds the printer profile's `z_offset` to every object layer Z it writes, in the moves and in the `;Z:` markers (`GCodeGenerator::process_layer` in `src/libslic3r/GCode.cpp`, tags `version_2.8.0` and `version_2.9.4`). Tier starts and the tower height are model Z. Comparing the two directly had two effects (RPT-019):
- With a positive offset, the layer topped exactly at a boundary looks higher than the boundary, so every tier from 1 up started one layer early, against ADR-0010.
- Any non-zero offset raised `height-off-by-one-layer` for a tower of the correct height, or `height-mismatch` when the offset is larger than a layer.

Start G-code moves are literal text and do not carry the offset, so the purge line stays at its own Z.

## Decision
- The PrusaSlicer reader exposes `z_offset` as `SlicerInfo.zOffset`, from the config block of plain G-code or the metadata of binary G-code (ADR-0007). A missing or unreadable value is 0.
- **Tiers 1 and up:** `planTiers` takes the first layer with `layer.z - zOffset > startZ + Z_EPSILON`. `tierBoundaryZ` and `tierStartZ` are unchanged and stay the only boundary formula (ADR-0005).
- **Tier 0:** takes the first layer above Z 0 with or without the offset. The offset can lift the object above a purge that is still at Z 0.2, or lower the first object layer to Z 0 or below; tier 0 must land on the first extruding layer in both cases (ADR-0009).
- **Height check:** compares `maxLayerZ - zOffset` with the tower height. The message and the report's top height show that model height.
- **First object layer (ADR-0015):** markers already include the offset and are matched as they are. The `first_layer_height` fallback does not, so the offset is added to it.
- Motion analysis keeps the Z written in the file (ADR-0003), and so does each tier's `layerZ` in the report, so the user can find the layer in the file.

## Consequences
- The same slice gets its tier commands before the same object layers whatever the offset. The purge can become a motion layer of its own, which moves the motion layer index by one but not the command.
- Output and reports for files with a zero or missing `z_offset` are unchanged.
- The synthetic `z-offset` fixture covers the tier starts and the absence of warnings with a purge line. No real slice with an offset has been checked.
- An offset typed into the printer's firmware or as a `G92 Z` in custom G-code is not in `z_offset` and is not handled here.
- Ruled out: subtracting the offset inside motion analysis, because it would also shift the start G-code layers and hide the Z that the file holds.
