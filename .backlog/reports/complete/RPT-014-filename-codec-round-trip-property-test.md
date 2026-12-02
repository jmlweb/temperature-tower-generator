---
id: RPT-014
title: Filename codec round-trip property test fails intermittently on thousandths heights validation rejects
type: bug
severity: medium
status: triaged
created: 2026-12-02
triaged: 2026-12-02
task-id: TSK-021
---

## Observed

`pnpm test` failed on 1 of 4 runs on a clean `main` (d7601ac), and 1 of 7 looped runs of the core property suites. The failing test is `packages/core/src/filename-codec.test.ts:74` ("round-trips losslessly"):

```
FAIL  packages/core/src/filename-codec.test.ts > filename codec > round-trips losslessly (with seed=-1125203290)
Error: Property failed after 64 tests
{ seed: -1125203290, path: "63:0:0:0:0:8:8:3:10:1:6:2:0:6:6", endOnFailure: true }
Counterexample: [{"material":"PLA","startTemperature":150,"endTemperature":150,"step":1,"blockHeight":4399942016342.605,"baseHeight":1,"waitForTemperature":false}]
Caused by: AssertionError: expected [ Array(1) ] to deeply equal []
```

CI (`.github/workflows/ci.yml`) and the Pages deploy (`.github/workflows/deploy.yml`) both run `pnpm test`, so the flake can fail a pull request or block a deploy at random.

## Cause

`acceptedHeightArbitrary` (`packages/core/src/filename-codec.test.ts:9-13`) claims every `n / 1000` with integer `n` up to `Number.MAX_SAFE_INTEGER` is accepted by validation. It is not: `nameEncodingProblems` (`packages/core/src/tower-config.ts:284`) rejects a height when `roundToNameDecimals(h) !== h`, and for large `h` the product `h * 1000` loses precision, so `Math.round(h * 1000) / 1000` lands on a neighbouring double.

Reproduction (node 24, from the repo root):

```ts
import { validateTowerConfig, roundToNameDecimals, Material } from './packages/core/src/tower-config.ts'
const h = 4399942016342.605 // = 4399942016342605 / 1000
roundToNameDecimals(h)        // 4399942016342.606
validateTowerConfig({ material: Material.PLA, startTemperature: 230, endTemperature: 190, step: 5, blockHeight: h, baseHeight: 2, waitForTemperature: false })
// [ 'block height must have at most 3 decimals' ]
```

About 0.28% of uniformly drawn `n / 1000` values below 2^53 are rejected this way; fast-check's bias towards large values makes the test hit one roughly once per 5-15 runs. Validation is right to reject them (the encoder writes `...342.606`, so the name would not round-trip); the test generator is wrong. LRN-006 recommends the same flawed generator ("thousandths integers / 1000").

## Suggested fix

Filter the integer branch of `acceptedHeightArbitrary` with the same predicate as the double branch (`roundToNameDecimals(h) === h`), and correct LRN-006's advice.
