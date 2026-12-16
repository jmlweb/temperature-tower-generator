# 0017. "Print with EasyPrint" uploads the tower STL to Printables

**Status:** accepted; amends ADR-0001 (the tower STL, its file name and the tower config in that name may leave the device, on a user click only)

## Context
Printables opened an Apps catalogue on 2026-12-15. A listing can carry a "Ready to Print" label when the app can open its model in PrusaSlicer or EasyPrint, Prusa's browser slicer, and moderators verify the claim. The catalogue reaches the PrusaSlicer users ADR-0016 targets.

EasyPrint's import guide (`https://slicer.printables.com/developers/import`, read on 2026-12-16) gives two ways in. A link to `https://www.printables.com/slice?file_url=…` needs the model at a public HTTPS URL. A multipart `POST https://slicer.printables.com/import` takes the file itself (`.stl`, `.3mf` or `.obj`, up to 100 MB), stores it for 30 minutes and redirects to EasyPrint. The endpoint is anonymous and sets no cookies.

The tower STL exists only in the browser and ADR-0001 rules out a server, so the POST is the only route. ADR-0001 says the page never sends file contents, file names or tower config.

## Decision
- Step 1 has a "Print with EasyPrint" button. A click builds the tower and submits it as a form POST to `https://slicer.printables.com/import`, in a new tab.
- The upload happens only on that click. Text next to the button says the STL is uploaded to Printables.
- The uploaded file keeps the STL base name that encodes the tower config (ADR-0005), so config recovery still works on the G-code sliced from it. The tower config therefore reaches Printables too.
- The form also sends `file_source_name` and `file_source_url` (this page's URL) for attribution.
- G-code, G-code file names and the transform's output are never sent. The rest of ADR-0001 stands: no first-party server, and the counter event is unchanged.
- No "Open in PrusaSlicer" button: it would need the JSON mode of the same endpoint, and it was not asked for.

## Consequences
- "Files never leave your device" is no longer true as written. The UI, README and overview now say it of G-code only.
- The tool gains a runtime dependency on a Printables endpoint. If it changes or disappears, only this button breaks; the STL download keeps working.
- EasyPrint asks the user to sign in to Printables before the import runs.
- EasyPrint shows the attribution link as clickable only for allow-listed URL prefixes; the guide says to request that by email. Until then the URL is stored as metadata only.
- G-code sliced by EasyPrint is a new input. The button shipped on 2026-12-16 before a fixture sliced with EasyPrint existed, so EasyPrint output and config recovery from it are unverified until one is added.
- Ruled out: hosting the STL at a public URL (needs a server), and uploading under a generic file name (breaks config recovery).
