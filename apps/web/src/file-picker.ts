/** The part of a file input the picker uses, so tests can pass a double. */
export interface FileInput<PickedFile> {
  readonly files: ArrayLike<PickedFile> | null
  value: string
  addEventListener(type: 'change', listener: () => void): void
}

/** Calls `load` with each file the user picks, including the same path picked again. */
export const onFilePicked = <PickedFile>(input: FileInput<PickedFile>, load: (file: PickedFile) => void): void => {
  input.addEventListener('change', () => {
    const file = input.files?.[0]
    // Browsers may fire `cancel` instead of `change` when the picked path is still the selected one.
    input.value = ''
    if (file) load(file)
  })
}
