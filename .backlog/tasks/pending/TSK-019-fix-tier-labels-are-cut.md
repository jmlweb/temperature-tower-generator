---
id: TSK-019
title: Fix: Tier labels are cut by the keyhole and unreadable at block heights above 12 mm
status: pending
priority: P3
tags: [geometry, tower]
created: 2026-11-29
source: report/RPT-012
depends-on: []
---

# Fix: Tier labels are cut by the keyhole and unreadable at block heights above 12 mm

## Description

The engraved label in `packages/geometry/src/tower.ts` `labelLayout` starts at a fixed x = 22 mm and grows with the block height, while the keyhole widens toward it. Above a 12 mm block the keyhole cuts the last digit away, and `validateTowerConfig` accepts any block height of at least 6 mm. See RPT-012 for the measured read-backs.

## Acceptance Criteria

- [ ] A geometry test reads back every tier label at MIN_BLOCK_HEIGHT, at 10 mm, and at 13 mm and 20 mm (or the largest accepted block height if a cap is added), and each read-back equals textBitmap(label.text)
- [ ] labelLayout keeps the label clear of the keyhole at every accepted block height, or validateTowerConfig rejects block heights whose label cannot fit, with a tower-config.test.ts case for the rejection
- [ ] A new ADR is added first if the change contradicts ADR-0006
- [ ] The existing manifold and b + n·h height tests still pass

## Notes

## Learnings

## Progress Log

- [2026-11-29] Created