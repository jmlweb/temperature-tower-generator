/**
 * Regenerates the PrusaSlicer fixtures under `fixtures/prusaslicer/`.
 *
 * Real fixtures: builds the tower STL with `@temptower/geometry`, slices it with
 * the PrusaSlicer CLI (`PRUSA_SLICER` env var or the default app path) for each
 * profile variant, and writes `<variant>.gcode` plus `<variant>.config.json`.
 * Synthetic fixtures: small hand-shaped files for checks a plain slice cannot
 * trigger (no extrusion, variable layer height, unreadable binary, multi-tool,
 * marker mismatch, unsupported G-code flavor, Smoothie and Repetier flavors, printer Z offset). The Core One variant is sliced as text with the stock
 * binary-G-code profile and converted to `.bgcode` by `bgcode-from-text.ts`,
 * because the 3.0 CLI cannot export binary (LRN-002). Golden outputs and
 * report snapshots come from `pnpm fixture`.
 *
 * Usage: `pnpm slice-fixtures` (needs PrusaSlicer installed; see AGENTS.md).
 * `--only <name>` re-slices one variant; `--synthetic-only` skips the slicer.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Material, decodeBgcode, encodeTowerConfigName, type TowerConfig } from '../packages/core/src/index.ts'
import { buildTower, loadManifold, writeBinaryStl } from '../packages/geometry/src/index.ts'
import { bgcodeFromText, solidQoiThumbnail } from './bgcode-from-text.ts'

const SLICER = process.env.PRUSA_SLICER ?? '/Applications/PrusaSlicer-3.0.0-alpha12.app/Contents/MacOS/PrusaSlicer'

/** Profile names as the 3.0 CLI resolves them; `--query-print-tool-filament-profiles` lists them per printer. */
interface Profiles {
  readonly printer: string
  readonly filament: string
  readonly print: Readonly<Record<string, string>>
}
const MK3S: Profiles = {
  printer: 'Prusa MK3S 0.4',
  filament: 'Generic PLA@MK2.5_MK3 0.4',
  print: { '0.20': '0.20mm QUALITY @MK3 0.4', '0.15': '0.15mm QUALITY @MK3 0.4' },
}
const CORE_ONE: Profiles = {
  printer: 'Prusa CORE One 0.4 HF',
  filament: 'Generic PLA@COREONE HF0.4@COREONE 0.4',
  print: { '0.20': '0.20mm SPEED @COREONE 0.4HF' },
}

const OUT_DIR = join(import.meta.dirname, '..', 'fixtures', 'prusaslicer')
const WORK_DIR = join(tmpdir(), 'temptower-fixtures')

/** Small tower so fixtures stay around 1 MB: 3 tiers of 6 mm on a 1 mm base = 19 mm. */
const FIXTURE_CONFIG: TowerConfig = {
  material: Material.PLA,
  startTemperature: 230,
  endTemperature: 220,
  step: 5,
  blockHeight: 6,
  baseHeight: 1,
  waitForTemperature: false,
}

interface Variant {
  readonly name: string
  readonly profiles?: Profiles
  readonly layer: '0.20' | '0.15'
  readonly zhop?: number
  readonly relativeE: boolean
  readonly arcs?: boolean
  readonly duplicate?: number
  readonly completeObjects?: boolean
  /** Filament `temperature` (other layers) when it should differ from `first_layer_temperature`. */
  readonly temperature?: number
  /** `gcode_flavor`, e.g. `klipper`; the printer profile's flavor when unset. */
  readonly flavor?: string
  /** `gcode_label_objects`: `firmware` (M486, or EXCLUDE_OBJECT_DEFINE under Klipper) or `octoprint` comments. */
  readonly labels?: 'firmware' | 'octoprint'
  /** Keep this thumbnail spec (e.g. `16x16/QOI`) and convert the slice to `.bgcode`. */
  readonly binary?: string
  readonly expect?: { errors?: string[]; warnings?: string[] }
  readonly notes?: string
}

