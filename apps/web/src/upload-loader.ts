import { encodeTowerConfigName, type ConfigSource, type TowerConfig } from '@temptower/core'
import type { InspectResult } from './worker-client.ts'

/** The part of a `File` the loader reads, so tests can pass plain objects. */
export interface UploadFile {
  readonly name: string
  arrayBuffer(): Promise<ArrayBuffer>
}

/** What the page does at each step of loading a G-code file. */
export interface UploadView {
  showReading(fileName: string): void
  getConfig(): TowerConfig
  setConfig(config: TowerConfig): void
  offerUndo(recovered: TowerConfig, source: ConfigSource, previous: TowerConfig): void
  showInspection(fileName: string, inspected: InspectResult, isConfigChanged: boolean): void
  markLoaded(fileName: string): void
  transform(): Promise<void>
  showReadError(fileName: string, error: unknown): void
}

export interface UploadLoaderDeps {
  inspect(fileName: string, bytes: ArrayBuffer): Promise<InspectResult>
  view: UploadView
}

/**
 * Loads one G-code file at a time. A newer selection supersedes any load still in flight:
 * the older one stops after its next await, so it never sends its bytes to the worker after
 * the newer file, and never touches the config, status or report.
 */
export const createUploadLoader = ({ inspect, view }: UploadLoaderDeps) => {
  let latestLoad = 0
  return async (file: UploadFile): Promise<void> => {
    latestLoad += 1
    const thisLoad = latestLoad
    const isSuperseded = (): boolean => thisLoad !== latestLoad
    view.showReading(file.name)
    try {
      const bytes = await file.arrayBuffer()
      if (isSuperseded()) return
      const inspected = await inspect(file.name, bytes)
      if (isSuperseded()) return
      const previous = view.getConfig()
      const recovered = inspected.inspection.recovered
      const isConfigChanged = recovered !== null && encodeTowerConfigName(recovered.config) !== encodeTowerConfigName(previous)
      if (recovered && isConfigChanged) {
        view.setConfig(recovered.config)
        view.offerUndo(recovered.config, recovered.source, previous)
      }
      view.showInspection(file.name, inspected, isConfigChanged)
      view.markLoaded(file.name)
      await view.transform()
    } catch (error) {
      if (isSuperseded()) return
      view.showReadError(file.name, error)
    }
  }
}
