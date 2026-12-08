# 0016. Target PrusaSlicer 2.x users, since PrusaSlicer 3.0 has a built-in tower

**Status:** accepted; replaces the Phase 1 premise "PrusaSlicer has no built-in tower" in AGENTS.md, `docs/evaluation.md`, `docs/overview.md` and the README

## Context
The project assumed PrusaSlicer has no built-in temperature tower. Feedback from a 3D printing course instructor (2026-11-16) said that PrusaSlicer 3.0 ships one, and that every Orca-based slicer (OrcaSlicer, Bambu Studio, Elegoo Slicer, SnapOrca) already has one under Calibration.

Checked on 2026-12-08 in PrusaSlicer 3.0.0-alpha12, the build the fixtures are sliced with:

- `Contents/Resources/lua/com.prusa3d.slicer.calibration/manifest.json` declares the "Calibration patterns" plugin with `"min_slicer_version": "3.0.0"`.
- `temp_tower.lua` in that folder adds the menu entry `Calibration/Temperature Tower`. It takes min temperature, max temperature and number of steps, builds the tower from bundled STL parts, and adds a layer custom step per tier that writes `M104 S<temp>`.

3.0 is still in alpha. PrusaSlicer 2.x is the stable release, and users who stay on it have no built-in tower.

## Decision
- The target user is a PrusaSlicer 2.x user. Users on PrusaSlicer 3.0 or an Orca-based slicer are pointed to their slicer's built-in tower.
- Phase 1 still supports PrusaSlicer only. ADR-0003 (slicer-agnostic core, Phase 2 gate) is unchanged.
- PrusaSlicer 2.x output is a supported input: the fixture set gains variants sliced with the current 2.x stable release, text and `.bgcode`, next to the 3.0 ones.
- The UI and README say the tool is for PrusaSlicer 2.x and name the 3.0 built-in tower.
- Outreach goes to the places PrusaSlicer 2.x users ask about temperature towers (Prusa forum, r/prusa3d, Spanish-language 3D printing communities).

## Consequences
- The audience shrinks as users move to 3.0 stable. The adoption goal (100 G-code processing events or 50 GitHub stars by 2027-04-15) stays, but it is at higher risk; revisit it after launch.
- What still sets the tool apart from the 3.0 tower: each tier waits for its temperature with `M109 R` or `M109 S` (ADR-0010, ADR-0012) where the 3.0 tower uses `M104`; every change is shown before download (ADR-0004); and the tower config is adjustable (ADR-0005).
- Until the 2.x fixtures exist, most fixtures come from 3.0.0-alpha12 output, so 2.x compatibility is unverified.
- Ruled out: dropping the project, and moving to another slicer before the ADR-0003 Phase 2 gate. Revisit if 2.x usage stays near zero after launch.
