import type { Layer, MotionAnalysis } from './motion.ts'
import { typicalLayerHeight } from './motion.ts'
import type { SlicerInfo } from './slicers/types.ts'
import { COLD_EXTRUSION_MIN_TEMPERATURE, findPreset, PRUSA_MAX_NOZZLE_TEMPERATURE, temperaturesAbovePrinterLimit, temperaturesBelowColdExtrusionLimit, temperaturesOutsidePreset, towerHeight, Z_EPSILON, type TowerConfig } from './tower-config.ts'

/** Every check is in the `error` or `warning` list of ADR-0004, as amended by ADR-0007 (binary input), ADR-0008 (arcs allowed) and ADR-0010 (first-layer-above-tier-0 removed) and ADR-0011 (temperature above the printer limit) and ADR-0014 (temperature below the cold-extrusion limit) and ADR-0018 (unsupported G-code flavor). */
export const ValidationCode = {
  NO_EXTRUSION: 'no-extrusion',
  VARIABLE_LAYER_HEIGHT: 'variable-layer-height',
  MULTIPLE_OBJECTS: 'multiple-objects',
  BINARY_GCODE_UNREADABLE: 'binary-gcode-unreadable',
  UNSUPPORTED_GCODE_FLAVOR: 'unsupported-gcode-flavor',
  HEIGHT_MISMATCH: 'height-mismatch',
  HEIGHT_OFF_BY_ONE_LAYER: 'height-off-by-one-layer',
  TEMPERATURE_OUTSIDE_PRESET: 'temperature-outside-preset',
  TEMPERATURE_ABOVE_PRINTER_LIMIT: 'temperature-above-printer-limit',
  TEMPERATURE_BELOW_COLD_EXTRUSION_LIMIT: 'temperature-below-cold-extrusion-limit',
  MARKER_MISMATCH: 'marker-mismatch',
  MULTI_TOOL: 'multi-tool',
} as const
export type ValidationCode = (typeof ValidationCode)[keyof typeof ValidationCode]

export const Severity = { ERROR: 'error', WARNING: 'warning' } as const
export type Severity = (typeof Severity)[keyof typeof Severity]

export interface ValidationIssue {
  readonly severity: Severity
  readonly code: ValidationCode
  readonly message: string
}

export interface ValidationInput {
  readonly motion: MotionAnalysis
  readonly slicer: SlicerInfo
  readonly config: TowerConfig
  /** Decode failure of a binary input (ADR-0007), or null. */
  readonly binaryError: string | null
}

const LAYER_HEIGHT_TOLERANCE = 0.0015
/** RepRapFirmware sets temperatures with `G10`, which the transform does not read (ADR-0018). */
const UNSUPPORTED_GCODE_FLAVORS: readonly string[] = ['reprapfirmware']

const error = (code: ValidationCode, message: string): ValidationIssue => ({ severity: Severity.ERROR, code, message })
const warning = (code: ValidationCode, message: string): ValidationIssue => ({ severity: Severity.WARNING, code, message })

const formatZ = (z: number): string => z.toFixed(2)

/**
 * Index of the first object layer. Start G-code can extrude a purge line at its own Z (a literal
 * Z 0.2 on stock Prusa profiles), which motion makes a layer of its own when the first layer is at
 * another Z. The first slicer marker, or else `first_layer_height` plus the printer's Z offset, names the first object layer;
 * motion still decides every boundary (ADR-0003, ADR-0015). Without either, layer 0 is the first.
 */
const firstObjectLayerIndex = (layers: readonly Layer[], slicer: SlicerInfo): number => {
  const firstLayerZ = slicer.layerMarkers[0]?.z ?? (slicer.firstLayerHeight === null ? null : slicer.firstLayerHeight + slicer.zOffset)
  if (firstLayerZ === null) return 0
  const index = layers.findIndex((layer) => Math.abs(layer.z - firstLayerZ) <= Z_EPSILON)
  return Math.max(index, 0)
}

