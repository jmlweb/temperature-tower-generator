# 0018. Refuse G-code sliced with the RepRapFirmware flavor

**Status:** accepted; adds an error to the ADR-0004 list and narrows the ADR-0012 dialect rule; ADR-0020 changes the waiting command for the `smoothie` and `repetier` flavors

## Context
ADR-0012 maps every `gcode_flavor` except `klipper` to the Marlin dialect, so a file with `gcode_flavor = reprapfirmware` was processed as Marlin and offered for download with no warning (RPT-018).

For this flavor PrusaSlicer sets temperatures with `G10 S<temp>` instead of `M104` (`GCodeWriter::set_temperature`, tag `version_2.9.4`, as recorded in RPT-018). The transform reads and neutralizes only `M104` and `M109` (ADR-0002). When the filament's `temperature` differs from `first_layer_temperature`, the `G10` at the second layer stays active and replaces tier 0's temperature until tier 1 starts. RepRapFirmware also reads `R` in `M109` as the standby temperature (ADR-0009), so the inserted waiting command is not known to work there.

The RepRapFirmware dialect belongs to Phase 2 (`docs/overview.md`, ADR-0010).

## Decision
- Validation emits the `unsupported-gcode-flavor` error when the slicer config has `gcode_flavor = reprapfirmware`. The message names the flavor. Like every ADR-0004 error, it blocks the download and produces no output.
- The check reads the merged slicer config map, so it covers the config block of plain G-code and the metadata blocks of binary G-code (ADR-0007).
- It runs before the motion checks, so the user sees it even when no extrusion is found.
- Every other flavor, and a file with no `gcode_flavor`, keeps the ADR-0012 behaviour.

## Consequences
- RepRapFirmware users get a clear refusal instead of a tower whose labels do not match its temperatures.
- Output for the `marlin`, `marlin2` and `klipper` flavors, and for files with no flavor, is unchanged.
- A synthetic fixture, `unsupported-gcode-flavor`, triggers the error (ADR-0004).
- When Phase 2 adds the RepRapFirmware dialect, a new ADR removes the flavor from the refused list.
- Ruled out: a warning, because the known result is a wrong tower; and an allowlist of flavors, because it would refuse files that are accepted today without a report that they fail.
