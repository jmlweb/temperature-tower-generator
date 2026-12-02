export const Material = {
  PLA: 'PLA',
  PLAPLUS: 'PLAPLUS',
  PLASILK: 'PLASILK',
  PETG: 'PETG',
  ABS: 'ABS',
  ASA: 'ASA',
  TPU: 'TPU',
  HIPS: 'HIPS',
  PA: 'PA',
  PC: 'PC',
  CUSTOM: 'CUSTOM',
} as const
export type Material = (typeof Material)[keyof typeof Material]

/**
 * The single typed tower config shared by geometry and transform (ADR-0005).
 * Tier 0 is the bottom tier and prints at `startTemperature`.
 */
export interface TowerConfig {
  readonly material: Material
  readonly startTemperature: number
  readonly endTemperature: number
  readonly step: number
  readonly blockHeight: number
  readonly baseHeight: number
  readonly waitForTemperature: boolean
}

export interface MaterialPreset {
  readonly material: Material
  readonly label: string
  readonly minTemperature: number
  readonly maxTemperature: number
  readonly config: TowerConfig
}

export const MIN_BLOCK_HEIGHT = 6
/**
 * The tier features scale with the block height while the bar stays 45 mm
 * long, so the overhang and the keyhole close in on the label from both
 * sides. Above 20 mm the label no longer fits between them at the 10 mm
 * label size (TSK-019).
 */
export const MAX_BLOCK_HEIGHT = 20
export const MIN_BASE_HEIGHT = 1
export const MAX_TIERS = 20
export const Z_EPSILON = 0.001

/** The STL base name keeps numbers to 3 decimals (ADR-0005); `String` writes 1e21 and above in exponent form, which it cannot decode. */
export const NAME_DECIMALS = 3
const NAME_DECIMAL_SCALE = 10 ** NAME_DECIMALS
export const LARGEST_NAME_NUMBER_EXCLUDED = 1e21

export const roundToNameDecimals = (n: number): number => Math.round(n * NAME_DECIMAL_SCALE) / NAME_DECIMAL_SCALE

