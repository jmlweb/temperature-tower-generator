---
id: TSK-028
title: Fix: Smoothie and Repetier G-code gets M109 R, which those firmwares ignore
status: pending
priority: P3
tags: []
created: 2026-12-29
source: report/RPT-021
depends-on: []
---

# Fix: Smoothie and Repetier G-code gets M109 R, which those firmwares ignore

## Description

From RPT-021. `temperatureDialect` (`packages/core/src/transform.ts:79-80`) gives every flavor except `klipper` the Marlin `M109 R<t>`. Smoothieware and Repetier-Firmware read only `S` in `M109` (Repetier also `H`), so they skip the command: tier 0 keeps the profile's temperature, and with `waitForTemperature` on the whole tower does.

Use the existing `S` form for `smoothie` and `repetier`. ADR-0012 and ADR-0018 fix the current mapping, so write the ADR first. It should state that Smoothieware waits only while heating, so a cooling tier can start before the nozzle reaches its temperature.

Out of scope: the other PrusaSlicer flavors (`teacup`, `makerware`, `sailfish`, `mach3`, `machinekit`, `no-extrusion`). RPT-021 did not check their firmware.

## Acceptance Criteria

- [ ] A new ADR records the waiting command for the smoothie and repetier flavors and amends ADR-0012 and ADR-0018
- [ ] With gcode_flavor = smoothie or repetier, every waiting tier (tier 0 always, tiers 1+ when waitForTemperature is on) is written as M109 S<t>, in plain and binary output
- [ ] A fixture for each of the two flavors shows the inserted commands in its golden output
- [ ] The ADR-0002 line-preserving property test still passes over every dialect
- [ ] Golden outputs for the marlin, marlin2 and klipper flavors and for files with no flavor are unchanged
- [ ] reprapfirmware is still refused with unsupported-gcode-flavor

## Notes

## Learnings

## Progress Log

- [2026-12-29] Created