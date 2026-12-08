---
id: TSK-021
title: Fix: Filename codec round-trip property test fails intermittently on thousandths heights validation rejects
status: complete
priority: P3
tags: []
created: 2026-12-02
source: report/RPT-014
depends-on: []
started: 2026-12-08
completed: 2026-12-08
---

# Fix: Filename codec round-trip property test fails intermittently on thousandths heights validation rejects

## Description

The STL-name round-trip property test (`packages/core/src/filename-codec.test.ts:74`) fails about once every 5-15 runs because its height generator (`acceptedHeightArbitrary`, lines 9-13) produces large `n / 1000` values that `nameEncodingProblems` (`packages/core/src/tower-config.ts:284`) correctly rejects through floating-point error. CI and deploy both run `pnpm test`, so the flake fails pull requests and deploys at random. Fix the test generator, not validation. See RPT-014 for the counterexample and reproduction.

## Acceptance Criteria

- [x] acceptedHeightArbitrary in packages/core/src/filename-codec.test.ts draws only heights for which roundToNameDecimals(h) === h, in both branches — evidence: both branches end in .filter(hasNameDecimals); without the integer-branch filter, filename-codec.test.ts failed 2/15 runs (2026-12-08)
- [x] A regression case runs the round-trip test with seed -1125203290 (or asserts the counterexample height 4399942016342.605 is rejected by validateTowerConfig) and passes — evidence: pnpm vitest run packages/core/src/filename-codec.test.ts → RPT-014 seed test and counterexample rejection test pass (2026-12-08)
- [x] pnpm test passes 20 consecutive runs locally — evidence: pnpm test ×20 → 20/20 passed (2026-12-08)
- [x] LRN-006 no longer recommends unfiltered thousandths integers / 1000 as the accepted set — evidence: LRN-006 says to filter every branch by roundToNameDecimals(h) === h (2026-12-08)

## Notes

## Learnings

- LRN-010: Thousandths fail the 3-decimal round only between 2^42 and 2^43
## Progress Log

- [2026-12-02] Created
- [2026-12-08] Started
- [2026-12-08] criterion 1 — evidence: packages/core/src/filename-codec.test.ts acceptedHeightArbitrary filters both branches with hasNameDecimals (landed in ffe800e); removing the integer-branch filter → pnpm vitest run filename-codec.test.ts failed 2/15 runs (2026-12-08)
- [2026-12-08] criterion 2 — evidence: pnpm vitest run packages/core/src/filename-codec.test.ts → 'round-trips losslessly with the RPT-014 seed' (seed -1125203290) and 'rejects the RPT-014 thousandth' (4399942016342.605 rejected by validateTowerConfig) pass (2026-12-08)
- [2026-12-08] criterion 3 — evidence: for i in 1..20: pnpm test → 20/20 passed, 147 tests each (2026-12-08)
- [2026-12-08] criterion 4 — evidence: LRN-006 now says to filter every branch by roundToNameDecimals(h) === h and documents the [2^42, 2^43) rejection range (2026-12-08)
- [2026-12-08] Completed
- [2026-12-08] Attached evidence to criteria 1-4 (2026-12-08)