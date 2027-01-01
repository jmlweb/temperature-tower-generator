# Slicer-Agnostic Temperature Tower Generator - Learnings Index

> Consult a learning's full document before starting related work.

| ID | Title | Tags | Status | Date |
|----|-------|------|--------|------|
| LRN-003 | Smart Compact tower dimensions, license, and why the CSG union needs vertex welding | geometry, tower, manifold, stl, licensing | active | 2026-10-18 |
| LRN-004 | Klipper fixtures and Klipper M109 semantics | fixtures, prusaslicer, klipper, tooling | active | 2026-11-13 |
| LRN-005 | gh pr checks --watch returns before CI registers | ci, github, tooling | active | 2026-11-13 |
| LRN-006 | STL name number precision limits for tower heights | filename-codec, validation, floating-point | active | 2026-11-20 |
| LRN-007 | Multi-tool warning text is snapshotted in the fixture report, not the golden | validation, fixtures, testing | active | 2026-11-23 |
| LRN-008 | Tier features scale with block height but the bar does not, so the label space closes near 23 mm | geometry, tower | active | 2026-12-02 |
| LRN-009 | n / 1000 for large integers is not an exact 3-decimal double | testing, property, filename-codec | active | 2026-12-02 |
| LRN-010 | Below 2^53, thousandths fail the 3-decimal round only between 2^42 and 2^43 | filename-codec, floating-point, property-testing | active | 2026-12-08 |
| LRN-011 | Start G-code purge Z is literal, so the purge can be its own motion layer | validation, gcode, fixtures, prusaslicer | active | 2026-12-05 |
| LRN-012 | G28 axis letters must be read from the raw command, the parser drops valueless words | gcode, motion, parser | active | 2026-12-11 |
| LRN-013 | Check upload staleness before posting inspect to the FIFO G-code worker | web, bug, worker | active | 2026-12-20 |
| LRN-014 | Web tests load fixtures with ?raw because node:fs fails typecheck | web, vitest, typecheck | active | 2026-12-23 |
| LRN-015 | PrusaSlicer z_offset shifts object layers and markers but not the start G-code purge | gcode, prusaslicer, validation, fixtures | active | 2026-12-29 |
| LRN-016 | Smoothieware M109 waits only while heating, Repetier waits both ways | firmware, smoothie, repetier, temperature | active | 2027-01-01 |
