---
id: LRN-010
title: Start G-code purge Z is literal, so the purge can be its own motion layer
status: active
tags: [validation, gcode, fixtures, prusaslicer]
task: TSK-020
created: 2026-12-05
---

Stock PrusaSlicer start G-code purges at a literal Z (MK3S `G1 Z0.2 F720`), so with first_layer_height != 0.2 the purge is a motion layer of its own. Validation must find the first object layer (motion layer at the first ;LAYER_CHANGE Z, else first_layer_height) and start the uniform-height and marker checks there. Telling purge layers apart from object layers whose markers are missing is impossible by line position alone: both precede the first marker. No PrusaSlicer 3.0 alpha12 Linux build exists (only dmg/zip), so fixtures needing a real slice cannot be produced on the Linux box; synthetic fixtures via scripts/slice-fixtures.ts --synthetic-only are the fallback.
