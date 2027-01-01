import { encodeTowerConfigName } from './filename-codec.ts'
import type { GcodeLine } from './gcode-lines.ts'
import type { Layer, MotionAnalysis } from './motion.ts'
import { tierCount, tierStartZ, tierTemperature, Z_EPSILON, type TowerConfig } from './tower-config.ts'
import { MARKER, TOOL_NAME, TOOL_VERSION } from './version.ts'

export interface TierPlacement {
  readonly tier: number
  readonly temperature: number
  /** Z from which the tier's temperature applies: 0 for tier 0 (ADR-0009). */
  readonly startZ: number
  readonly layerIndex: number | null
  /** The layer's Z as written in the file, printer Z offset included (ADR-0019). */
  readonly layerZ: number | null
  /** Input line the tier command is inserted before, or null when no layer reaches the tier start. */
  readonly lineIndex: number | null
}

export type Change =
  | { readonly kind: 'header'; readonly text: string }
  | { readonly kind: 'insert'; readonly lineIndex: number; readonly tier: number; readonly text: string }
  | { readonly kind: 'neutralize'; readonly lineIndex: number; readonly original: string; readonly text: string }

export interface TransformResult {
  readonly text: string
  readonly changes: readonly Change[]
  readonly tiers: readonly TierPlacement[]
}

/**
 * Maps each tier to the first layer that prints above its start. A layer's Z is
 * its top, so a layer topped exactly at the start still belongs to the tier below
 * (ADR-0010). Tier 0 starts at Z 0, so it lands on layer 0, whose first extruding
 * move is the start G-code's purge line in PrusaSlicer's stock profiles (ADR-0009).
 * Shared formula from tower-config (ADR-0005). `zOffset` is the printer's Z offset,
 * which the slicer added to every object layer; the tier starts are model Z (ADR-0019).
 */
export const planTiers = (config: TowerConfig, layers: readonly Layer[], zOffset = 0): readonly TierPlacement[] => {
  const placements: TierPlacement[] = []
  let searchFrom = 0
  for (let tier = 0; tier < tierCount(config); tier += 1) {
    const startZ = tierStartZ(config, tier)
    // The start G-code purge has a literal Z without the offset, so tier 0 takes a layer above Z 0 either way (ADR-0019).
    const reachedZ = (layer: Layer): number => (tier === 0 ? Math.max(layer.z, layer.z - zOffset) : layer.z - zOffset)
    let found: Layer | null = null
    for (let i = searchFrom; i < layers.length; i += 1) {
      const layer = layers[i]!
      if (reachedZ(layer) > startZ + Z_EPSILON) {
        found = layer
        searchFrom = i + 1
        break
      }
    }
    placements.push({
      tier,
      temperature: tierTemperature(config, tier),
      startZ,
      layerIndex: found?.index ?? null,
      layerZ: found?.z ?? null,
      lineIndex: found?.firstLineIndex ?? null,
    })
  }
  return placements
}

/**
 * Where the tier marker goes: `inline` as a trailing comment (plain G-code), or
 * `line` as its own comment line before a bare command, because MeatPack drops
 * inline comments from binary G-code (ADR-0007).
 */
export type MarkerStyle = 'inline' | 'line'

export const tierMarkerLine = (tier: number): string => `${MARKER} tier ${tier}`

/**
 * How the firmware reads `M109`: Marlin and Prusa need `R` to wait while cooling
 * (ADR-0010). Some firmware reads only `S`: with `R` alone, Klipper sets the target
 * to 0 (ADR-0012), and Smoothieware and Repetier skip the command (ADR-0020).
 */
export const TemperatureDialect = { MARLIN: 'marlin', S_ONLY: 's-only' } as const
export type TemperatureDialect = (typeof TemperatureDialect)[keyof typeof TemperatureDialect]

const S_ONLY_GCODE_FLAVORS: readonly string[] = ['klipper', 'smoothie', 'repetier']

/** PrusaSlicer's `gcode_flavor`; any flavor not listed above keeps the Marlin form (ADR-0012, ADR-0020). Validation refuses unsupported flavors first (ADR-0018). */
export const temperatureDialect = (gcodeFlavor: string | undefined): TemperatureDialect =>
  S_ONLY_GCODE_FLAVORS.includes(gcodeFlavor?.trim().toLowerCase() ?? '') ? TemperatureDialect.S_ONLY : TemperatureDialect.MARLIN

/** Tier 0 always waits, or layer 0 would print while the nozzle heats from the profile's temperature (ADR-0009). */
const isWaitingTier = (config: TowerConfig, tier: number): boolean => tier === 0 || config.waitForTemperature

