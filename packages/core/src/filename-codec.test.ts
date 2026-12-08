import { fc, test } from '@fast-check/vitest'
import { describe, expect, it } from 'vitest'
import { decodeTowerConfigName, encodeTowerConfigName } from './filename-codec.ts'
import { LARGEST_NAME_NUMBER_EXCLUDED, Material, MAX_BLOCK_HEIGHT, MIN_BASE_HEIGHT, MIN_BLOCK_HEIGHT, NAME_DECIMALS, roundToNameDecimals, validateTowerConfig, type TowerConfig } from './tower-config.ts'

const NAME_DECIMAL_SCALE = 10 ** NAME_DECIMALS

const hasNameDecimals = (n: number): boolean => roundToNameDecimals(n) === n

/**
 * Every height validation accepts: thousandths up to `max` (the safe-integer
 * limit when uncapped), plus any coarser double below it. Large thousandths
 * such as 4427424664985.563 are not exact doubles, so both branches keep only
 * values that survive the 3-decimal rounding.
 */
const acceptedHeightArbitrary = (min: number, max?: number): fc.Arbitrary<number> =>
  fc.oneof(
    fc.integer({ min: min * NAME_DECIMAL_SCALE, max: max === undefined ? Number.MAX_SAFE_INTEGER : max * NAME_DECIMAL_SCALE }).map((n) => n / NAME_DECIMAL_SCALE).filter(hasNameDecimals),
    fc.double({ min, max: max ?? LARGEST_NAME_NUMBER_EXCLUDED, maxExcluded: max === undefined, noNaN: true }).filter(hasNameDecimals),
  )

const validBase: TowerConfig = {
  material: Material.PLA,
  startTemperature: 230,
  endTemperature: 190,
  step: 5,
  blockHeight: 10,
  baseHeight: 2,
  waitForTemperature: false,
}

const towerConfigArbitrary = (): fc.Arbitrary<TowerConfig> =>
  fc.record({
    material: fc.constantFrom(...Object.values(Material)),
    startTemperature: fc.integer({ min: 150, max: 320 }),
    endTemperature: fc.integer({ min: 150, max: 320 }),
    step: fc.integer({ min: 1, max: 20 }),
    blockHeight: acceptedHeightArbitrary(MIN_BLOCK_HEIGHT, MAX_BLOCK_HEIGHT),
    baseHeight: acceptedHeightArbitrary(MIN_BASE_HEIGHT),
    waitForTemperature: fc.boolean(),
  })

describe('filename codec', () => {
  it('encodes a readable, versioned base name', () => {
    const config: TowerConfig = {
      material: Material.PLA,
      startTemperature: 230,
      endTemperature: 190,
      step: 5,
      blockHeight: 10,
      baseHeight: 2,
      waitForTemperature: false,
    }
    expect(encodeTowerConfigName(config)).toBe('temptower_v1_PLA_230to190_step5_h10_b2_m104')
  })

  it('accepts _ as the decimal separator, as in PrusaSlicer Klipper labels', () => {
    const decoded = decodeTowerConfigName('temptower_v1_PLA_230to190_step5_h10_5_b1_4_m104_stl')
    expect(decoded?.blockHeight).toBe(10.5)
    expect(decoded?.baseHeight).toBe(1.4)
  })

  it('decodes from a PrusaSlicer output name with suffixes', () => {
    const decoded = decodeTowerConfigName('temptower_v1_PETG_255to225_step5_h10_b2.5_m109_0.2mm_PETG_MK3S_1h12m.gcode')
    expect(decoded).toEqual({
      material: Material.PETG,
      startTemperature: 255,
      endTemperature: 225,
      step: 5,
      blockHeight: 10,
      baseHeight: 2.5,
      waitForTemperature: true,
    })
  })

  it('returns null for unrelated names', () => {
    expect(decodeTowerConfigName('benchy_0.2mm_PLA_MK3S.gcode')).toBeNull()
    expect(decodeTowerConfigName('temptower_v0_PLA_230to190.gcode')).toBeNull()
  })

  const roundTripsLosslessly = (config: TowerConfig): void => {
    expect(validateTowerConfig({ ...validBase, blockHeight: config.blockHeight, baseHeight: config.baseHeight })).toEqual([])
    expect(decodeTowerConfigName(`${encodeTowerConfigName(config)}.stl`)).toEqual(config)
  }

  test.prop([towerConfigArbitrary()])('round-trips losslessly', roundTripsLosslessly)

  // RPT-014: this seed once drew blockHeight 4399942016342.605, a thousandth that is not an exact double.
  test.prop([towerConfigArbitrary()], { seed: -1125203290 })('round-trips losslessly with the RPT-014 seed', roundTripsLosslessly)

  it('rejects the RPT-014 thousandth that rounds to a neighbouring double', () => {
    const height = 4399942016342.605
    expect(hasNameDecimals(height)).toBe(false)
    expect(validateTowerConfig({ ...validBase, baseHeight: height })).toEqual(['base height must have at most 3 decimals'])
  })

  it('round-trips the boundary heights validation accepts', () => {
    for (const blockHeight of [MIN_BLOCK_HEIGHT, 10.001, 6.999, 19.999, MAX_BLOCK_HEIGHT]) {
      const config = { ...validBase, blockHeight, baseHeight: 1.234 }
      expect(validateTowerConfig(config)).toEqual([])
      expect(decodeTowerConfigName(`${encodeTowerConfigName(config)}.stl`)).toEqual(config)
    }
    for (const baseHeight of [MIN_BASE_HEIGHT, 2 ** 53 / NAME_DECIMAL_SCALE, 1e18]) {
      const config = { ...validBase, baseHeight }
      expect(validateTowerConfig(config)).toEqual([])
      expect(decodeTowerConfigName(`${encodeTowerConfigName(config)}.stl`)).toEqual(config)
    }
  })
})
