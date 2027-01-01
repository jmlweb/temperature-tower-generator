# Slicer-Agnostic Temperature Tower Generator

**[Open the tool](https://jmlweb.github.io/temperature-tower-generator/)** · [Printables Apps listing](https://www.printables.com/app/oZ0mENb-temperature-tower-generator) · free, no install, no account

PrusaSlicer 2.x has no built-in temperature tower. This browser tool generates a labelled tower STL, then rewrites the G-code you sliced with your own profile so each tier prints at its own temperature. It shows every change before you download.

On PrusaSlicer 3.0 or an Orca-based slicer (OrcaSlicer, Bambu Studio)? Your slicer already has a temperature tower in its Calibration menu.

The steps:

1. Pick a material preset and a temperature range; download a labelled tower STL.
2. Slice the STL in PrusaSlicer with your own profile.
3. Upload the G-code, plain `.gcode` or binary `.bgcode` (Core One, MK4S, XL, MINI); the page inserts one temperature command per tier, shows every change (temperature-vs-Z chart, inserted and neutralized lines, warnings) and only then offers the download in the same format.

The report, before the download unlocks:

<img src="docs/images/report.png" alt="Report view: temperature-versus-Z chart, tier table and the inserted commands" width="600">

## Privacy

Your G-code is never uploaded. The tower STL, whose file name holds the tower settings, is uploaded to Printables only when you click "Print with EasyPrint" (`docs/adr/0017-easyprint-export-uploads-the-stl.md`). The only other network request is one anonymous "file processed" count when you click the modified G-code download, in production builds only (`docs/adr/0001-client-side-only-processing.md`).

## Development

```sh
pnpm install
pnpm dev        # Vite dev server
pnpm test       # unit, property, geometry and fixture suites
pnpm typecheck
pnpm build      # static site in apps/web/dist
```

See `AGENTS.md` for the layout, the fixture workflow and the project rules, and `docs/` for the evaluation and the architecture decisions.

## Status

Phase 1 (PrusaSlicer, plain or binary G-code, Marlin/Prusa/Klipper dialect). Klipper output needs the PrusaSlicer printer profile's G-code flavor set to Klipper, because Klipper reads only `S` in `M109` (`docs/adr/0012-klipper-waits-with-m109-s.md`). The Smoothie and Repetier flavors also get `M109 S`; Smoothieware waits only while heating, so a cooler tier can start before the nozzle reaches its temperature (`docs/adr/0020-smoothie-and-repetier-wait-with-m109-s.md`). Files sliced with the RepRapFirmware flavor are refused (`docs/adr/0018-refuse-reprapfirmware-gcode-flavor.md`). Binary G-code is decoded, transformed as text and re-encoded with the metadata and thumbnails copied byte-for-byte (`docs/adr/0007-binary-gcode-decode-transform-reencode.md`). Arc moves (`G2`/`G3`) are ordinary moves (`docs/adr/0008-arc-moves-supported-in-phase-1.md`), so stock Core One and 3.0 profiles work unchanged.

## Problems and feedback

If a G-code file is rejected or tiers land on the wrong layer, [open an issue](https://github.com/jmlweb/temperature-tower-generator/issues/new/choose) and attach the file. Reports like this decide whether other slicers are added.

## License

[MIT](LICENSE)
