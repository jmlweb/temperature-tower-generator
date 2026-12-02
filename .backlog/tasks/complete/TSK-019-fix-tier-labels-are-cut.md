---
id: TSK-019
title: Fix: Tier labels are cut by the keyhole and unreadable at block heights above 12 mm
status: complete
priority: P3
tags: [geometry, tower]
created: 2026-11-29
source: report/RPT-012
depends-on: []
started: 2026-12-02
completed: 2026-12-02
---

# Fix: Tier labels are cut by the keyhole and unreadable at block heights above 12 mm

## Description

The engraved label in `packages/geometry/src/tower.ts` `labelLayout` starts at a fixed x = 22 mm and grows with the block height, while the keyhole widens toward it. Above a 12 mm block the keyhole cuts the last digit away, and `validateTowerConfig` accepts any block height of at least 6 mm. See RPT-012 for the measured read-backs.

## Acceptance Criteria

- [x] A geometry test reads back every tier label at MIN_BLOCK_HEIGHT, at 10 mm, and at 13 mm and 20 mm (or the largest accepted block height if a cap is added), and each read-back equals textBitmap(label.text)
- [x] labelLayout keeps the label clear of the keyhole at every accepted block height, or validateTowerConfig rejects block heights whose label cannot fit, with a tower-config.test.ts case for the rejection
- [x] A new ADR is added first if the change contradicts ADR-0006
- [x] The existing manifold and b + n·h height tests still pass

## Notes

## Learnings

- LRN-008: Tier features scale with block height but the bar does not, so the label space closes near 23 mm
- LRN-009: n / 1000 for large integers is not an exact 3-decimal double
## Progress Log

- [2026-11-29] Created
- [2026-12-02] Started
- [2026-12-02] criterion 1 — evidence: pnpm vitest run packages/geometry → 'reads back every tier label at a 6/10/13/20 mm block' pass, readLabel equals textBitmap for every tier (13 mm failed before the fix; 20 mm is MAX_BLOCK_HEIGHT) (2026-12-02)
- [2026-12-02] criterion 2 — evidence: labelLayout shifts/shrinks the label between overhang and keyhole; pure sweep 6..20 mm every 0.05 mm asserts clearance of overhang, keyhole, slot and window; validateTowerConfig rejects > 20 mm, tower-config.test.ts 'rejects block heights whose tier label would not fit' → pass (2026-12-02)
- [2026-12-02] criterion 3 — evidence: no ADR needed: ADR-0006 keeps 'any valid config yields a matching tower' (validation defines valid, like TSK-017's height bound which added no ADR), and labels from 10 mm up never drop below the 10 mm reference size, asserted in the sweep test (2026-12-02)
- [2026-12-02] criterion 4 — evidence: pnpm test → 13 files passed, 145 tests passed (manifold and b + n·h tests included); pnpm typecheck and pnpm build exit 0 (2026-12-02)
- [2026-12-02] Completed