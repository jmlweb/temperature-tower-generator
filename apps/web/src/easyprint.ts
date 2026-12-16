const IMPORT_URL = 'https://slicer.printables.com/import'
const TAB_NAME = 'easyprint-import'

/**
 * Opens the tab that will show EasyPrint. Call it inside the click handler, before any await:
 * the tower build can outlast the click's user activation, and a tab opened later is blocked.
 */
export const openEasyPrintTab = (): Window | null => {
  const tab = window.open('about:blank', TAB_NAME)
  if (!tab) return null
  tab.document.title = 'Building the tower…'
  tab.document.body.textContent = 'Building the tower…'
  return tab
}

/**
 * Uploads the STL to EasyPrint's import endpoint, which redirects the opened tab to the slicer.
 * This is the only code path where a file leaves the device (ADR-0017).
 */
export const sendToEasyPrint = (tab: Window, stl: ArrayBuffer, fileName: string): void => {
  // Printables has no need to reach back into this page.
  tab.opener = null
  // A File can only be put in a form through a file input's FileList.
  const files = new DataTransfer()
  files.items.add(new File([stl], fileName, { type: 'model/stl' }))
  const fileField = document.createElement('input')
  fileField.type = 'file'
  fileField.name = 'file'
  fileField.files = files.files
  const field = (name: string, value: string): HTMLInputElement => {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = value
    return input
  }
  const form = document.createElement('form')
  form.method = 'post'
  form.enctype = 'multipart/form-data'
  form.action = IMPORT_URL
  form.target = TAB_NAME
  form.hidden = true
  form.append(fileField, field('file_source_name', 'Temperature Tower Generator'), field('file_source_url', `${location.origin}${location.pathname}`))
  document.body.append(form)
  form.submit()
  form.remove()
}
