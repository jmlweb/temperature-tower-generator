---
id: TSK-023
title: Fix: A superseded G-code upload can overwrite the newer one, so the report and download belong to a file other than the one shown
status: complete
priority: P4
tags: [web, bug]
created: 2026-12-17
source: report/RPT-016
depends-on: []
started: 2026-12-20
completed: 2026-12-20
---

# Fix: A superseded G-code upload can overwrite the newer one, so the report and download belong to a file other than the one shown

## Description

From RPT-016. `loadFile` in `apps/web/src/main.ts:217-241` lacks a staleness guard, so an older upload whose bytes resolve later replaces the worker's loaded file and the rendered report while the file chip still names the newer file. Add a load generation token checked after each await, like `runId` for transforms, and make sure the worker ends up holding the latest file.

## Acceptance Criteria

- [x] A loadFile call superseded by a newer file selection stops after each await and does not change the config, loadedFileName, status or report
- [x] After dropping a large file then a small one, the worker holds, transforms and offers for download only the last selected file
- [x] The Keep my previous values button restores the config that was in step 1 before the latest upload
- [x] A unit test covers the out-of-order resolution of two uploads

## Notes

## Learnings

- LRN-013: Check upload staleness before posting inspect to the FIFO G-code worker
## Progress Log

- [2026-12-17] Created
- [2026-12-20] Started
- [2026-12-20] criterion 1 — evidence: pnpm vitest run apps/web/src/upload-loader.test.ts ('resolves after', 'resolves before', 'does not report a read error for a superseded file') → passed; 5 of 6 fail with the isSuperseded guards removed (2026-12-20)
- [2026-12-20] criterion 2 — evidence: pnpm vitest run apps/web/src/upload-loader.test.ts ('ignores a large file whose bytes arrive after a newer small file') → passed: worker inspect order ['small.gcode'], only 'transform small.gcode' runs (2026-12-20)
- [2026-12-20] criterion 3 — evidence: pnpm vitest run apps/web/src/upload-loader.test.ts ('offers to restore the step 1 config from before the latest upload') → passed: undo receives the original config, not the one a superseded upload recovered; main.ts wires offerUndo to showRecoveryNotice (2026-12-20)
- [2026-12-20] criterion 4 — evidence: pnpm test → 164 passed, 5 skipped; apps/web/src/upload-loader.test.ts covers out-of-order resolution of two uploads (2026-12-20)
- [2026-12-20] Completed