import { MATERIAL_PRESETS, inspectGcode, loadGcodeFile, processGcode, type LoadedGcode, type ProcessResult, type TowerConfig } from '@temptower/core'
import { describe, expect, it } from 'vitest'
import firstExport from '../../../fixtures/prusaslicer/arc-moves.gcode?raw'
import { onFilePicked } from './file-picker.ts'
import { createUploadLoader, type UploadFile } from './upload-loader.ts'

/** A file input double that, like some browsers, fires `cancel` instead of `change` when the picked path is already selected. */
class FakeFileInput extends EventTarget {
  files: UploadFile[] = []
  #value = ''

  get value(): string {
    return this.#value
  }

  set value(next: string) {
    if (next !== '') throw new Error('A file input value can only be cleared')
    this.#value = ''
    this.files = []
  }

  pick(file: UploadFile): void {
    const path = `C:\\fakepath\\${file.name}`
    if (path === this.#value) {
      this.dispatchEvent(new Event('cancel'))
      return
    }
    this.#value = path
    this.files = [file]
    this.dispatchEvent(new Event('change'))
  }
}

const gcodeFile = (name: string, text: string): UploadFile => ({
  name,
  arrayBuffer: async () => new TextEncoder().encode(text).buffer as ArrayBuffer,
})

/** The real loader and core pipeline behind the input, without the worker and the page. */
const createPage = () => {
  const input = new FakeFileInput()
  let config: TowerConfig = MATERIAL_PRESETS[0]!.config
  let loaded: LoadedGcode | null = null
  let latestLoad: Promise<void> = Promise.resolve()
  const results: ProcessResult[] = []
  const load = createUploadLoader({
    inspect: async (fileName, bytes) => {
      loaded = loadGcodeFile({ fileName, bytes: new Uint8Array(bytes) })
      return { inspection: inspectGcode(loaded), input: { format: 'text', binary: null }, binaryError: loaded.binaryError }
    },
    view: {
      showReading: () => {},
      getConfig: () => config,
      setConfig: (next) => {
        config = next
      },
      offerUndo: () => {},
      showInspection: () => {},
      markLoaded: () => {},
      transform: async () => {
        results.push(processGcode({ file: loaded!, config }))
      },
      showReadError: (_fileName, error) => {
        throw error
      },
    },
  })
  onFilePicked(input, (file) => {
    latestLoad = load(file)
  })
  return {
    input,
    results,
    pick: async (file: UploadFile) => {
      input.pick(file)
      await latestLoad
    },
  }
}

const outputText = (result: ProcessResult): string => new TextDecoder().decode(result.outputBytes!)

describe('file picker (TSK-024)', () => {
  it('clears the input value after reading the selected file', () => {
    const input = new FakeFileInput()
    const picked: UploadFile[] = []
    onFilePicked(input, (file) => picked.push(file))
    const file = gcodeFile('tower.gcode', '')
    input.pick(file)
    expect(picked).toEqual([file])
    expect(input.value).toBe('')
  })

  it('reloads a re-exported file with the same name, so the report and download reflect the new bytes', async () => {
    const page = createPage()
    const secondExport = `${firstExport}M104 S199 ; only in the second export\n`
    await page.pick(gcodeFile('tower.gcode', firstExport))
    await page.pick(gcodeFile('tower.gcode', secondExport))

    expect(page.results).toHaveLength(2)
    const [first, second] = page.results as [ProcessResult, ProcessResult]
    expect(second.report.neutralized).toHaveLength(first.report.neutralized.length + 1)
    expect(outputText(first)).not.toContain('only in the second export')
    expect(outputText(second)).toContain('only in the second export')
  })

  it('loads nothing when the selection is empty', () => {
    const input = new FakeFileInput()
    const picked: UploadFile[] = []
    onFilePicked(input, (file) => picked.push(file))
    input.dispatchEvent(new Event('change'))
    expect(picked).toEqual([])
  })
})
