---
id: TSK-024
title: Fix: Re-selecting a re-exported G-code with the same name in Browse files does not reload it
status: complete
priority: P4
tags: []
created: 2026-12-20
source: report/RPT-017
depends-on: []
started: 2026-12-23
completed: 2026-12-23
---

# Fix: Re-selecting a re-exported G-code with the same name in Browse files does not reload it

## Description

From RPT-017. `apps/web/src/main.ts:243-246` loads a file only on the file input's `change` event and never resets `fileInput.value`. Browsers that treat re-selecting the same path as a dismissal fire `cancel` instead of `change` (MDN, `<input type="file">`), so a G-code re-exported over the same file name is ignored and the stale report and download remain. Clear `fileInput.value = ''` after taking `fileInput.files[0]`.

## Acceptance Criteria

- [x] The file input change handler clears fileInput.value after reading the selected file, so picking the same path again fires change
- [x] Picking a re-exported file with the same name via Browse files reloads it: the report and download reflect the new bytes
- [x] Drag-and-drop loading keeps working unchanged
- [x] A test covers loading the same file name twice through the file input

## Notes

## Learnings

- LRN-014: Web tests load fixtures with ?raw because node:fs fails typecheck
## Progress Log

- [2026-12-20] Created
- [2026-12-23] Started
- [2026-12-23] criterion 1 — evidence: pnpm vitest run apps/web/src/file-picker.test.ts → 'clears the input value' failed before the fix, passes after; built app in Chrome shows an empty input value after a pick (2026-12-23)
- [2026-12-23] criterion 2 — evidence: pnpm vitest run apps/web/src/file-picker.test.ts → same-name reload test failed before the fix, passes after; built app in Chrome → second report and download hold the new bytes (2026-12-23)
- [2026-12-23] criterion 3 — evidence: drop handlers unchanged in git diff; synthetic drop on the built app in Chrome → report and download hold the dropped bytes (2026-12-23)
- [2026-12-23] criterion 4 — evidence: pnpm test → 167 passed, 5 skipped, including apps/web/src/file-picker.test.ts (2026-12-23)
- [2026-12-23] Completed