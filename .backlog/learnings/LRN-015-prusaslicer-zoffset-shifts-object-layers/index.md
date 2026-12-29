---
id: LRN-015
title: PrusaSlicer z_offset shifts object layers and markers but not the start G-code purge
status: active
tags: [gcode, prusaslicer, validation, fixtures]
task: TSK-026
created: 2026-12-29
---

PrusaSlicer adds the printer's `z_offset` to object layer Z and `;Z:` markers (`process_layer` in `GCode.cpp`, tags 2.8.0 and 2.9.4), but not to `first_layer_height` in the config or to literal start G-code moves.

- Do not subtract the offset from every motion layer: with an offset of 0.2 or more, a purge at Z 0.2 falls to 0 or below and tier 0 misses it. With -0.2 the first object layer is at Z 0, so the raw Z alone misses it too. `planTiers` accepts either for tier 0.
- With any offset the purge no longer shares its Z with the first layer, so it becomes a motion layer of its own and layer indexes move by one. Compare input line indexes, not layer indexes, when a test has a purge.
