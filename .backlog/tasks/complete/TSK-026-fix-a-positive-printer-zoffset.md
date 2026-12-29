---
id: TSK-026
title: Fix: A positive printer z_offset starts every tier one layer early
status: complete
priority: P4
tags: []
created: 2026-12-26
source: report/RPT-019
depends-on: []
started: 2026-12-29
completed: 2026-12-29
---

# Fix: A positive printer z_offset starts every tier one layer early

## Description

From RPT-019. PrusaSlicer adds the printer's `z_offset` to every layer Z in the G-code, but `planTiers` (`packages/core/src/transform.ts:44`) and the height check (`packages/core/src/validation.ts:87-93`) compare that Z with the unshifted model Z. A positive offset starts tiers 1 and up one layer early, and any non-zero offset raises a false `height-off-by-one-layer` warning.

Read `z_offset` in the PrusaSlicer reader and remove it from the layer Z before both comparisons. Keep the boundary formula in `tierBoundaryZ` only (ADR-0005). ADR-0010 defines the tier start by layer top Z, so record the change in an ADR first. Start G-code purge moves use a literal Z without the offset; the ADR-0015 exemption must keep working.

## Acceptance Criteria

- [x] A G-code whose slicer config has z_offset = 0.05 starts each tier at the same layer index as the same slice with z_offset = 0
- [x] The same holds for a negative z_offset
- [x] A tower of the correct height raises no height-off-by-one-layer warning when the only difference is z_offset
- [x] The offset is also read from binary G-code metadata
- [x] A missing or zero z_offset leaves every existing golden output and report snapshot unchanged
- [x] A fixture with a non-zero z_offset covers the tier starts and the warnings
- [x] An ADR records how z_offset enters the tier and height comparisons

## Notes

## Learnings

- LRN-015: PrusaSlicer z_offset shifts object layers and markers but not the start G-code purge
## Progress Log

- [2026-12-26] Created
- [2026-12-29] Started
- [2026-12-29] criterion 1 — evidence: pnpm vitest run packages/core/src/transform.test.ts → 'starts each tier at the same layer index' passes for 0.05, 0.1, 0.2, 0.3 (layers 0, 35, 65); with a purge line the input lines match (2026-12-29)
- [2026-12-29] criterion 2 — evidence: pnpm vitest run packages/core/src/transform.test.ts → same tests pass for -0.05, -0.1, -0.2, -0.3 (2026-12-29)
- [2026-12-29] criterion 3 — evidence: pnpm vitest run packages/core/src/transform.test.ts → no errors or warnings for all 8 offsets; a tower really one layer too tall still warns (2026-12-29)
- [2026-12-29] criterion 4 — evidence: pnpm vitest run packages/core/src/transform.test.ts → 'reads z_offset from binary metadata' passes for 0.05 and -0.05 (2026-12-29)
- [2026-12-29] criterion 5 — evidence: pnpm fixture; git status --short fixtures → only new z-offset files, no existing golden or report changed; missing z_offset test passes (2026-12-29)
- [2026-12-29] criterion 6 — evidence: pnpm test → fixture z-offset passes: tiers 1 and 2 at Z 7.25 and 13.25, no warnings (2026-12-29)
- [2026-12-29] criterion 7 — evidence: docs/adr/0019-remove-printer-z-offset-before-comparing.md → written; ADR-0010 and ADR-0015 status lines point to it (2026-12-29)
- [2026-12-29] Completed