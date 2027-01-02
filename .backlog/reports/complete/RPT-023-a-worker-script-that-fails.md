---
id: RPT-023
title: A worker script that fails to load leaves the page busy forever
type: bug
severity: low
status: triaged
created: 2027-01-01
triaged: 2027-01-01
task-id: TSK-030
---

## Observed

Both workers are created once, at page load (`apps/web/src/main.ts:15-16`, `apps/web/src/worker-client.ts:47` and `:68`). `worker.onerror` rejects only the requests pending at that moment (`apps/web/src/worker-client.ts:21-24`). If a worker script fails to load before the user does anything, nothing is pending, so the error is lost. Every later request is posted to a dead worker and its promise never settles.

RPT-020 / TSK-027 is a different failure: there the worker runs and the `.wasm` download inside it fails, which does reach the user as an error.

## Reproduction

Serve the production build (`pnpm build`, `vite preview`) and drive it in Chrome 156 with Playwright. Abort requests for one worker script, load the page, wait 1 s, stop aborting, then use the page and wait 20 s. Observed:

```
== first load of gcode.worker fails, then network recovers   (upload klipper-labels.gcode)
worker requests 1 after 20 s: ["Reading klipper-labels.gcode…"] generate disabled: false
== first load of tower.worker fails, then network recovers   (click "Generate tower STL")
worker requests 1 after 20 s: ["Building the tower in a worker (loads the CSG engine on first use)…"] generate disabled: true
```

Expected: the action loads the worker again, or shows an error.
Actual: the busy status stays, no new request is sent although the network is back, and "Generate tower STL" stays disabled.

## Impact

One dropped request at page load disables step 1 or step 2 with no error message. Only a page reload recovers, and the page does not say so.
