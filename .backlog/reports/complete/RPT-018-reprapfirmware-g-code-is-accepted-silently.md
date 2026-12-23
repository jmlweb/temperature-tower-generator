---
id: RPT-018
title: RepRapFirmware G-code is accepted silently and keeps the slicer's G10 temperature change
type: bug
severity: medium
status: triaged
created: 2026-12-23
triaged: 2026-12-23
task-id: TSK-025
---

## Observed

`packages/core/src/motion.ts:134-135` records only `M104` and `M109` as temperature commands, so only those are neutralized (`packages/core/src/transform.ts:142`). PrusaSlicer does not write `M104` when the printer profile's G-code flavor is RepRapFirmware: `GCodeWriter::set_temperature` (`src/libslic3r/GCode/GCodeWriter.cpp:112-122`, tag `version_2.9.4`) writes `G10 S<temp> ; set temperature`, with ` P<tool>` appended when a tool is given.

When the filament's `temperature` differs from `first_layer_temperature`, PrusaSlicer writes that command at the second layer. The transform leaves it active, so the nozzle leaves tier 0's temperature at the second layer and stays at the profile temperature until tier 1 starts. The report shows no error or warning, and the download is offered.

The RepRapFirmware dialect is planned for Phase 2 (`docs/overview.md`, ADR-0010), so missing support is not the bug. The bug is that Phase 1 accepts such a file silently: `packages/core/src/transform.ts:79-80` maps every flavor except `klipper` to the Marlin dialect, and `packages/core/src/validation.ts` has no check on the flavor. ADR-0009 also notes that RepRapFirmware reads `R` in `M109` as the standby temperature, so the inserted `M109 R230` may not set the tier 0 temperature either; that part was not tested.

## Reproduction

Take `fixtures/prusaslicer/other-layers-temperature.gcode` and make two edits, to match what PrusaSlicer writes for this flavor:

- `M104 S205 ; set temperature` (input line 567) becomes `G10 S205 ; set temperature`
- `; gcode_flavor = marlin` becomes `; gcode_flavor = reprapfirmware`

Run both files through `processGcode` with the fixture's config. Observed output (line numbers are output lines):

```
marlin errors 0 warnings [] neutralized 1 canDownload true
  44 M109 R230 ; [temptower] tier 0
  572 ; [temptower] neutralized: M104 S205 ; set temperature
  13072 M104 S225 ; [temptower] tier 1
reprapfirmware errors 0 warnings [] neutralized 0 canDownload true
  44 M109 R230 ; [temptower] tier 0
  572 G10 S205 ; set temperature
  13072 M104 S225 ; [temptower] tier 1
```

Expected: the report says the RepRapFirmware flavor is not supported in Phase 1, and no download is offered.
Actual: the download is offered with no warning, and `G10 S205` sets 205 °C from the second layer up in the tier labelled 230 °C.

The input is an edited fixture, not a real RepRapFirmware slice: no PrusaSlicer build was available on this machine.

## Suggested fix

Add a blocking validation error, for example `unsupported-gcode-flavor`, when the slicer config's `gcode_flavor` is `reprapfirmware`. ADR-0004 fixes the list of checks, so a new ADR adds it first, with a fixture that triggers it. Implementing the dialect itself stays in Phase 2.
