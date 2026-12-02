---
id: LRN-008
title: Tier features scale with block height but the bar does not, so the label space closes near 23 mm
status: active
tags: [geometry, tower]
task: TSK-019
created: 2026-12-02
---

## Context
TSK-019: labels cut by the keyhole above 12 mm blocks.

## Insight
- In `tower.ts` the overhang underside is scaled in x and z by `s = blockHeight / 10`, and the keyhole radius and slot width scale with `s` too, while the bar stays 45 mm long. The overhang reaches x = 22 near a 23.7 mm block and the hole radius grows past the bar near 100 mm, so no layout fits the label at every height; an upper bound in `validateTowerConfig` is required (MAX_BLOCK_HEIGHT = 20).
- Use the hole's chord at the label's z range, not its leftmost point at `holeZ`, when computing the keyhole bound: the label sits below the hole centre.

## Application
Any new scaled feature must be checked against the label sweep test in `tower.test.ts`; raising MAX_BLOCK_HEIGHT requires the sweep to still pass.
