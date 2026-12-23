---
id: LRN-014
title: Web tests load fixtures with ?raw because node:fs fails typecheck
status: active
tags: [web, vitest, typecheck]
task: TSK-024
created: 2026-12-23
---

Tests in `apps/web/src` run in Node under vitest, but `apps/web/tsconfig.json` sets `types: ["vite/client"]` and includes the test files. A test that imports `node:fs` passes `pnpm test` and then fails `pnpm typecheck` with TS2591.

To read a fixture in a web test, import it through Vite: `import text from "../../../fixtures/prusaslicer/arc-moves.gcode?raw"`. Vitest resolves it and `vite/client` types it, with no change to the tsconfig.
