# Faster morph rendering for Windows

This update includes the live render monitor. It works with an existing installation of the original music edition or the render monitor edition.

1. Close Growing Up completely, including the console window.
2. Extract the entire update ZIP into a folder.
3. Double-click **Update.cmd** and follow its messages.
4. Reopen your existing **GrowingUp.exe** and use **Morph and fade** as usual.

The renderer chooses a worker count automatically based on available CPU cores and memory. Rendering speed depends on the PC, photo sizes and transition type. The video still plays at 30 fps. The scan thread setting is independent.

The updater checks seven application files. It backs up files that need changing under `%LOCALAPPDATA%\GrowingUp\AudioV1\Render-backup-...` and leaves your photos, project data, downloads, libraries and videos alone. Close other copies of the program before installing. If a file has been customised, the updater stops before making changes. If Windows blocks the script, use a current Windows build or build from source.

The code is GPL-3.0-only. See LICENSE and the [full source and build instructions](https://github.com/psuedonym-phoenix/GrowingUp).
