import { ConfigSource, MATERIAL_PRESETS, type Inspection, type TowerConfig } from '@temptower/core'
import { describe, expect, it } from 'vitest'
import { createUploadLoader, type UploadFile, type UploadView } from './upload-loader.ts'
import type { InspectResult } from './worker-client.ts'

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  return { promise, resolve, reject }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

const baseConfig = MATERIAL_PRESETS[0]!.config
const configA: TowerConfig = { ...baseConfig, startTemperature: baseConfig.startTemperature + 10, endTemperature: baseConfig.endTemperature + 10 }
const configB: TowerConfig = { ...baseConfig, startTemperature: baseConfig.startTemperature - 10, endTemperature: baseConfig.endTemperature - 10 }

const inspectResult = (recovered: TowerConfig | null): InspectResult => ({
  inspection: { recovered: recovered ? { config: recovered, source: ConfigSource.FILENAME } : null } as unknown as Inspection,
  input: { format: 'text', binary: null },
  binaryError: null,
})

/** A file whose bytes arrive only when the test says so, like a large file still being read. */
const slowFile = (name: string) => {
  const bytes = deferred<ArrayBuffer>()
  const file: UploadFile = { name, arrayBuffer: () => bytes.promise }
  return { file, finishReading: () => bytes.resolve(new TextEncoder().encode(name).buffer as ArrayBuffer) }
}

/** A worker double that handles requests in order and remembers the last file it loaded, like the real G-code worker. */
const createHarness = () => {
  const inspections = new Map<string, ReturnType<typeof deferred<InspectResult>>>()
  const workerInspectOrder: string[] = []
  const events: string[] = []
  let config = baseConfig
  let loadedFileName: string | null = null
  let undo: TowerConfig | null = null
  const view: UploadView = {
    showReading: (fileName) => events.push(`reading ${fileName}`),
    getConfig: () => config,
    setConfig: (next) => {
      config = next
      events.push(`config ${next.startTemperature}`)
    },
    offerUndo: (_recovered, _source, previous) => {
      undo = previous
    },
    showInspection: (fileName) => events.push(`inspected ${fileName}`),
    markLoaded: (fileName) => {
      loadedFileName = fileName
    },
    transform: async () => {
      events.push(`transform ${workerInspectOrder.at(-1)}`)
    },
    showReadError: (fileName) => events.push(`error ${fileName}`),
  }
  const inspect = (fileName: string) => {
    workerInspectOrder.push(fileName)
    const reply = deferred<InspectResult>()
    inspections.set(fileName, reply)
    return reply.promise
  }
  const load = createUploadLoader({ inspect, view })
  return {
    load,
    events,
    workerInspectOrder,
    answerInspect: (fileName: string, result: InspectResult) => inspections.get(fileName)!.resolve(result),
    failInspect: (fileName: string) => inspections.get(fileName)!.reject(new Error('boom')),
    state: () => ({ config, loadedFileName, undo }),
  }
}

describe('upload loader (TSK-023)', () => {
  it('ignores a large file whose bytes arrive after a newer small file, so the worker holds only the newer file', async () => {
    const harness = createHarness()
    const large = slowFile('large.gcode')
    const small = slowFile('small.gcode')
    const loadingLarge = harness.load(large.file)
    const loadingSmall = harness.load(small.file)
    small.finishReading()
    await settle()
    harness.answerInspect('small.gcode', inspectResult(configB))
    await loadingSmall
    large.finishReading()
    await loadingLarge

    expect(harness.workerInspectOrder).toEqual(['small.gcode'])
    expect(harness.state().loadedFileName).toBe('small.gcode')
    expect(harness.state().config).toEqual(configB)
    expect(harness.events).toEqual(['reading large.gcode', 'reading small.gcode', `config ${configB.startTemperature}`, 'inspected small.gcode', 'transform small.gcode'])
  })

  it('ignores a superseded inspection that resolves after the newer one, so its config, name, status and report never apply', async () => {
    const harness = createHarness()
    const first = slowFile('first.gcode')
    const second = slowFile('second.gcode')
    const loadingFirst = harness.load(first.file)
    first.finishReading()
    await settle()
    const loadingSecond = harness.load(second.file)
    second.finishReading()
    await settle()
    harness.answerInspect('second.gcode', inspectResult(configB))
    await loadingSecond
    harness.answerInspect('first.gcode', inspectResult(configA))
    await loadingFirst

    // The worker handles requests in order, so the newer file is the one it holds last.
    expect(harness.workerInspectOrder).toEqual(['first.gcode', 'second.gcode'])
    expect(harness.state().loadedFileName).toBe('second.gcode')
    expect(harness.state().config).toEqual(configB)
    expect(harness.events.filter((event) => event.includes('first') && event !== 'reading first.gcode')).toEqual([])
    expect(harness.events.filter((event) => event.startsWith('transform'))).toEqual(['transform second.gcode'])
  })

  it('ignores a superseded inspection that resolves before the newer one', async () => {
    const harness = createHarness()
    const first = slowFile('first.gcode')
    const second = slowFile('second.gcode')
    const loadingFirst = harness.load(first.file)
    first.finishReading()
    await settle()
    const loadingSecond = harness.load(second.file)
    harness.answerInspect('first.gcode', inspectResult(configA))
    await loadingFirst
    expect(harness.state()).toEqual({ config: baseConfig, loadedFileName: null, undo: null })

    second.finishReading()
    await settle()
    harness.answerInspect('second.gcode', inspectResult(null))
    await loadingSecond
    expect(harness.state()).toEqual({ config: baseConfig, loadedFileName: 'second.gcode', undo: null })
  })

  it('does not report a read error for a superseded file', async () => {
    const harness = createHarness()
    const first = slowFile('first.gcode')
    const second = slowFile('second.gcode')
    const loadingFirst = harness.load(first.file)
    first.finishReading()
    await settle()
    const loadingSecond = harness.load(second.file)
    harness.failInspect('first.gcode')
    await loadingFirst
    second.finishReading()
    await settle()
    harness.answerInspect('second.gcode', inspectResult(null))
    await loadingSecond
    expect(harness.events).not.toContain('error first.gcode')
    expect(harness.state().loadedFileName).toBe('second.gcode')
  })

  it('offers to restore the step 1 config from before the latest upload, not one a superseded upload recovered', async () => {
    const harness = createHarness()
    const first = slowFile('first.gcode')
    const second = slowFile('second.gcode')
    const loadingFirst = harness.load(first.file)
    first.finishReading()
    await settle()
    const loadingSecond = harness.load(second.file)
    harness.answerInspect('first.gcode', inspectResult(configA))
    await loadingFirst
    second.finishReading()
    await settle()
    harness.answerInspect('second.gcode', inspectResult(configB))
    await loadingSecond
    expect(harness.state().config).toEqual(configB)
    expect(harness.state().undo).toEqual(baseConfig)
  })

  it('still reports a read error for the latest file', async () => {
    const harness = createHarness()
    const only = slowFile('only.gcode')
    const loading = harness.load(only.file)
    only.finishReading()
    await settle()
    harness.failInspect('only.gcode')
    await loading
    expect(harness.events).toContain('error only.gcode')
    expect(harness.state().loadedFileName).toBeNull()
  })
})
