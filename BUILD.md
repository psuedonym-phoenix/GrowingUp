# Build and verify Growing Up

The Windows source build uses Rust for the host, timeline optimizer, date calculations and face-vector comparison. Node.js runs the media and local review services. The client uses JavaScript, HTML and MediaPipe in the browser. Neither compilation path uses Python.

## Build on Windows

Install the stable Rust toolchain for x86_64-pc-windows-msvc, the Visual Studio C++ Build Tools with Windows SDK, and Node.js 24. Open Command Prompt at the repository root.

~~~bat
Build.cmd
out\GrowingUp.exe --self-test
out\GrowingUp.exe --help
~~~

Build.cmd invokes rustc directly. There are no Cargo dependencies. The Node-based packer appends an archive containing the media code, HTML pages, native calculation library, dependency manifest, audio and licence notices to the Windows host.

Only out\GrowingUp.exe is required to launch. First use runs the visible Windows PowerShell setup in native/first_run.ps1, verifies the downloaded private Node distribution, unpacks the application into local app data and runs npm with package scripts disabled. The launcher reuses that folder on later runs. For a fresh test after changing code, use an isolated local profile directory in the current command session.

~~~bat
set "LOCALAPPDATA=%TEMP%\GrowingUp-Test-%RANDOM%"
out\GrowingUp.exe --self-test
out\GrowingUp.exe --check
out\GrowingUp.exe --check-match
~~~

The last two commands can download models. The detector check verifies the model file. A real scan in a browser is needed to verify landmark inference. The recognition check uses a blank test image.

For future releases, increment the ready marker name in the two launchers and first_run.ps1 together. This ensures the new app resources are extracted on computers with an existing runtime. ProjectsMusic is independent of the runtime directory.

## Test locally

For source-mode tests on Windows, run the following from the repository root with Node 24 and npm. Install FFprobe on PATH for the sound test.

~~~bat
node tools\restore_music.js
npm install --ignore-scripts --no-audit --no-fund --include=optional
node tests\regression.js
node tests\browser.js
node tests\sound.js
node tests\morph.js
node tests\render-progress.js
~~~

- The regression suite creates temporary synthetic images. It tests detection result processing with fixture landmarks, date handling, scan reuse, saved selections, matching with synthetic vectors, batch exclusion and restoration.
- The review suite exercises the real HTML script against a test DOM and loopback server. It imports a synthetic project, checks a selection across a search filter, restores it, edits photos, renders a movie and reopens the saved project.
- The sound suite encodes five movies with AAC and one silent movie. It checks stream duration, repeated audio and fade levels. It uses a temporary folder by default and requires FFprobe.
- Running app/main.js directly uses the JavaScript calculation fallback when there is no native DLL. The installed copy uses the native core if the adapter passes its startup check.

The packer verifies the original music checksums and restores missing WAV assets from GrowingUp-GitHub.zip if necessary. Keep that original archive in a source checkout. The render-progress test checks changing output-frame previews, responsiveness during a full-resolution morph, encoder progress and error handling.

## Measure export performance

Run `node tests/benchmark.js morph` or `node tests/benchmark.js fade` with the installed dependencies. On Windows, use the same application directory as the tests above. The benchmark makes four synthetic 1600 × 1600 images with 46 landmarks each and exports a 174-frame 1080 × 1920 MP4 with dates, normal pacing, preview generation and no music. The timer includes loading the photos, rendering the frames, draining FFmpeg and finalizing the MP4. It excludes generating the fixture images. Temporary files are removed when it finishes.

For a comparison, copy the same benchmark script into both revisions and alternate runs on the same machine. Compare the median elapsed times. In three runs per revision on a Linux test environment with nine logical CPUs, the previous renderer took 23.59 seconds (7.38 frames/s) at the median. The parallel renderer took 6.25 seconds (27.84 frames/s). Results vary by hardware, input and workload. Fade-only exports skip morph calculations.

The morph test checks reference pixel hashes, preview refresh, helper reuse, worker failure recovery and cleanup. The parallel path shares aligned input pixels and displacement maps across the workers. Helpers claim 16 rows at a time and finish each frame before it is copied to the output canvas. Only one additional frame can be in progress while the encoder drains.

## Windows automation

The [Windows workflow](.github/workflows/windows.yml) builds the host and library on GitHub's Windows runner, checks first and second launch, and runs the project and review tests. It uploads a build artifact to that run. It does not publish a GitHub Release. Use the Actions tab to inspect the run before distributing a build. Live face detection and listening checks remain manual.

## Reproduce the cross-built preview

The supplied preview was made on x86-64 Linux, where the Rust compiler and Windows desktop were unavailable. It uses native/portable_host.c and a C translation of the numeric routines in native/core.rs. The translation helper supports only this specific subset of Rust. The standard Windows build compiles both Rust files directly and skips the translation.

With Node 24, GCC and GNU binutils supporting pe-x86-64 and i386pep, run the following from the repository root.

~~~sh
node tools/cross.js out
gcc -O2 -fshort-wchar tests/testhost.c out/host.o -o out/testhost
out/testhost 0
out/testhost 2
gcc -O2 tests/testabi.c out/core.o -o out/testabi
out/testabi
~~~

The host test simulates Windows API responses and verifies UTF-16 paths and arguments. The ABI test checks the Microsoft x64 calling convention on the exact arithmetic object used by the cross-build. Neither substitutes for opening the EXE in Windows.

## Publish a release

Keep the repository root clean. Include LICENSE, app/music/LICENSE.txt, application sources, assets, tests, workflow and build instructions. Do not include personal projects, downloaded runtime directories, models, logs, caches or exported movies. Verify the staged files before committing.

Tag the exact source version, review the build results and attach the packaged Windows executable and licence notices to a GitHub Release along with a link to the matching source. Re-check the dependency notices and your release configuration when changing runtime packages.
