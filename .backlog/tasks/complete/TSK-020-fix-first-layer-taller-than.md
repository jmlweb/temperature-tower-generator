---
id: TSK-020
title: Fix: First layer taller than the start G-code purge Z is rejected as variable layer height
status: complete
priority: P3
tags: []
created: 2026-11-26
source: report/RPT-013
depends-on: []
started: 2026-12-05
completed: 2026-12-05
---

# Fix: First layer taller than the start G-code purge Z is rejected as variable layer height

## Description

Source: RPT-013. Stock PrusaSlicer start G-code purges at a hardcoded Z 0.2 (MK3S template `G1 Z0.2 F720`). Motion analysis makes the purge layer 0, so a first object layer above 0.2 mm becomes layer 1 with height `first_layer_height - 0.2`, which the uniform-height check in `packages/core/src/validation.ts:57` rejects, and the extra layer makes the marker count disagree (`validation.ts:97-104`). A first layer at or below the purge Z is unaffected.

Likely direction: treat the first layer as exempt from the uniform-height check even when a lower-Z start-G-code extrusion precedes it (for example, exempt every layer up to and including the first one at or above `first_layer_height`), and compare markers only against object layers. Keep motion as the source of layer boundaries (ADR-0003).

## Acceptance Criteria

- [x] A fixture sliced with first_layer_height above the stock purge Z (e.g. 0.3 mm on 0.2 mm layers) passes validation with no variable-layer-height error and no marker-mismatch warning, and has a golden output
- [x] A genuinely variable-layer-height slice still fails with variable-layer-height
- [x] Tier 0 is still inserted before the first extruding move of the file (the purge), per ADR-0009
- [x] If the change alters the layer definition of ADR-0003 or the purge assumption of ADR-0009, a new ADR is added first
- [x] pnpm typecheck and pnpm test pass

## Notes

## Learnings

- LRN-010: Start G-code purge Z is literal, so the purge can be its own motion layer
## Progress Log

- [2026-11-26] Created
- [2026-12-05] Started
- [2026-12-05] criterion 1 — evidence: pnpm vitest run fixtures → first-layer-above-purge passes with errors [] and warnings [] and a golden (fails without the validation.ts change); fixture is synthetic, mirroring the stock MK3S purge (G1 Z0.2 F720) with first_layer_height 0.3, because no PrusaSlicer 3.0.0-alpha12 CLI exists for Linux (2026-12-05)
- [2026-12-05] criterion 2 — evidence: pnpm vitest run packages/core/src/validation.test.ts → 'still errors when the layers above the first one vary' and 'only the layer after the first one differs' pass; variable-layer-height fixture unchanged and still errors (2026-12-05)
- [2026-12-05] criterion 3 — evidence: transform.test.ts 'starts tier 0 before a purge below a taller first layer' passes; golden first-layer-above-purge.golden.gcode has M109 R230 tier 0 right before 'G1 X60 E9 F1000 ; intro line' (2026-12-05)
- [2026-12-05] criterion 4 — evidence: docs/adr/0015-start-gcode-layers-below-the-first-object-layer.md added; ADR-0004 and ADR-0009 status lines point to it; ADR-0003 layer definition unchanged (2026-12-05)
- [2026-12-05] criterion 5 — evidence: pnpm typecheck → exit 0; pnpm test → 152 passed, 5 skipped; pnpm build → built (2026-12-05)
- [2026-12-05] Completed