---
id: TSK-030
title: Fix: A worker script that fails to load leaves the page busy forever
status: pending
priority: P4
tags: []
created: 2027-01-01
source: report/RPT-023
depends-on: []
---

# Fix: A worker script that fails to load leaves the page busy forever

## Description

From RPT-023. `createRequestChannel` (`apps/web/src/worker-client.ts:11-32`) rejects only the requests pending when `worker.onerror` fires. Both workers are created at page load, so a failed script load happens with nothing pending, and every later request waits forever on a dead worker.

Let the channel own the creation of its worker, drop the worker when it fails to load, and create a new one on the next request.

The G-code worker keeps the uploaded file in memory (`loaded` in `apps/web/src/workers/gcode.worker.ts`), so a replaced worker has no file until the next upload. A `process` request then fails with "No G-code loaded", which is an error the user sees, not a hang.

Related but separate: TSK-027 covers a failed `.wasm` download inside a worker that runs.

## Acceptance Criteria

- [ ] After a worker script fails to load with no request pending, the next request starts a new worker or rejects with an error; it never stays pending
- [ ] Once the network is back, uploading a G-code file or generating the STL works without a page reload
- [ ] When the worker still cannot load, the status shows an error and the STL and EasyPrint buttons are enabled again
- [ ] Requests pending when a worker fails are still rejected
- [ ] A test with a fake Worker covers an error before the first request, for the shared request channel

## Notes

## Learnings

## Progress Log

- [2027-01-01] Created