const variants: readonly Variant[] = [
  ...(['0.20', '0.15'] as const).flatMap((layer) =>
    [true, false].flatMap((zhop) =>
      [true, false].map(
        (relativeE): Variant => ({
          name: `zhop-${zhop ? 'on' : 'off'}_${relativeE ? 'rel' : 'abs'}-e_${layer}`,
          layer,
          zhop: zhop ? 0.4 : 0,
          relativeE,
          // 19 mm is not on the 0.15 grid after a 0.2 first layer, so the top lands within one layer.
          ...(layer === '0.15'
            ? {
                expect: { warnings: ['height-off-by-one-layer'] },
                notes: '19 mm is not a multiple of 0.15 mm after the 0.2 mm first layer, so the top layer lands within one layer of the expected height.',
              }
            : {}),
        }),
      ),
    ),
  ),
  { name: 'arc-moves', layer: '0.20', zhop: 0.4, relativeE: true, arcs: true, notes: 'Arc fitting on, as PrusaSlicer 2.9.6 Core One and all 3.0 stock profiles have it; arcs are ordinary moves since ADR-0008.' },
  {
    name: 'other-layers-temperature',
    layer: '0.20',
    zhop: 0.4,
    relativeE: true,
    temperature: 205,
    notes: 'Filament temperature 205 °C for other layers and 215 °C for the first, so PrusaSlicer emits an M104 at layer 2; it comes after the tier 0 command and is neutralized (ADR-0009).',
  },
  {
    name: 'klipper-labels',
    layer: '0.20',
    zhop: 0.4,
    relativeE: true,
    flavor: 'klipper',
    labels: 'firmware',
    notes: 'Klipper flavor with firmware labels: PrusaSlicer writes EXCLUDE_OBJECT_DEFINE NAME=\'<sanitized name>\' plus objects_info, which must count as one object (RPT-008).',
  },
  {
    name: 'octoprint-labels',
    layer: '0.20',
    zhop: 0.4,
    relativeE: true,
    labels: 'octoprint',
    notes: 'OctoPrint-style labels: `; printing object <name> id:0 copy 0` comments plus objects_info with the suffix kept, which must count as one object (RPT-008).',
  },
  {
    name: 'klipper-multiple-objects',
    layer: '0.20',
    zhop: 0.4,
    relativeE: true,
    flavor: 'klipper',
    labels: 'firmware',
    duplicate: 2,
    expect: { errors: ['multiple-objects'] },
    notes: 'Two real instances with Klipper labels still raise multiple-objects after name normalization (RPT-008).',
  },
  { name: 'multiple-objects', layer: '0.20', zhop: 0.4, relativeE: true, duplicate: 2, expect: { errors: ['multiple-objects'] } },
  { name: 'sequential-printing', layer: '0.20', zhop: 0.4, relativeE: true, duplicate: 2, completeObjects: true, expect: { errors: ['multiple-objects'] } },
  {
    name: 'coreone-binary',
    profiles: CORE_ONE,
    layer: '0.20',
    relativeE: true,
    binary: '16x16/QOI',
    notes: 'Stock Core One profile (binary G-code on, ramping lift), arc fitting off, converted to .bgcode by scripts/bgcode-from-text.ts with a stand-in 16x16 QOI thumbnail, because the headless CLI renders none (ADR-0007, LRN-002).',
  },
]

type Json = Record<string, unknown>

const run = (args: readonly string[]): void => {
  const result = spawnSync(SLICER, args, { encoding: 'utf8' })
  const noise = (line: string) => line.length === 0 || line.includes('[info]') || line.includes('BedGeometry') || line.includes('stlinit') || line.includes('PhysicalPrinterStorage')
  const failure = `${result.stdout}\n${result.stderr}`.split('\n').find((line) => !noise(line) && !line.startsWith('Slicing result exported'))
  if (result.status !== 0 || failure) throw new Error(`PrusaSlicer refused ${args.join(' ')}: ${failure ?? `exit ${result.status}`}`)
}

const saveBaseConfig = (profiles: Profiles, layer: Variant['layer']): Json => {
  const printProfile = profiles.print[layer]
  if (printProfile === undefined) throw new Error(`No ${layer} print profile for ${profiles.printer}`)
  const path = join(WORK_DIR, `base-${profiles.printer.replaceAll(/[^a-z0-9]+/gi, '_')}-${layer}.json`)
  if (!existsSync(path)) {
    run(['--printer-profile', profiles.printer, '--print-profile', printProfile, '--material-profile', profiles.filament, '--save', path])
  }
  return JSON.parse(readFileSync(path, 'utf8')) as Json
}

/** Sets `key` in whichever configuration section already holds it (sections moved between 2.x and 3.0). */
const patch = (config: Json, key: string, value: unknown): void => {
  const sections = config.configuration as Record<string, Json>
  const section = Object.values(sections).find((candidate) => key in candidate)
  if (!section) throw new Error(`Config key not found in any section: ${key}`)
  section[key] = value
}

