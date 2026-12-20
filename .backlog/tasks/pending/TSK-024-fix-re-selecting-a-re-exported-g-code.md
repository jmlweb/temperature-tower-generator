---
id: TSK-024
title: Fix: Re-selecting a re-exported G-code with the same name in Browse files does not reload it
status: pending
priority: P4
tags: []
created: 2026-12-20
source: report/RPT-017
depends-on: []
---

# Fix: Re-selecting a re-exported G-code with the same name in Browse files does not reload it

## Description

From RPT-017. `apps/web/src/main.ts:243-246` loads a file only on the file input's `change` event and never resets `fileInput.value`. Browsers that treat re-selecting the same path as a dismissal fire `cancel` instead of `change` (MDN, `<input type="file">`), so a G-code re-exported over the same file name is ignored and the stale report and download remain. Clear `fileInput.value = ''` after taking `fileInput.files[0]`.

## Acceptance Criteria

- [ ] The file input change handler clears fileInput.value after reading the selected file, so picking the same path again fires change
- [ ] Picking a re-exported file with the same name via Browse files reloads it: the report and download reflect the new bytes
- [ ] Drag-and-drop loading keeps working unchanged
- [ ] A test covers loading the same file name twice through the file input

## Notes

## Learnings

## Progress Log

- [2026-12-20] Created