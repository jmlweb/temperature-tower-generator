---
id: RPT-019
title: A positive printer z_offset starts every tier one layer early
type: bug
severity: low
status: triaged
created: 2026-12-26
triaged: 2026-12-26
task-id: TSK-026
---

## Observed

PrusaSlicer adds the printer profile's `z_offset` to every layer Z it writes, in the moves and in the `;Z:` markers (`src/libslic3r/GCode.cpp:2569` and `:2623`, tag `version_2.9.4`). The core never reads `z_offset`: `rg -n "z_offset" packages/core/src` finds nothing. Two checks compare the shifted G-code Z with unshifted model Z:

- `packages/core/src/transform.ts:44` (`planTiers`) looks for the first layer with `layer.z > startZ + Z_EPSILON`. With a positive offset, the last layer of the tier below, topped exactly at the boundary, is now above it, so the next tier starts on that layer. ADR-0010 says that layer belongs to the tier below.
- `packages/core/src/validation.ts:87-93` compares `motion.maxLayerZ` with `towerHeight(config)`, so any non-zero offset raises `height-off-by-one-layer` for a tower of the correct height.

## Reproduction

Take `fixtures/prusaslicer/zhop-off_abs-e_0.20.gcode`, add the offset to the Z of every `G0`-`G3` move and `;Z:` marker from the first `;LAYER_CHANGE` to the end of the object, set `; z_offset` to the same value, and run `processGcode` with the fixture's config. Observed (boundary to Z of the first layer of the tier):

```
z_offset 0      no warnings                              7->7.2   13->13.2
z_offset 0.05   "19.05 mm tall ... expected 19.00 mm"    7->7.05  13->13.05
z_offset 0.1    "19.10 mm tall ... expected 19.00 mm"    7->7.1   13->13.1
z_offset -0.05  "18.95 mm tall ... expected 19.00 mm"    7->7.15  13->13.15
```

With 0.05 the correct first layers are 7.25 and 13.25, so tiers 1 and 2 start one layer early. With -0.05 the layers are correct and only the warning is wrong.

The input is an edited fixture, not a real slice with an offset: no PrusaSlicer build was used. The formula comes from the PrusaSlicer source above.

## Impact

The top layer of every tier except the last prints with the next tier's command already sent. The download is allowed, and the only sign is a height warning that does not name the cause. Only printer profiles with a non-zero `z_offset` are affected; the profile in this fixture uses 0.
