---
id: RPT-016
title: A superseded G-code upload can overwrite the newer one, so the report and download belong to a file other than the one shown
type: bug
severity: low
status: triaged
created: 2026-12-17
triaged: 2026-12-17
task-id: TSK-023
---

## Observed

`loadFile` in `apps/web/src/main.ts:217-241` has no staleness check after its awaits. The only guard, `runId` (`main.ts:135-137`, bumped in `resetReport` at `main.ts:160`), protects `runTransform`, but a stale `loadFile` continues after `await gcode.inspect(...)` (`main.ts:226`) and still calls `configForm.setConfig` (`main.ts:231`), sets `loadedFileName` (`main.ts:235`) and calls `runTransform` (`main.ts:237`), which bumps `runId` again and so makes the stale load the winner.

The worker keeps only the last inspected file (`apps/web/src/workers/gcode.worker.ts:13,21`), so every later `process` request transforms whichever file was inspected last, not the one the user chose last.

## Reproduction (code trace; needs a browser to observe)

1. Drop a large G-code file A (tens of MB) on the dropzone.
2. Before A's `file.arrayBuffer()` resolves (`main.ts:226`), drop a small file B. The file chip now reads B (`main.ts:223`).
3. B's bytes resolve first, so `inspect B` reaches the worker first; B is inspected, processed and rendered.
4. A's bytes resolve; `inspect A` replaces the worker's `loaded` file with A. A's `loadFile` resumes, may overwrite the step 1 config with A's recovered config, and runs the transform.
5. Final state: the chip says B, but the report, the download button and `A_temptower.gcode` belong to A.

Second symptom: when both inspects are in flight, B's `previous` config (`main.ts:227`) can be A's recovered config, so "Keep my previous values" restores values the user never set.

## Expected

Only the most recently selected file is inspected, configured and transformed; a superseded `loadFile` stops after each await (for example with a load generation counter checked like `runId`).

## Coverage

No existing task, report or learning in this backlog covers upload ordering.