const sliceVariant = (variant: Variant, stlPath: string): void => {
  const config = saveBaseConfig(variant.profiles ?? MK3S, variant.layer)
  patch(config, 'arc_fitting', variant.arcs ? 'emit_center' : 'disabled')
  if (variant.zhop !== undefined) patch(config, 'retract_lift', variant.zhop)
  patch(config, 'use_relative_e_distances', variant.relativeE)
  if (!variant.relativeE) {
    // PrusaSlicer refuses `G92 E0` in custom G-code under absolute E, and the
    // Prusa start G-code switches to M83; mirror what a user with absolute E has.
    const sections = config.configuration as Record<string, Record<string, string>>
    const printer = sections.printer_settings!
    printer.before_layer_gcode = printer.before_layer_gcode!.replace(/G92 E0(\.0)?\n/g, '')
    printer.start_gcode = printer.start_gcode!.replace('M83 ; extruder relative mode', 'M82 ; extruder absolute mode')
  }
  patch(config, 'complete_objects', variant.completeObjects ?? false)
  if (variant.temperature !== undefined) patch(config, 'temperature', [variant.temperature])
  if (variant.flavor !== undefined) patch(config, 'gcode_flavor', variant.flavor)
  // PrusaSlicer refuses to emit machine limits to G-code for Klipper.
  if (variant.flavor === 'klipper') patch(config, 'machine_limits_usage', 'time_estimate_only')
  if (variant.labels !== undefined) patch(config, 'gcode_label_objects', variant.labels)
  patch(config, 'thumbnails', variant.binary ?? '')
  const configPath = join(WORK_DIR, `${variant.name}.json`)
  writeFileSync(configPath, JSON.stringify(config))

  const textPath = variant.binary ? join(WORK_DIR, `${variant.name}.gcode`) : join(OUT_DIR, `${variant.name}.gcode`)
  rmSync(textPath, { force: true })
  run(['--load', configPath, '--export-gcode', stlPath, '--output', textPath, ...(variant.duplicate ? ['--duplicate', String(variant.duplicate)] : [])])
  const text = readFileSync(textPath, 'utf8')
  if (text.includes(process.env.HOME ?? '/nonexistent')) throw new Error(`${variant.name}: output embeds a home path`)

  let inputName = `${variant.name}.gcode`
  let size = text.length
  if (variant.binary) {
    // The CLI writes text even with binary_gcode on, and renders no thumbnail (LRN-002); binarize it
    // the way the GUI export would, with a stand-in thumbnail so the byte-for-byte copy is exercised.
    const bytes = bgcodeFromText(text, { fallbackThumbnails: [solidQoiThumbnail(16, 16, [0xff, 0x80, 0x00])] })
    const decoded = decodeBgcode(bytes)
    if (decoded.summary.thumbnails === 0) throw new Error(`${variant.name}: no thumbnail in the converted file`)
    inputName = `${variant.name}.bgcode`
    writeFileSync(join(OUT_DIR, inputName), bytes)
    size = bytes.length
  }

  writeFileSync(
    join(OUT_DIR, `${variant.name}.config.json`),
    `${JSON.stringify({ ...(variant.binary ? { gcode: inputName } : {}), config: FIXTURE_CONFIG, ...(variant.expect ? { expect: variant.expect } : {}), ...(variant.notes ? { notes: variant.notes } : {}) }, null, 2)}\n`,
  )
  console.log(`sliced ${variant.name} (${Math.round(size / 1024)} KB)`)
}

/** The stock MK3S start G-code intro line: it purges at a literal Z 0.2, whatever the first layer height (RPT-013). */
const MK3S_PURGE = ['G1 Z0.2 F720', 'G1 Y-3 F1000 ; go outside print area', 'G92 E0', 'G1 X60 E9 F1000 ; intro line', 'G1 X100 E12.5 F1000 ; intro line', 'G92 E0']