export const MATERIAL_PRESETS: readonly MaterialPreset[] = [
  {
    material: Material.PLA,
    label: 'PLA',
    minTemperature: 180,
    maxTemperature: 235,
    config: {
      material: Material.PLA,
      startTemperature: 230,
      endTemperature: 190,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.PLAPLUS,
    label: 'PLA+',
    minTemperature: 190,
    maxTemperature: 240,
    config: {
      material: Material.PLAPLUS,
      startTemperature: 230,
      endTemperature: 200,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.PLASILK,
    label: 'PLA silk',
    minTemperature: 195,
    maxTemperature: 245,
    config: {
      material: Material.PLASILK,
      startTemperature: 235,
      endTemperature: 205,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.PETG,
    label: 'PETG',
    minTemperature: 220,
    maxTemperature: 260,
    config: {
      material: Material.PETG,
      startTemperature: 255,
      endTemperature: 225,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.ABS,
    label: 'ABS',
    minTemperature: 220,
    maxTemperature: 280,
    config: {
      material: Material.ABS,
      startTemperature: 260,
      endTemperature: 230,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.ASA,
    label: 'ASA',
    minTemperature: 225,
    maxTemperature: 285,
    config: {
      material: Material.ASA,
      startTemperature: 265,
      endTemperature: 235,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.TPU,
    label: 'TPU',
    minTemperature: 200,
    maxTemperature: 250,
    config: {
      material: Material.TPU,
      startTemperature: 245,
      endTemperature: 215,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.HIPS,
    label: 'HIPS',
    minTemperature: 200,
    maxTemperature: 255,
    config: {
      material: Material.HIPS,
      startTemperature: 245,
      endTemperature: 215,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.PA,
    label: 'PA (nylon)',
    minTemperature: 230,
    maxTemperature: 290,
    config: {
      material: Material.PA,
      startTemperature: 275,
      endTemperature: 245,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.PC,
    label: 'PC (blend)',
    minTemperature: 250,
    maxTemperature: 290,
    config: {
      material: Material.PC,
      startTemperature: 290,
      endTemperature: 260,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
  {
    material: Material.CUSTOM,
    label: 'Custom',
    minTemperature: 150,
    maxTemperature: 320,
    config: {
      material: Material.CUSTOM,
      startTemperature: 240,
      endTemperature: 200,
      step: 5,
      blockHeight: 10,
      baseHeight: 1.4,
      waitForTemperature: false,
    },
  },
]

export const findPreset = (material: Material): MaterialPreset => {
  const preset = MATERIAL_PRESETS.find((p) => p.material === material)
  if (!preset) throw new Error(`Unknown material preset: ${material}`)
  return preset
}

export const roundZ = (z: number): number => Math.round(z * 1000) / 1000

export const tierCount = (config: TowerConfig): number =>
  Math.floor(Math.abs(config.endTemperature - config.startTemperature) / config.step + Z_EPSILON) + 1

export const tierTemperature = (config: TowerConfig, tier: number): number => {
  const direction = config.endTemperature >= config.startTemperature ? 1 : -1
  return config.startTemperature + direction * config.step * tier
}

export const tierTemperatures = (config: TowerConfig): readonly number[] =>
  Array.from({ length: tierCount(config) }, (_, i) => tierTemperature(config, i))

/** The only implementation of `b + i·h` (ADR-0005). Tier `i` starts at this Z. */
export const tierBoundaryZ = (config: TowerConfig, tier: number): number =>
  roundZ(config.baseHeight + tier * config.blockHeight)

/**
 * Z from which the transform gives tier `i` its temperature: 0 for tier 0, so
 * the base prints at the tier 0 temperature (ADR-0009), else `tierBoundaryZ`.
 */
export const tierStartZ = (config: TowerConfig, tier: number): number => (tier === 0 ? 0 : tierBoundaryZ(config, tier))

/** `b + n·h`: the top of the tower. */
export const towerHeight = (config: TowerConfig): number => tierBoundaryZ(config, tierCount(config))

/** Tier temperatures outside the material preset's range; Custom has no range to leave. */
export const temperaturesOutsidePreset = (config: TowerConfig): readonly number[] => {
  if (config.material === Material.CUSTOM) return []
  const preset = findPreset(config.material)
  return tierTemperatures(config).filter((t) => t < preset.minTemperature || t > preset.maxTemperature)
}

/** Nozzle limit of the current Prusa printers (MK4S, CORE One); the MINI and older models cap lower (ADR-0011). */
export const PRUSA_MAX_NOZZLE_TEMPERATURE = 290

export const temperaturesAbovePrinterLimit = (config: TowerConfig): readonly number[] =>
  tierTemperatures(config).filter((t) => t > PRUSA_MAX_NOZZLE_TEMPERATURE)

/** Highest stock cold-extrusion guard: Prusa MK3S firmware 175 °C; Klipper, Marlin and MK4 use 170 °C (ADR-0014). */
export const COLD_EXTRUSION_MIN_TEMPERATURE = 175

export const temperaturesBelowColdExtrusionLimit = (config: TowerConfig): readonly number[] =>
  tierTemperatures(config).filter((t) => t < COLD_EXTRUSION_MIN_TEMPERATURE)

/** The end temperature is the top tier, so the step must reach it exactly in at least one step (ADR-0013). */
const stepProblems = (config: TowerConfig): readonly string[] => {
  const range = Math.abs(config.endTemperature - config.startTemperature)
  if (config.step > range) return [`step ${config.step} °C is larger than the ${range} °C range, so the tower would have 1 tier; use at least 2 tiers`]
  if (range % config.step === 0) return []
  const direction = config.endTemperature >= config.startTemperature ? 1 : -1
  const reachable = (tiers: number) => config.startTemperature + direction * config.step * tiers
  const below = Math.floor(range / config.step)
  return [`step ${config.step} °C does not reach the top tier ${config.endTemperature} °C; use ${reachable(below)} or ${reachable(below + 1)} °C, or another step`]
}

/** A height the STL name cannot carry exactly would break the lossless round trip of ADR-0005. */
const nameEncodingProblems = (label: string, height: number): readonly string[] => {
  if (!Number.isFinite(height)) return []
  if (height >= LARGEST_NAME_NUMBER_EXCLUDED) return [`${label} must be below ${LARGEST_NAME_NUMBER_EXCLUDED} mm`]
  if (roundToNameDecimals(height) !== height) return [`${label} must have at most ${NAME_DECIMALS} decimals`]
  return []
}

export const validateTowerConfig = (config: TowerConfig): readonly string[] => {
  const problems: string[] = []
  const isFinite = (n: number) => Number.isFinite(n)
  if (!isFinite(config.startTemperature) || config.startTemperature <= 0) problems.push('start temperature must be positive')
  if (!isFinite(config.endTemperature) || config.endTemperature <= 0) problems.push('end temperature must be positive')
  if (!isFinite(config.step) || config.step <= 0) problems.push('step must be positive')
  if (!Number.isInteger(config.startTemperature) || !Number.isInteger(config.endTemperature) || !Number.isInteger(config.step)) {
    problems.push('temperatures and step must be whole degrees')
  }
  if (config.startTemperature === config.endTemperature) problems.push('start and end temperature must differ')
  if (!isFinite(config.blockHeight) || config.blockHeight < MIN_BLOCK_HEIGHT) problems.push(`block height must be at least ${MIN_BLOCK_HEIGHT} mm`)
  if (config.blockHeight > MAX_BLOCK_HEIGHT) problems.push(`block height must be at most ${MAX_BLOCK_HEIGHT} mm`)
  if (!isFinite(config.baseHeight) || config.baseHeight < MIN_BASE_HEIGHT) problems.push(`base height must be at least ${MIN_BASE_HEIGHT} mm`)
  problems.push(...nameEncodingProblems('block height', config.blockHeight), ...nameEncodingProblems('base height', config.baseHeight))
  if (problems.length === 0) problems.push(...stepProblems(config))
  if (problems.length === 0 && tierCount(config) > MAX_TIERS) problems.push(`at most ${MAX_TIERS} tiers`)
  if (!(Object.values(Material) as string[]).includes(config.material)) problems.push('unknown material')
  return problems
}
