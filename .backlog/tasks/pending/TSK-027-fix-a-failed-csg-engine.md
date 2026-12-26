---
id: TSK-027
title: Fix: A failed CSG engine download breaks STL generation until the page is reloaded
status: pending
priority: P4
tags: []
created: 2026-12-26
source: report/RPT-020
depends-on: []
---

# Fix: A failed CSG engine download breaks STL generation until the page is reloaded

## Description

From RPT-020. `loadManifold` (`packages/geometry/src/manifold.ts:10-20`) keeps the first load promise even when it rejects, and the tower worker lives as long as the page. One failed `.wasm` download therefore makes every later STL or EasyPrint build fail until a reload.

Clear the cached promise when the load rejects, so the next click tries again.

## Acceptance Criteria

- [ ] After a failed WASM load, the next loadManifold call starts a new load instead of returning the cached rejection
- [ ] A successful load is still shared: later calls return the same module without loading again
- [ ] A test covers a failed load followed by a successful one
- [ ] In a browser, blocking the .wasm request once and then clicking the STL button again downloads the STL without a page reload

## Notes

## Learnings

## Progress Log

- [2026-12-26] Created