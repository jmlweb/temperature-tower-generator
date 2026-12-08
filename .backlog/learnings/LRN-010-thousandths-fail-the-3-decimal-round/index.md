---
id: LRN-010
title: Below 2^53, thousandths fail the 3-decimal round only between 2^42 and 2^43
status: active
tags: [filename-codec, floating-point, property-testing]
task: TSK-021
created: 2026-12-08
---

For a thousandth h = n/1000, Math.round(h*1000)/1000 === h failed only for h in [2^42, 2^43) (4.4e12 to 8.8e12) when sampling 300k draws per octave of h from 2^37 to 2^53; about 0.6% of that octave misses (4399942016342.605 rounds to ...342.606). Larger heights fail again (1e20 does, see LRN-006), so this holds only below 2^53. That octave is about half of [0, MAX_SAFE_INTEGER / 1000], which matches RPT-014's ~0.28% rate for uniform integers / 1000. A property test pinned to an old failing seed stops reaching the counterexample once the arbitrary's shape changes, so also pin the counterexample value as a direct assertion.
