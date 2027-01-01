---
id: TSK-028
title: Fix: Smoothie and Repetier G-code gets M109 R, which those firmwares ignore
status: complete
priority: P3
tags: []
created: 2026-12-29
source: report/RPT-021
depends-on: []
started: 2027-01-01
completed: 2027-01-01
---

# Fix: Smoothie and Repetier G-code gets M109 R, which those firmwares ignore

## Description

From RPT-021. `temperatureDialect` (`packages/core/src/transform.ts:79-80`) gives every flavor except `klipper` the Marlin `M109 R<t>`. Smoothieware and Repetier-Firmware read only `S` in `M109` (Repetier also `H`), so they skip the command: tier 0 keeps the profile's temperature, and with `waitForTemperature` on the whole tower does.

Use the existing `S` form for `smoothie` and `repetier`. ADR-0012 and ADR-0018 fix the current mapping, so write the ADR first. It should state that Smoothieware waits only while heating, so a cooling tier can start before the nozzle reaches its temperature.

Out of scope: the other PrusaSlicer flavors (`teacup`, `makerware`, `sailfish`, `mach3`, `machinekit`, `no-extrusion`). RPT-021 did not check their firmware.

## Acceptance Criteria

- [x] A new ADR records the waiting command for the smoothie and repetier flavors and amends ADR-0012 and ADR-0018
- [x] With gcode_flavor = smoothie or repetier, every waiting tier (tier 0 always, tiers 1+ when waitForTemperature is on) is written as M109 S<t>, in plain and binary output
- [x] A fixture for each of the two flavors shows the inserted commands in its golden output
- [x] The ADR-0002 line-preserving property test still passes over every dialect
- [x] Golden outputs for the marlin, marlin2 and klipper flavors and for files with no flavor are unchanged
- [x] reprapfirmware is still refused with unsupported-gcode-flavor

## Notes

## Learnings

- LRN-016: Smoothieware M109 waits only while heating, Repetier waits both ways
## Progress Log

- [2026-12-29] Created
- [2027-01-01] Started
- [2027-01-01] criterion 1 — evidence: rg -n ADR-0020 docs/adr → docs/adr/0020-smoothie-and-repetier-wait-with-m109-s.md written, status lines of ADR-0012 and ADR-0018 point to it (2027-01-01)
- [2027-01-01] criterion 2 — evidence: pnpm test → "waiting tiers for gcode_flavor = smoothie|repetier" passes for plain and binary output, wait off and on; it failed before the fix (2027-01-01)
- [2027-01-01] criterion 3 — evidence: pnpm fixture → smoothie-flavor and repetier-flavor goldens hold M109 S230, M109 S225, M109 S220 (2027-01-01)
- [2027-01-01] criterion 4 — evidence: pnpm test → both ADR-0002 property tests pass over Object.values(TemperatureDialect), text and binary (2027-01-01)
- [2027-01-01] criterion 5 — evidence: pnpm fixture, then git diff --stat -- fixtures → no existing fixture file changed (2027-01-01)
- [2027-01-01] criterion 6 — evidence: pnpm test → unsupported-gcode-flavor fixture and the ADR-0018 tests pass (2027-01-01)
- [2027-01-01] Completed