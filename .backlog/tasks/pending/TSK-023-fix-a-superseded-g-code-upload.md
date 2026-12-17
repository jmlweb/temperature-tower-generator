---
id: TSK-023
title: Fix: A superseded G-code upload can overwrite the newer one, so the report and download belong to a file other than the one shown
status: pending
priority: P4
tags: [web, bug]
created: 2026-12-17
source: report/RPT-016
depends-on: []
---

# Fix: A superseded G-code upload can overwrite the newer one, so the report and download belong to a file other than the one shown

## Description

From RPT-016. `loadFile` in `apps/web/src/main.ts:217-241` lacks a staleness guard, so an older upload whose bytes resolve later replaces the worker's loaded file and the rendered report while the file chip still names the newer file. Add a load generation token checked after each await, like `runId` for transforms, and make sure the worker ends up holding the latest file.

## Acceptance Criteria

- [ ] A loadFile call superseded by a newer file selection stops after each await and does not change the config, loadedFileName, status or report
- [ ] After dropping a large file then a small one, the worker holds, transforms and offers for download only the last selected file
- [ ] The Keep my previous values button restores the config that was in step 1 before the latest upload
- [ ] A unit test covers the out-of-order resolution of two uploads

## Notes

## Learnings

## Progress Log

- [2026-12-17] Created