export const tierCommand = (
  config: TowerConfig,
  tier: number,
  markerStyle: MarkerStyle = 'inline',
  dialect: TemperatureDialect = TemperatureDialect.MARLIN,
): string => {
  const temperature = tierTemperature(config, tier)
  // Marlin: R waits for cooling as well as heating, S returns at once when hotter (ADR-0010).
  const waitLetter = dialect === TemperatureDialect.S_ONLY ? 'S' : 'R'
  const command = isWaitingTier(config, tier) ? `M109 ${waitLetter}${temperature}` : `M104 S${temperature}`
  return markerStyle === 'inline' ? `${command} ${tierMarkerLine(tier)}` : command
}

/** Placed tiers, one command each; binary output adds a marker line per tier, so insert changes are not a count (ADR-0007). */
export const countTierCommands = (tiers: readonly TierPlacement[]): number => tiers.filter((tier) => tier.lineIndex !== null).length

export const NEUTRALIZED_PREFIX = `${MARKER} neutralized: `

const buildHeader = (config: TowerConfig, insertedCount: number, neutralizedCount: number): readonly string[] => {
  const n = tierCount(config)
  const first = tierTemperature(config, 0)
  const last = tierTemperature(config, n - 1)
  return [
    `${MARKER} ${TOOL_NAME} v${TOOL_VERSION}`,
    `${MARKER} config: ${encodeTowerConfigName(config)}`,
    `${MARKER} tiers: ${n} x ${config.blockHeight} mm on a ${config.baseHeight} mm base (${first} to ${last} C, step ${config.step}, tier 0 M109 wait, tiers 1+ ${config.waitForTemperature ? 'M109 wait' : 'M104 no wait'})`,
    `${MARKER} changes: ${insertedCount} tier commands inserted, ${neutralizedCount} temperature commands neutralized, start G-code kept`,
  ]
}

export interface TransformInput {
  readonly lines: readonly GcodeLine[]
  readonly motion: MotionAnalysis
  readonly config: TowerConfig
  /** Printer Z offset included in the file's layer Z (ADR-0019). */
  readonly zOffset?: number
  readonly markerStyle?: MarkerStyle
  readonly dialect?: TemperatureDialect
}

/**
 * Pure line-preserving transform (ADR-0002): every output line is an input line
 * byte-for-byte, an inserted tier command, a header line, or a neutralized line.
 */
export const transformGcode = ({ lines, motion, config, zOffset = 0, markerStyle = 'inline', dialect = TemperatureDialect.MARLIN }: TransformInput): TransformResult => {
  const tiers = planTiers(config, motion.layers, zOffset)
  const insertBefore = new Map<number, TierPlacement[]>()
  for (const placement of tiers) {
    if (placement.lineIndex === null) continue
    const list = insertBefore.get(placement.lineIndex) ?? []
    list.push(placement)
    insertBefore.set(placement.lineIndex, list)
  }

  // Everything after the tier 0 command is the tower's; the start G-code before it is kept (ADR-0009).
  const tierZeroLine = tiers[0]?.lineIndex ?? null
  const neutralize = new Set<number>()
  for (const temperatureLine of motion.temperatureLines) {
    const isTurnOff = temperatureLine.target !== null && temperatureLine.target <= 0
    if (!isTurnOff && tierZeroLine !== null && temperatureLine.lineIndex > tierZeroLine) neutralize.add(temperatureLine.lineIndex)
  }

  const ending = lines.find((line) => line.ending !== '')?.ending ?? '\n'
  const changes: Change[] = []
  const output: string[] = []

  for (const headerLine of buildHeader(config, countTierCommands(tiers), neutralize.size)) {
    changes.push({ kind: 'header', text: headerLine })
    output.push(headerLine, ending)
  }

  for (const line of lines) {
    const inserts = insertBefore.get(line.index)
    if (inserts) {
      for (const placement of inserts) {
        const command = tierCommand(config, placement.tier, markerStyle, dialect)
        const inserted = markerStyle === 'inline' ? [command] : [tierMarkerLine(placement.tier), command]
        for (const text of inserted) {
          changes.push({ kind: 'insert', lineIndex: line.index, tier: placement.tier, text })
          output.push(text, ending)
        }
      }
    }
    if (neutralize.has(line.index)) {
      const text = `${NEUTRALIZED_PREFIX}${line.raw}`
      changes.push({ kind: 'neutralize', lineIndex: line.index, original: line.raw, text })
      output.push(text, line.ending)
      continue
    }
    output.push(line.raw, line.ending)
  }

  return { text: output.join(''), changes, tiers }
}
