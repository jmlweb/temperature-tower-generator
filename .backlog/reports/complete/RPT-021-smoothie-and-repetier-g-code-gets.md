---
id: RPT-021
title: Smoothie and Repetier G-code gets M109 R, which those firmwares ignore, so waiting tiers never set their temperature
type: bug
severity: medium
status: triaged
created: 2026-12-29
triaged: 2026-12-29
task-id: TSK-028
---

## Observed

`packages/core/src/transform.ts:79-80` (`temperatureDialect`) maps every `gcode_flavor` except `klipper` to the Marlin dialect, and `packages/core/src/transform.ts:92-93` then writes each waiting tier as `M109 R<t>`. Tier 0 always waits, and tiers 1 and up wait when `waitForTemperature` is on. `packages/core/src/validation.ts:42` refuses only `reprapfirmware`.

PrusaSlicer also offers the `smoothie` and `repetier` flavors. Neither firmware reads `R` in `M109`:

- Smoothieware, `src/modules/tools/temperaturecontrol/TemperatureControl.cpp:327` (branch `edge`, file last changed in `1fe5b63e98671a388a9876c7333cb7a837e21b94`): the `M104`/`M109` branch runs only when `gcode->has_letter('S')`. `M109 R230` is skipped.
- Repetier-Firmware, `src/ArduinoAVR/Repetier/Commands.cpp:2461-2484` (branch `master`, file last changed in `6555f37661c70d3365d5e296bf02399f6228e11f`): `case 109` sets a temperature only for `S` or `H`. `M109 R230` changes nothing.

For both flavors PrusaSlicer itself writes `M109 S<t>` (`GCodeWriter::set_temperature`, `src/libslic3r/GCode/GCodeWriter.cpp`, tag `version_2.9.4`).

## Reproduction

Take `fixtures/prusaslicer/zhop-off_abs-e_0.20.gcode` (profile at 215 °C, tiers 230, 225, 220), replace `; gcode_flavor = marlin` with the flavor under test, and run `processGcode` with the fixture's config and both values of `waitForTemperature`. Observed inserted commands:

```
klipper  wait false err 0 warn 0 dl true M109 S230 | M104 S225 | M104 S220
smoothie wait false err 0 warn 0 dl true M109 R230 | M104 S225 | M104 S220
smoothie wait true  err 0 warn 0 dl true M109 R230 | M109 R225 | M109 R220
repetier wait false err 0 warn 0 dl true M109 R230 | M104 S225 | M104 S220
repetier wait true  err 0 warn 0 dl true M109 R230 | M109 R225 | M109 R220
```

Expected: each tier command sets its temperature on the firmware the file was sliced for, or the report refuses the flavor.
Actual: no error or warning, and the download is offered. From the firmware sources above, tier 0 stays at the profile's 215 °C instead of 230 °C. With "Wait for temperature at each tier" on, no tier command takes effect and the whole tower prints at 215 °C while its labels say otherwise.

The input is an edited fixture, not a real slice with these flavors, and nothing was run on a printer: the firmware behaviour comes from reading the sources.

## Impact

Same class of failure as RPT-018: a tower whose labels do not match its temperatures, with no sign in the report. The page names only Marlin, Prusa and Klipper as supported, so fewer users are affected, but the file is accepted silently.

## Suggested fix

Write waiting tiers as `M109 S<t>` for `smoothie` and `repetier`, as ADR-0012 does for Klipper. Smoothieware waits only while heating (`while ( get_temperature() < target_temperature )`), so a cooling tier would start before the nozzle reaches its temperature; ADR-0012 already accepts that for bang-bang Klipper hotends. ADR-0012 and ADR-0018 say every other flavor keeps `M109 R`, so a new ADR comes first.
