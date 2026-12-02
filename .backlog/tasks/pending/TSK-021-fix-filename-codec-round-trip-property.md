---
id: TSK-021
title: Fix: Filename codec round-trip property test fails intermittently on thousandths heights validation rejects
status: pending
priority: P3
tags: []
created: 2026-12-02
source: report/RPT-014
depends-on: []
---

# Fix: Filename codec round-trip property test fails intermittently on thousandths heights validation rejects

## Description

The STL-name round-trip property test (`packages/core/src/filename-codec.test.ts:74`) fails about once every 5-15 runs because its height generator (`acceptedHeightArbitrary`, lines 9-13) produces large `n / 1000` values that `nameEncodingProblems` (`packages/core/src/tower-config.ts:284`) correctly rejects through floating-point error. CI and deploy both run `pnpm test`, so the flake fails pull requests and deploys at random. Fix the test generator, not validation. See RPT-014 for the counterexample and reproduction.

## Acceptance Criteria

- [ ] acceptedHeightArbitrary in packages/core/src/filename-codec.test.ts draws only heights for which roundToNameDecimals(h) === h, in both branches
- [ ] A regression case runs the round-trip test with seed -1125203290 (or asserts the counterexample height 4399942016342.605 is rejected by validateTowerConfig) and passes
- [ ] pnpm test passes 20 consecutive runs locally
- [ ] LRN-006 no longer recommends unfiltered thousandths integers / 1000 as the accepted set

## Notes

## Learnings

## Progress Log

- [2026-12-02] Created