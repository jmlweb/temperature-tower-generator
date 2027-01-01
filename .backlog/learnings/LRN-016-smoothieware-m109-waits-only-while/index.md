---
id: LRN-016
title: Smoothieware M109 waits only while heating, Repetier waits both ways
status: active
tags: [firmware, smoothie, repetier, temperature]
task: TSK-028
created: 2027-01-01
---

Both firmwares ignore `M109 R<t>` and need `M109 S<t>`, but they wait differently:

- Smoothieware (`TemperatureControl.cpp`, branch `edge`) loops while `get_temperature() < target_temperature`, so a cooling tier starts at once.
- Repetier-Firmware (`Extruder::setTemperatureForExtruder` in `Extruder.cpp`, branch `master`) picks a direction (`dirRising`) and waits while heating and while cooling.

Read from the sources on 2027-01-01, not run on a printer. See ADR-0020.
