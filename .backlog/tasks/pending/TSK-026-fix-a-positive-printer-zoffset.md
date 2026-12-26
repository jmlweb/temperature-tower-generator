---
id: TSK-026
title: Fix: A positive printer z_offset starts every tier one layer early
status: pending
priority: P4
tags: []
created: 2026-12-26
source: report/RPT-019
depends-on: []
---

# Fix: A positive printer z_offset starts every tier one layer early

## Description

From RPT-019. PrusaSlicer adds the printer's `z_offset` to every layer Z in the G-code, but `planTiers` (`packages/core/src/transform.ts:44`) and the height check (`packages/core/src/validation.ts:87-93`) compare that Z with the unshifted model Z. A positive offset starts tiers 1 and up one layer early, and any non-zero offset raises a false `height-off-by-one-layer` warning.

Read `z_offset` in the PrusaSlicer reader and remove it from the layer Z before both comparisons. Keep the boundary formula in `tierBoundaryZ` only (ADR-0005). ADR-0010 defines the tier start by layer top Z, so record the change in an ADR first. Start G-code purge moves use a literal Z without the offset; the ADR-0015 exemption must keep working.

## Acceptance Criteria

- [ ] A G-code whose slicer config has z_offset = 0.05 starts each tier at the same layer index as the same slice with z_offset = 0
- [ ] The same holds for a negative z_offset
- [ ] A tower of the correct height raises no height-off-by-one-layer warning when the only difference is z_offset
- [ ] The offset is also read from binary G-code metadata
- [ ] A missing or zero z_offset leaves every existing golden output and report snapshot unchanged
- [ ] A fixture with a non-zero z_offset covers the tier starts and the warnings
- [ ] An ADR records how z_offset enters the tier and height comparisons

## Notes

## Learnings

## Progress Log

- [2026-12-26] Created