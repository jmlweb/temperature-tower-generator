---
id: RPT-020
title: A failed CSG engine download breaks STL generation until the page is reloaded
type: bug
severity: low
status: triaged
created: 2026-12-26
triaged: 2026-12-26
task-id: TSK-027
---

## Observed

`packages/geometry/src/manifold.ts:10-20` caches the promise of the WASM load in `pending` and never clears it when the load fails. The tower worker lives as long as the page (`apps/web/src/worker-client.ts:68`) and calls `loadManifold` for each build (`apps/web/src/workers/tower.worker.ts:19`), so after one failed download every later click gets the same cached rejection. "Print with EasyPrint" uses the same worker.

## Reproduction

Serve the production build (`pnpm build`, `vite preview`) and drive it in Chrome with Playwright. Abort requests for `*.wasm`, click the STL button, stop aborting, click again, then reload the page and click once more. Observed (total `.wasm` requests seen, then the step 1 status):

```
fail phase      3  Could not build the tower: Aborted(NetworkError: ... Failed to load '.../assets/manifold-BjgfFrW-.wasm'.)
after recovery  3  Could not build the tower: Aborted(NetworkError: ... Failed to load '.../assets/manifold-BjgfFrW-.wasm'.)
after reload    4  Downloaded temptower_v1_PLA_230to190_step5_h10_b1.4_m104.stl (8548 triangles).
```

The second click sends no new request although the network is back.

Expected: a later click loads the engine again. Actual: only a page reload recovers.

## Impact

One dropped connection during the first STL build disables step 1. The error text does not say to reload, and a reload loses the config values the user typed.
