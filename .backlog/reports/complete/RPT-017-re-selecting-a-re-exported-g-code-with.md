---
id: RPT-017
title: Re-selecting a re-exported G-code with the same name in Browse files does not reload it
type: bug
severity: low
status: triaged
created: 2026-12-20
triaged: 2026-12-20
task-id: TSK-024
---

## Observed

`apps/web/src/main.ts:243-246` loads a file only on the file input's `change` event and never clears `fileInput.value` afterwards (`rg -n "fileInput" apps/web/src` shows no reset; the input is created at `apps/web/src/main.ts:100`).

Per MDN (`<input type="file">`, "Detecting cancellations"): "The `cancel` event is fired when the user does not change their selection, reselecting the previously selected files." The HTML Standard ("show the picker, if applicable") leaves it to the user agent whether re-selecting the same files counts as a dismissal; when it does, no `input` or `change` event fires.

## Reproduction

1. Slice the tower in PrusaSlicer and export `tower.gcode`.
2. Load it with "Browse files". The report renders (say, with a `variable-layer-height` error, or with the old filament profile).
3. Fix the slice in PrusaSlicer and export again over the same `tower.gcode`.
4. Click "Browse files" and pick `tower.gcode` again.

Expected: the new bytes are read, inspected and transformed, and the report updates.
Actual: in browsers that treat the same path as a dismissal, `change` does not fire and `loadFile` never runs. The report and the download stay those of the first export, with no message that the new file was ignored. A download then serves G-code transformed from the stale slice.

Drag-and-drop (`apps/web/src/main.ts:259-264`) is not affected, so severity is low.

## Suggested fix

Clear `fileInput.value = ''` in the `change` handler after taking `fileInput.files[0]`, so the next pick of the same path fires `change`.