/** A minimal tower-shaped file: start G-code, one square per layer, end G-code. `zOffset` shifts the layers, not the purge, as PrusaSlicer does. */
const syntheticTower = (options: { top?: number; layerHeight?: number; heights?: number[]; extra?: (z: number) => string[]; purge?: boolean; firstLayerHeight?: number; flavor?: string; zOffset?: number }): string => {
  const lines = ['; generated by PrusaSlicer 2.8.1 on 2026-01-01 at 00:00:00 UTC', '; synthetic fixture, see scripts/slice-fixtures.ts', 'M104 S215 ; set extruder temp', 'M109 S215 ; wait for extruder temp', 'G28 W', 'G90', 'M83', 'G92 E0', ...(options.purge ? MK3S_PURGE : [])]
  const zs: number[] = []
  if (options.heights) {
    let z = 0
    for (const height of options.heights) {
      z = Math.round((z + height) * 1000) / 1000
      zs.push(z)
    }
  } else {
    const h = options.layerHeight ?? 0.2
    for (let z = h; z <= (options.top ?? 0) + 0.0001; z = Math.round((z + h) * 1000) / 1000) zs.push(z)
  }
  for (const modelZ of zs) {
    const z = Math.round((modelZ + (options.zOffset ?? 0)) * 1000) / 1000
    lines.push(';LAYER_CHANGE', `;Z:${z}`, `G1 Z${z} F720`, ...(options.extra?.(modelZ) ?? []), 'G1 X100 Y100 F9000', 'G1 X120 Y100 E1 F1200', 'G1 X120 Y120 E1', 'G1 X100 Y120 E1', 'G1 X100 Y100 E1')
  }
  lines.push('M104 S0 ; turn off temperature', 'M140 S0', 'M84', '; temperature = 215', '; first_layer_temperature = 215', '; filament_type = PLA', '; layer_height = 0.2', ...(options.firstLayerHeight === undefined ? [] : [`; first_layer_height = ${options.firstLayerHeight}`]), ...(options.flavor === undefined ? [] : [`; gcode_flavor = ${options.flavor}`]), ...(options.zOffset === undefined ? [] : [`; z_offset = ${options.zOffset}`]), '; printer_model = MK3S', '')
  return lines.join('\n')
}

const writeSynthetic = (name: string, content: string | Uint8Array, expect: { errors?: string[]; warnings?: string[] }, gcodeName = `${name}.gcode`, notes?: string, config: TowerConfig = FIXTURE_CONFIG): void => {
  writeFileSync(join(OUT_DIR, gcodeName), content)
  writeFileSync(
    join(OUT_DIR, `${name}.config.json`),
    `${JSON.stringify({ ...(gcodeName !== `${name}.gcode` ? { gcode: gcodeName } : {}), config, expect, notes: notes ?? 'Synthetic fixture written by scripts/slice-fixtures.ts.' }, null, 2)}\n`,
  )
  console.log(`wrote ${name}`)
}

const writeDerived = (name: string, gcode: string, config: TowerConfig, expect: { errors?: string[]; warnings?: string[] }, notes: string): void => {
  writeFileSync(join(OUT_DIR, `${name}.config.json`), `${JSON.stringify({ gcode, config, expect, notes }, null, 2)}\n`)
  console.log(`wrote ${name}`)
}

