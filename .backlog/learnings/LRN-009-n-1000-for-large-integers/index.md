---
id: LRN-009
title: n / 1000 for large integers is not an exact 3-decimal double
status: active
tags: [testing, property, filename-codec]
task: TSK-019
created: 2026-12-02
---

## Context
The round-trip property in `filename-codec.test.ts` drew heights as `integer / 1000` up to MAX_SAFE_INTEGER and failed intermittently (seed -1975641701).

## Insight
For large n, `n / 1000` (e.g. 4427424664985.563) does not survive `roundToNameDecimals`, so validation rightly rejects it with "must have at most 3 decimals". The arbitrary, not the codec, was wrong.

## Application
Filter every generated height with `roundToNameDecimals(n) === n`, not only the double branch.
