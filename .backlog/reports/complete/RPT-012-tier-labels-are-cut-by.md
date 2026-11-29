---
id: RPT-012
title: Tier labels are cut by the keyhole and unreadable at block heights above 12 mm
type: bug
severity: medium
status: triaged
created: 2026-11-29
triaged: 2026-11-29
task-id: TSK-019
---

## Summary

The engraved temperature label grows with the block height in both directions, and its left edge stays at a fixed X while the keyhole, centred at a fixed X, widens toward it. Measured: a 12 mm block reads correctly, a 13 mm block does not. Above 12 mm the label runs into the keyhole, so the last digit is cut away. `validateTowerConfig` has no upper bound on `blockHeight`, so the form accepts these configs and the STL downloads with unreadable labels. ADR-0006 requires readable temperature labels on each block.

## Where

- `packages/geometry/src/tower.ts:104-120` (`labelLayout`): `cell = (D.labelHeight * s) / GLYPH_ROWS` with `s = blockHeight / 10`, while `x: D.labelX` is fixed at 22 mm. A 3-digit label is `17 * cell = 10.2 * s` mm wide.
- `packages/geometry/src/tower.ts:264-269`: the keyhole is centred at the fixed `holeX: 38.9`, but its radius (`3.9 * s`) and slot width scale with the block height, so its left edge is at `38.9 - 3.9 * s`. The label reaches it once `22 + 10.2 * s > 38.9 - 3.9 * s`, i.e. `blockHeight > ~12 mm`.
- `packages/core/src/tower-config.ts:298` (`validateTowerConfig`): only `blockHeight >= MIN_BLOCK_HEIGHT` is checked; there is no maximum.
- `packages/geometry/src/tower.test.ts:32` checks the label read-back only at `blockHeight: 8`.

## Reproduction

Build a tower with `{ material: 'PLA', startTemperature: 230, endTemperature: 220, step: 5, baseHeight: 1.4, waitForTemperature: false }` and vary `blockHeight`, then compare `readLabel(mesh, label)` with `textBitmap(label.text)` for every tier (script run with `node` against `packages/geometry/src`):

```
10   manifold true labelX 22 .. 32.20 badLabels 0
12   manifold true labelX 22 .. 34.24 badLabels 0
13   manifold true labelX 22 .. 35.26 badLabels 3
14   manifold true labelX 22 .. 36.28 badLabels 3
20   manifold true labelX 22 .. 42.40 badLabels 3
30   manifold true labelX 22 .. 52.60 badLabels 3
```

Read-back of tier 0 ("230") at `blockHeight: 14`; the "0" is destroyed by the keyhole:

```
.###..#####..#...
#...#....#..#....
....#...#...#....
...#.....#..#.#..
..#.......#.##..#
.#....#...#.#...#
#####..###...###.
```

## Expected

Every accepted config yields labels that read back as their tier temperature. Either the label layout keeps clear of the keyhole at every accepted block height, or validation rejects block heights whose label would not fit.
