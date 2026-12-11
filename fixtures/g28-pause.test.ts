import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadGcodeFile, processGcode, type TowerConfig } from '@temptower/core'
import { describe, expect, it } from 'vitest'

// RPT-015: a manual pause in PrusaSlicer custom G-code parks X with `G28 X` between relative Z moves.
const PAUSE_BLOCK = ['G91', 'G1 Z10', 'G90', 'G28 X', 'M0', 'G91', 'G1 Z-10', 'G90']

const dir = join(import.meta.dirname, 'prusaslicer')
const variant = 'zhop-off_abs-e_0.20'

const insertPauseAtLayerZ5 = (text: string): string => {
  const lines = text.split('\n')
  const layerStart = lines.indexOf(';Z:5')
  const moveToLayer = lines.indexOf('G1 Z5 F720', layerStart)
  expect(layerStart).toBeGreaterThan(-1)
  expect(moveToLayer).toBeGreaterThan(layerStart)
  return [...lines.slice(0, moveToLayer + 1), ...PAUSE_BLOCK, ...lines.slice(moveToLayer + 1)].join('\n')
}

describe('mid-print pause with G28 X (RPT-015)', () => {
  it('keeps a sliced tower valid when the pause block is inserted at a layer', () => {
    const { config } = JSON.parse(readFileSync(join(dir, `${variant}.config.json`), 'utf8')) as { config: TowerConfig }
    const text = insertPauseAtLayerZ5(readFileSync(join(dir, `${variant}.gcode`), 'utf8'))
    const file = loadGcodeFile({ fileName: `${variant}.gcode`, bytes: new TextEncoder().encode(text) })
    const result = processGcode({ file, config })

    expect(result.report.errors.map((issue) => issue.code)).toEqual([])
    expect(result.report.canDownload).toBe(true)
  })
})
