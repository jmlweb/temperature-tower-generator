---
id: TSK-022
title: Fix: G28 with axis words resets Z in motion analysis
status: complete
priority: P4
tags: []
created: 2026-12-08
source: report/RPT-015
depends-on: []
started: 2026-12-11
completed: 2026-12-11
---

# Fix: G28 with axis words resets Z in motion analysis

## Description

Source: RPT-015. `analyzeMotion` resets X, Y and Z on every `G28` (`packages/core/src/motion.ts:111-115`), but firmware homes only the named axes. A mid-print pause in custom G-code (`G91`, `G1 Z10`, `G90`, `G28 X`, `M0`, `G91`, `G1 Z-10`, `G90`) leaves the model at Z 0, so the rest of the layer becomes a descending layer and validation blocks the download with `variable-layer-height` and `multiple-objects`.

Likely direction: in the `G28` case reset only the axes whose words are present, and all three when none is (bare `G28`, `G28 W`). Layer boundaries still come from motion state (ADR-0003); no ADR change is needed because the model only follows firmware semantics more closely.

## Acceptance Criteria

- [x] G28 with axis words (X, Y or Z) in packages/core/src/motion.ts resets only the named axes; bare G28 and G28 W still reset X, Y and Z — evidence: homedAxes in motion.ts; motion.test.ts covers G28 X0 Y0, g28 x y, G28 Z, bare G28 and G28 W (2026-12-11)
- [x] A unit test in packages/core/src/motion.test.ts shows G28 X mid-print keeps the current layer Z and adds no descending layer — evidence: pause test gives layers [0.2, 0.4, 0.6], none descending (2026-12-11)
- [x] The RPT-015 pause block inserted into a sliced fixture produces no variable-layer-height or multiple-objects error — evidence: fixtures/g28-pause.test.ts: zhop-off_abs-e_0.20 with the pause reports no errors (2026-12-11)
- [x] pnpm typecheck and pnpm test pass — evidence: typecheck exit 0; 158 tests passed, 5 skipped (2026-12-11)

## Notes

## Learnings

- LRN-012: G28 axis letters must be read from the raw command, the parser drops valueless words
## Progress Log

- [2026-12-08] Created
- [2026-12-08] Grooming note (2026-12-08): parseGcodeLine drops valueless letters, so G28 X and G28 W both parse with words = {} like bare G28 (G28 X0 gives {X:0}). Resetting only the axes present in words would be a no-op; read the axis letters X, Y, Z from the command text before the semicolon instead, or make the parser keep valueless letters.
- [2026-12-08] Grooming note (2026-12-08): correction to RPT-015 arithmetic. The model goes Z 15 after G1 Z10, then 0 at G28 X, then -10 after G1 Z-10, so the descending layer is at Z -10 (layer 24, height -14.8) followed by a layer at Z 5. The error codes reproduce as reported.
- [2026-12-11] Started
- [2026-12-11] criterion 1 — evidence: npx vitest run packages/core/src/motion.test.ts → 'homes only the axes G28 names…', 'reads G28 axis words with or without values…' and 'homes X, Y and Z on a bare G28 and on G28 W' pass (2026-12-11)
- [2026-12-11] criterion 2 — evidence: npx vitest run packages/core/src/motion.test.ts → G28 X pause test gives layers [0.2, 0.4, 0.6], none descending (failed before fix with [0.2, 0.4, -10, 0.6]) (2026-12-11)
- [2026-12-11] criterion 3 — evidence: npx vitest run fixtures/g28-pause.test.ts → zhop-off_abs-e_0.20 with the RPT-015 pause after 'G1 Z5 F720' reports errors [] and canDownload true (failed before fix with variable-layer-height, multiple-objects) (2026-12-11)
- [2026-12-11] criterion 4 — evidence: pnpm typecheck → exit 0; pnpm test → 14 files passed, 158 tests passed, 5 skipped; pnpm build → built (2026-12-11)
- [2026-12-11] Completed