const main = async (): Promise<void> => {
  const syntheticOnly = process.argv.includes('--synthetic-only')
  const onlyIndex = process.argv.indexOf('--only')
  const only = onlyIndex === -1 ? null : process.argv[onlyIndex + 1]
  if (only !== null && !variants.some((variant) => variant.name === only)) throw new Error(`Unknown variant ${only}; known: ${variants.map((v) => v.name).join(', ')}`)
  mkdirSync(OUT_DIR, { recursive: true })
  mkdirSync(WORK_DIR, { recursive: true })

  if (!syntheticOnly) {
    if (!existsSync(SLICER)) throw new Error(`PrusaSlicer not found at ${SLICER}; set PRUSA_SLICER`)
    const wasm = await loadManifold()
    const tower = buildTower(wasm, FIXTURE_CONFIG)
    const stlPath = join(WORK_DIR, `${encodeTowerConfigName(FIXTURE_CONFIG)}.stl`)
    writeFileSync(stlPath, writeBinaryStl(tower.mesh))
    for (const variant of variants) {
      if (only === null || variant.name === only) sliceVariant(variant, stlPath)
    }
  }

  writeSynthetic('no-extrusion', syntheticTower({ top: 0 }), { errors: ['no-extrusion'] })
  // 0.2 + 40 alternating 0.3/0.1 layers + 54 × 0.2 = 19 mm, so only the layer height check fires.
  writeSynthetic('variable-layer-height', syntheticTower({ heights: [0.2, ...Array.from({ length: 40 }, (_, i) => (i % 2 === 0 ? 0.3 : 0.1)), ...Array.from({ length: 54 }, () => 0.2)] }), { errors: ['variable-layer-height'] })
  // A GCDE magic with the header cut off: the decoder must refuse it with a reason (ADR-0007).
  writeSynthetic('binary-gcode-unreadable', new Uint8Array([0x47, 0x43, 0x44, 0x45, 0x01, 0x00, 0x00, 0x00]), { errors: ['binary-gcode-unreadable'] }, 'binary-gcode-unreadable.bgcode')
  writeSynthetic('multi-tool', syntheticTower({ top: 19, extra: (z) => (z === 0.2 ? ['T0'] : z === 7 ? ['T1', 'M104 S230 T1'] : []) }), { warnings: ['multi-tool'] })
  // A 0.3 mm first layer above the stock 0.2 mm purge, then 0.2 mm layers: 0.3 + 96 × 0.2 = 19.5 mm = 1.5 + 3 × 6 (RPT-013, ADR-0015).
  writeSynthetic(
    'first-layer-above-purge',
    syntheticTower({ heights: [0.3, ...Array.from({ length: 96 }, () => 0.2)], purge: true, firstLayerHeight: 0.3 }),
    {},
    undefined,
    'Synthetic fixture written by scripts/slice-fixtures.ts: stock MK3S intro line at Z 0.2, then a 0.3 mm first layer and 0.2 mm layers. The purge is a motion layer of its own below the first object layer; validation exempts it and the first layer from the uniform-height check and compares markers against object layers only (ADR-0015). Tier 0 still goes before the purge (ADR-0009).',
    { ...FIXTURE_CONFIG, baseHeight: 1.5 },
  )
  writeSynthetic(
    'z-offset',
    syntheticTower({ top: 19, purge: true, firstLayerHeight: 0.2, zOffset: 0.05 }),
    {},
    undefined,
    'Synthetic fixture written by scripts/slice-fixtures.ts: printer z_offset = 0.05, so every object layer and marker is 0.05 mm higher while the stock MK3S intro line stays at Z 0.2. Tiers 1 and 2 start on the layers at Z 7.25 and 13.25 (7.2 and 13.2 in the model), not on the ones topped at the boundary, and the 19 mm height raises no warning (RPT-019, ADR-0019).',
  )
  writeSynthetic('marker-mismatch', `${syntheticTower({ top: 19 })};LAYER_CHANGE\n;Z:40\n`, { warnings: ['marker-mismatch'] })

  writeSynthetic(
    'unsupported-gcode-flavor',
    syntheticTower({ top: 19, flavor: 'reprapfirmware', extra: (z) => (z === 0.4 ? ['G10 S205 ; set temperature'] : []) }),
    { errors: ['unsupported-gcode-flavor'] },
    undefined,
    'Synthetic fixture written by scripts/slice-fixtures.ts: gcode_flavor = reprapfirmware with the G10 temperature change PrusaSlicer writes at the second layer for that flavor. The transform reads only M104/M109, so the file is refused (RPT-018, ADR-0018).',
  )

  for (const flavor of ['smoothie', 'repetier']) {
    writeSynthetic(
      `${flavor}-flavor`,
      syntheticTower({ top: 19, flavor }),
      {},
      undefined,
      `Synthetic fixture written by scripts/slice-fixtures.ts: gcode_flavor = ${flavor} with wait-for-temperature on, so every tier is a waiting M109 S, the only form that firmware reads (RPT-021, ADR-0020).`,
      { ...FIXTURE_CONFIG, waitForTemperature: true },
    )
  }

  writeDerived('height-mismatch', 'zhop-on_rel-e_0.20.gcode', { ...FIXTURE_CONFIG, blockHeight: 10 }, { errors: ['height-mismatch'] }, 'Same sliced file as zhop-on_rel-e_0.20 with a config that expects a 31 mm tower.')
  writeDerived('temperature-above-printer-limit', 'zhop-on_rel-e_0.20.gcode', { ...FIXTURE_CONFIG, material: Material.CUSTOM, startTemperature: 300, endTemperature: 290 }, { warnings: ['temperature-above-printer-limit'] }, 'Same sliced file as zhop-on_rel-e_0.20 with a Custom tower above the 290 °C Prusa nozzle limit (ADR-0011).')
  writeDerived('temperature-below-cold-extrusion-limit', 'zhop-on_rel-e_0.20.gcode', { ...FIXTURE_CONFIG, material: Material.CUSTOM, startTemperature: 180, endTemperature: 170 }, { warnings: ['temperature-below-cold-extrusion-limit'] }, 'Same sliced file as zhop-on_rel-e_0.20 with a Custom tower below the 175 °C cold-extrusion limit (ADR-0014).')
  writeDerived('temperature-outside-preset', 'zhop-on_rel-e_0.20.gcode', { ...FIXTURE_CONFIG, startTemperature: 240, endTemperature: 230 }, { warnings: ['temperature-outside-preset'] }, 'Same sliced file as zhop-on_rel-e_0.20 with tiers above the PLA preset range.')
}

await main()
