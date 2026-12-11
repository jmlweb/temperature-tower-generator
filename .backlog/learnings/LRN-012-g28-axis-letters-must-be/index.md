---
id: LRN-012
title: G28 axis letters must be read from the raw command, the parser drops valueless words
status: active
tags: [gcode, motion, parser]
task: TSK-022
created: 2026-12-11
---

`parseGcodeLine` keeps only letters followed by a number, so `G28 X` and `G28 W` both parse with `words = {}`, same as bare `G28`. Code that needs flag-style words (G28 axes) must read letters from `line.raw` before the `;`. `motion.ts` `homedAxes` does this: named X/Y/Z axes reset, none named (bare `G28`, `G28 W`, `G28 O`) resets all three.
