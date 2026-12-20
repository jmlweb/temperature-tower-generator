---
id: LRN-013
title: Check upload staleness before posting inspect to the FIFO G-code worker
status: active
tags: [web, bug, worker]
task: TSK-023
created: 2026-12-20
---

The G-code worker handles requests in FIFO order and keeps the last inspected file as its loaded file. A staleness guard checked only after the inspect reply is not enough: an older upload whose bytes resolve late would post its inspect after the newer one and become the file the worker transforms. Check the load generation after file.arrayBuffer() too, before posting inspect.
