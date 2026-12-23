---
id: TSK-025
title: Fix: RepRapFirmware G-code is accepted silently and keeps the slicer's G10 temperature change
status: pending
priority: P3
tags: []
created: 2026-12-23
source: report/RPT-018
depends-on: []
---

# Fix: RepRapFirmware G-code is accepted silently and keeps the slicer's G10 temperature change

## Description

From RPT-018. A PrusaSlicer file with `gcode_flavor = reprapfirmware` is processed as Marlin (`packages/core/src/transform.ts:79-80`) and offered for download with no warning. PrusaSlicer writes the second-layer temperature change as `G10 S<temp>` for this flavor, and `packages/core/src/motion.ts:134-135` reads only `M104` and `M109`, so that line stays active and overrides tier 0's temperature until tier 1.

The RepRapFirmware dialect itself is Phase 2 (`docs/overview.md`, ADR-0010) and is out of scope here. Phase 1 must refuse the file with a clear message instead of producing a wrong tower. The new check changes the ADR-0004 list, so write the ADR first.

## Acceptance Criteria

- [ ] A new ADR adds the unsupported G-code flavor error to the ADR-0004 list and is referenced from ADR-0004 and AGENTS.md
- [ ] A G-code whose slicer config has gcode_flavor = reprapfirmware gets a blocking error that names the flavor, and no output is produced
- [ ] The check also applies to the flavor read from binary G-code metadata
- [ ] A fixture triggers the new error and its report snapshot is committed
- [ ] Files with the marlin, marlin2 or klipper flavor, or with no gcode_flavor, produce the same output as before

## Notes

## Learnings

## Progress Log

- [2026-12-23] Created