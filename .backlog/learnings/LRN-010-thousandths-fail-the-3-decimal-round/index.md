---
id: LRN-010
title: Thousandths fail the 3-decimal round only between 2^42 and 2^43
status: active
tags: [filename-codec, floating-point, property-testing]
task: TSK-021
created: 2026-12-08
---

Rounding a thousandth h = n/1000 via Math.round(h*1000)/1000 only fails for h in [2^42, 2^43) (4.4e12 to 8.8e12): sampling 300k draws per octave from 2^37 to 2^52 found misses only there (~0.6% of that octave). Below 2^42 the product is exact enough; above 2^43 the double spacing is coarser than 0.001, so n/1000 already snaps to a value that rounds back to itself. RPT-014's 0.28% uniform figure overstates it; fast-check's bias towards magnitude boundaries is what made the round-trip property hit the octave. A property test pinned to an old failing seed does not reproduce once the arbitrary's shape changes, so pin the counterexample value as a direct assertion too.
