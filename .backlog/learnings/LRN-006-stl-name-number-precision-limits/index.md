---
id: LRN-006
title: STL name number precision limits for tower heights
status: active
tags: [filename-codec, validation, floating-point]
task: TSK-017
created: 2026-11-20
---

The STL name codec rounds numbers to 0.001 and writes them with String, so a height round-trips only if Math.round(n*1000)/1000 === n and n < 1e21.

- Math.round(1e20*1000)/1000 !== 1e20: very large heights fail the decimals check through floating-point error.
- String switches to exponent form at 1e21 (and ${1e21} renders as 1e+21); the decode regex cannot parse it.
- Not every thousandth is accepted: below 2^53, sampling found heights in [2^42, 2^43) (4.4e12 to 8.8e12) where h*1000 loses precision. Math.round then lands on a neighbouring thousandth (4399942016342.605 rounds to ...342.606), so validation rightly rejects them (RPT-014, LRN-010).
- For property tests, draw candidates (integers / 1000, or doubles) and filter every branch by the predicate roundToNameDecimals(h) === h. Unfiltered integers / 1000 hit that range often enough under fast-check bias that the round-trip property flaked once per 5-15 runs. fc.pre over raw fc.double heights almost never passes.
