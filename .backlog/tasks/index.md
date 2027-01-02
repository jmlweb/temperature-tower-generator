# Slicer-Agnostic Temperature Tower Generator - Task Index

## Stats

| Status | Count |
|--------|-------|
| Pending | 5 |
| Active | 0 |
| Blocked | 2 |
| Complete | 23 |

## Active Tasks

- TSK-001: Validate PrusaSlicer demand with a hand-made demo (P1) [BLOCKED: Needs a human: criteria 1-3 require posting the demo on the Prusa forum and r/prusa3d from a personal account, waiting 14 days and tallying replies; an unattended agent must not publish on public forums, and the 2026-11-15 decision date cannot fit a 14-day window from 2026-11-14. Criterion 4 (prior-tool search) is best done alongside the post.]
- TSK-008: User transforms binary G-code (.bgcode) from Core One and MK4-class printers (P1) [BLOCKED: Criterion 9 is a physical gate: one print on a Prusa Core One from a transformed .bgcode must reach every tier at its temperature. Needs the user and the printer; all software criteria (1-8) are proven.]

## Pending Tasks

| ID | Title | Priority | Tags | Created |
|----|-------|----------|------|---------|
| TSK-007 | Public launch with counter and physical print gate | P3 | release, community | 2026-10-18 |
| TSK-027 | Fix: A failed CSG engine download breaks STL generation until the page is reloaded | P4 |  | 2026-12-26 |
| TSK-028 | Fix: Smoothie and Repetier G-code gets M109 R, which those firmwares ignore | P3 |  | 2026-12-29 |
| TSK-029 | Fix: G-code from an unrecognised slicer skips the flavor checks, so Klipper files get M109 R | P3 |  | 2027-01-01 |
| TSK-030 | Fix: A worker script that fails to load leaves the page busy forever | P4 |  | 2027-01-01 |

## Recently Completed

| ID | Title | Completed |
|----|-------|-----------|
| TSK-026 | Fix: A positive printer z_offset starts every tier one layer early | 2026-12-29 |
| TSK-025 | Fix: RepRapFirmware G-code is accepted silently and keeps the slicer's G10 temperature change | 2026-12-26 |
| TSK-024 | Fix: Re-selecting a re-exported G-code with the same name in Browse files does not reload it | 2026-12-23 |
| TSK-023 | Fix: A superseded G-code upload can overwrite the newer one, so the report and download belong to a file other than the one shown | 2026-12-20 |
| TSK-022 | Fix: G28 with axis words resets Z in motion analysis | 2026-12-11 |
| TSK-021 | Fix: Filename codec round-trip property test fails intermittently on thousandths heights validation rejects | 2026-12-08 |
| TSK-020 | Fix: First layer taller than the start G-code purge Z is rejected as variable layer height | 2026-12-05 |
| TSK-019 | Fix: Tier labels are cut by the keyhole and unreadable at block heights above 12 mm | 2026-12-02 |
| TSK-018 | Fix: Multi-tool output neutralizes the inactive tool's heat command, so it prints cold while the warning says only the active tool changes | 2026-11-23 |
| TSK-017 | Fix: Tower config accepts heights the STL name cannot encode, breaking the lossless round trip | 2026-11-20 |
