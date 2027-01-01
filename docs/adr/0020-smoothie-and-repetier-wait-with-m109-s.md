# 0020. Smoothie and Repetier waiting tiers use `M109 S`

**Status:** accepted; amends the dialect rule of ADR-0012 and the "every other flavor" line of ADR-0018

## Context
ADR-0012 gives every `gcode_flavor` except `klipper` the Marlin waiting command, `M109 R<t>`, and ADR-0018 kept that for every flavor it does not refuse. PrusaSlicer also offers the `smoothie` and `repetier` flavors, and neither firmware reads `R` in `M109` (RPT-021):

- **Smoothieware** (`TemperatureControl.cpp`, branch `edge`, file last changed in `1fe5b63e98671a388a9876c7333cb7a837e21b94`): the `M104`/`M109` branch runs only when the line has an `S`. It then waits with `while ( get_temperature() < target_temperature )`, so only while heating.
- **Repetier-Firmware** (branch `master`): `M109` sets a temperature only for `S` or `H` (`Commands.cpp`, file last changed in `6555f37661c70d3365d5e296bf02399f6228e11f`). `Extruder::setTemperatureForExtruder` (`Extruder.cpp`, file last changed in `2bbda51eb6407faf29a09987fd635c86818d32db`) then waits while heating and while cooling.

Both skip `M109 R<t>`. Tier 0 kept the profile's temperature, and with `waitForTemperature` on the whole tower did, while its labels said otherwise and the report showed no issue.

PrusaSlicer itself writes `M109 S<t>` for both flavors (`GCodeWriter::set_temperature`, tag `version_2.9.4`).

## Decision
- `gcode_flavor` values `klipper`, `smoothie` and `repetier` select the form that reads only `S`: waiting tiers are `M109 S<t>`, the others stay `M104 S<t>`. The dialect is named `s-only` in the code, because it is no longer specific to Klipper.
- Every other accepted flavor, and a file with no `gcode_flavor`, keeps `M109 R<t>` (ADR-0010). `reprapfirmware` is still refused (ADR-0018).
- Both marker styles (inline and own-line, ADR-0007) use the same command.

## Consequences
- Output for the `marlin`, `marlin2` and `klipper` flavors, and for files with no flavor, is unchanged.
- Smoothieware waits only while heating, so on a descending tower with `waitForTemperature` on, a cooling tier can start before the nozzle reaches its temperature. ADR-0012 already accepts this for Klipper hotends with bang-bang control.
- The synthetic fixtures `smoothie-flavor` and `repetier-flavor` show the commands with `waitForTemperature` on. The firmware behaviour comes from reading the sources; nothing was run on a printer.
- The flavors `teacup`, `makerware`, `sailfish`, `mach3`, `machinekit` and `no-extrusion` keep `M109 R<t>`. Their firmware has not been checked.
- Ruled out: refusing both flavors as ADR-0018 does, because a command that sets the temperature on them exists.