export const validateGcode = ({ motion, slicer, config, binaryError }: ValidationInput): readonly ValidationIssue[] => {
  if (binaryError !== null) {
    return [error(ValidationCode.BINARY_GCODE_UNREADABLE, `Binary G-code could not be decoded: ${binaryError}. Re-export the file from PrusaSlicer, or export plain G-code.`)]
  }
  const issues: ValidationIssue[] = []
  const { layers } = motion

  const flavor = slicer.config.gcode_flavor?.trim().toLowerCase()
  if (flavor !== undefined && UNSUPPORTED_GCODE_FLAVORS.includes(flavor)) {
    issues.push(error(ValidationCode.UNSUPPORTED_GCODE_FLAVOR, `The file uses the ${flavor} G-code flavor, which is not supported yet: its temperature commands differ from Marlin and Klipper, so the tiers would print at wrong temperatures.`))
  }

  if (!motion.hasExtrusion || layers.length === 0) {
    issues.push(error(ValidationCode.NO_EXTRUSION, 'No extruding moves found, so no layers could be detected.'))
    return issues
  }

  const firstObjectIndex = firstObjectLayerIndex(layers, slicer)
  const heights = layers.slice(firstObjectIndex + 1).filter((layer) => !layer.descending).map((layer) => layer.height)
  const typical = typicalLayerHeight(layers)
  const uneven = heights.filter((height) => Math.abs(height - typical) > LAYER_HEIGHT_TOLERANCE)
  if (uneven.length > 0) {
    issues.push(error(ValidationCode.VARIABLE_LAYER_HEIGHT, `Layer height varies (${uneven.length} layers differ from ${typical} mm). Variable layer height is not supported.`))
  }

  const descending = layers.filter((layer) => layer.index > 1 && layer.descending)
  const objectCount = slicer.objectNames.length
  if (slicer.completeObjects === true || objectCount > 1 || descending.length > 0) {
    issues.push(error(ValidationCode.MULTIPLE_OBJECTS, objectCount > 1
      ? `The file contains ${objectCount} objects (${slicer.objectNames.join(', ')}). Slice the tower alone.`
      : 'The file prints objects sequentially. Slice the tower alone with sequential printing off.'))
  }

  const expected = towerHeight(config)
  const actual = motion.maxLayerZ - slicer.zOffset
  const difference = Math.abs(actual - expected)
  if (difference > typical + Z_EPSILON) {
    issues.push(error(ValidationCode.HEIGHT_MISMATCH, `The model is ${formatZ(actual)} mm tall but the tower config expects ${formatZ(expected)} mm. Check the config or re-slice the matching STL without Z scaling.`))
  } else if (difference > Z_EPSILON) {
    issues.push(warning(ValidationCode.HEIGHT_OFF_BY_ONE_LAYER, `The model is ${formatZ(actual)} mm tall, within one layer of the expected ${formatZ(expected)} mm.`))
  }

  const outside = temperaturesOutsidePreset(config)
  if (outside.length > 0) {
    const preset = findPreset(config.material)
    issues.push(warning(ValidationCode.TEMPERATURE_OUTSIDE_PRESET, `Tier temperatures ${outside.join(', ')} °C are outside the ${preset.label} range ${preset.minTemperature}–${preset.maxTemperature} °C.`))
  }

  const aboveLimit = temperaturesAbovePrinterLimit(config)
  if (aboveLimit.length > 0) {
    issues.push(warning(ValidationCode.TEMPERATURE_ABOVE_PRINTER_LIMIT, `Tier temperatures ${aboveLimit.join(', ')} °C are above ${PRUSA_MAX_NOZZLE_TEMPERATURE} °C, the nozzle limit of current Prusa printers. The firmware may refuse them or stop with a max-temperature error.`))
  }

  const belowLimit = temperaturesBelowColdExtrusionLimit(config)
  if (belowLimit.length > 0) {
    issues.push(warning(ValidationCode.TEMPERATURE_BELOW_COLD_EXTRUSION_LIMIT, `Tier temperatures ${belowLimit.join(', ')} °C are below ${COLD_EXTRUSION_MIN_TEMPERATURE} °C, the cold-extrusion limit of common firmware. The firmware may refuse to extrude or stop the print.`))
  }

  if (slicer.layerMarkers.length > 0) {
    const markerZs = slicer.layerMarkers.map((marker) => marker.z)
    const layerZs = layers.slice(firstObjectIndex).map((layer) => layer.z)
    const sameCount = markerZs.length === layerZs.length
    const sameZs = sameCount && markerZs.every((z, i) => Math.abs(z - layerZs[i]!) <= Z_EPSILON)
    if (!sameZs) {
      issues.push(warning(ValidationCode.MARKER_MISMATCH, `Slicer layer markers (${markerZs.length}) disagree with the ${layerZs.length} layers detected from motion. Motion wins; check the chart.`))
    }
  }

  if (motion.toolsUsed.length > 1) {
    issues.push(warning(ValidationCode.MULTI_TOOL, `Multi-tool G-code (tools ${motion.toolsUsed.join(', ')}): every tool's M104/M109 after tier 0 is neutralized and tier commands reach only the active tool, so a tool heated after tier 0 can print cold.`))
  }

  return issues
}

export const hasErrors = (issues: readonly ValidationIssue[]): boolean => issues.some((issue) => issue.severity === Severity.ERROR)
