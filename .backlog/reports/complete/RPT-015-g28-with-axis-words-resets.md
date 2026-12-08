---
id: RPT-015
title: G28 with axis words resets Z in motion analysis, so a mid-print pause is rejected as variable layer height and multiple objects
type: bug
severity: low
status: triaged
created: 2026-12-08
triaged: 2026-12-08
task-id: TSK-022
---

## Observed

`analyzeMotion` treats every `G28` as homing all axes: `packages/core/src/motion.ts:111-115` sets `x = 0`, `y = 0` and `z = 0` regardless of the axis words. Marlin and Prusa firmware home only the named axes, so `G28 X` leaves Z where it is. After a `G28 X` the motion model believes the nozzle is at Z 0 (or at Z 0 plus any relative move), and the next extruding move opens a new, descending "layer".

A common way to get this mid-print is a manual pause inserted as PrusaSlicer custom G-code at a layer (raise Z relatively, park X, wait, lower Z relatively):

```
G91
G1 Z10
G90
G28 X
M0
G91
G1 Z-10
G90
```

## Reproduction

Take `fixtures/prusaslicer/zhop-off_abs-e_0.20.gcode` (config from `zhop-off_abs-e_0.20.config.json`) and insert the block above right after the `G1 Z5 F720` that follows `;Z:5` (input line 9782). Run it through `processGcode`:

```
original errors []
with pause errors [ 'variable-layer-height', 'multiple-objects' ]
```

The model computes Z = 0 + 10 - 10 = 0 after the pause, so the rest of layer 5.0 becomes a layer at Z 0 (descending), which trips both checks in `packages/core/src/validation.ts:58-71`. The download is blocked although the file is a valid single-object, uniform-height tower. On real firmware Z returns to 5.0.

## Expected

`G28` with axis words (`X`, `Y`, `Z`) resets only those axes; bare `G28` (and Prusa's `G28 W`, which homes all axes without mesh levelling) keeps resetting X, Y and Z. A unit test in `packages/core/src/motion.test.ts` covers `G28 X` mid-print keeping the layer Z, and the pause input above produces no errors.
