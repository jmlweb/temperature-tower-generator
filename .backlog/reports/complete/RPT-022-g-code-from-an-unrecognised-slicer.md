---
id: RPT-022
title: G-code from an unrecognised slicer skips the flavor checks, so Klipper files get M109 R
type: bug
severity: medium
status: triaged
created: 2027-01-01
triaged: 2027-01-01
task-id: TSK-029
---

## Observed

`packages/core/src/slicers/registry.ts:25-26` returns `UNKNOWN_SLICER` when no reader detects the file, and that object has an empty `config` (`registry.ts:21`). Two safeguards read `gcode_flavor` from that map, so both stop working even when the file states its flavor:

- `packages/core/src/transform.ts:83-84` falls back to the Marlin dialect, so a Klipper file gets `M109 R<t>`. Klipper reads only `S`, so this sets the target to 0 and turns the heater off (ADR-0012).
- `packages/core/src/validation.ts:69-70` does not refuse `reprapfirmware` (ADR-0018).

`packages/core/src/validation.ts` has no check on the slicer itself. The report shows "Not recognised" and "Phase 1 supports PrusaSlicer" as a plain fact (`apps/web/src/report-view.ts:58`), with no warning or error, and the download is offered.

Missing support for other slicers is not the bug (ADR-0003 leaves it to Phase 2). The bug is that the file is processed silently with the wrong command.

## Reproduction

Take `fixtures/prusaslicer/klipper-labels.gcode`, which carries `; gcode_flavor = klipper`, and replace only `PrusaSlicer 3.0.0-alpha12` in its first line. Run each version through `processGcode` with the fixture's config. Observed:

```
PrusaSlicer 3.0.0-alpha12 | slicer PrusaSlicer | errors 0 warnings [] canDownload true
   M109 S230 ; [temptower] tier 0
SuperSlicer 2.5.59 | slicer unknown | errors 0 warnings [] canDownload true
   M109 R230 ; [temptower] tier 0
OrcaSlicer 2.3.0 | slicer unknown | errors 0 warnings [] canDownload true
   M109 R230 ; [temptower] tier 0
```

With `; gcode_flavor = reprapfirmware` in the same file:

```
reprapfirmware PrusaSlicer 3.0.0-alpha12 errors ["unsupported-gcode-flavor"] canDownload false
reprapfirmware SuperSlicer 2.5.59 errors [] canDownload true
```

Expected: the user is stopped, or at least warned, before downloading output for a slicer the tool cannot read.
Actual: the download is offered with no warning.

The inputs are relabelled PrusaSlicer fixtures, not real SuperSlicer or OrcaSlicer slices. Nothing was printed; the effect of `M109 R` on Klipper comes from ADR-0012.

## Impact

On Klipper the nozzle starts cooling just before the first extruding move, and Klipper stops with "Extrude below minimum temp" (ADR-0012).
