# Growing Up

Turn a folder of family photos into a short film that shows how a face changes over time. Growing Up lines up the eyes, chooses clear portraits and blends the pictures into a chronological MP4. Review group photos, confirm missing dates and listen to a soundtrack before exporting.

**Windows 10 or 11 · Intel or AMD 64-bit · Local processing · No Python required**

This is a preview. Keep the original photos and your previous installation. The Windows launcher is unsigned. A Windows build workflow is included in the source. The cross-built preview has been tested with simulated face data and real MP4 exports on Linux. End-to-end Windows installation and live face recognition still need verification.

## Faster morph rendering

**Already using the music or render monitor edition?** Close Growing Up, download and extract [GrowingUp-Render-Update.zip](GrowingUp-Render-Update.zip), then run **Update.cmd**. Reopen your existing EXE. The [updater](UPDATE.md) backs up the application files it changes. Your projects, settings, models and videos stay in place.

**Morph and fade** automatically splits frame calculations across up to six CPU workers. It can start the next frame while FFmpeg encodes the current one. It uses one thread on low-memory or smaller machines and falls back to one if a helper fails. No additional software or settings are needed. The export monitor shows how many frames your PC renders per second. Finished movies still play at 30 fps with the same resolution, captions, pacing and H.264 quality settings.

For a new installation, download a successful [Windows preview build](https://github.com/psuedonym-phoenix/GrowingUp/actions/workflows/windows.yml) or [build from source](BUILD.md). Use the repository files for the current source. The legacy GrowingUp-GitHub.zip is empty.

### Reading the render monitor

The preview shows the most recent rendered video frame, including any date or age caption. The monitor lists the current photo or transition, rendered and encoded frame counts, speed, elapsed time, estimated time remaining and output size. A warning appears after 15 seconds without progress. After 60 seconds it indicates a possible stall. Large frames and final encoding can take longer, so these warnings never cancel the export. Connection problems are reported separately.

## Quick start

1. Get a current Windows build from the project's **Actions** or **Releases** section, when available. Extract it to a writable folder. If you have only the source code, follow [Build from source](BUILD.md).
2. Double-click **GrowingUp.exe**. First use downloads a private runtime, media libraries and the face detection model. Allow several hundred megabytes for downloads and installation, plus room for thumbnails and videos. You do not need to install Python, Node.js, Rust or FFmpeg yourself.
3. Choose a folder of photos. Subfolders are included. Try 20 to 50 pictures from several months for your first movie. Keep the console and browser tab open while scanning.
4. Review **Timeline**, **Group photos** and **Missing dates**. At least two dated photos must be eligible.
5. Choose a soundtrack or leave **No music** selected. Click **Create video** and then **Open project folder** to find the finished MP4. Each export gets a new name.
6. Use **Exit** to close the local session. Reopen the same folder to continue where you left off.

The interface opens in your default browser at a private address on this computer. Use an up-to-date Edge or Chrome with WebGL enabled. If the page does not open, copy the complete local address from the console to the browser on the same PC.

## Review a collection

| View | What to do |
| --- | --- |
| Timeline | Review the actual pictures chosen for export. Open a picture to change the face or compare alternatives from that period. |
| Group photos | Click the subject's face. Growing Up saves it as an automatic candidate and moves to the next unassigned group shot. A separate pin can force inclusion. |
| Missing dates | Pick a labelled date or enter the capture date. Saving advances to the next missing photo. A single-face photo with a date suggestion also has a one-click shortcut. |
| No face found | Mark the centres of both eyes, starting on the left of the screen. The app can align and fade this photo without automatic landmarks. |
| All photos | Find a file, change its selection, add a reference or pin a particular picture. |
| Excluded | Select pictures and click **Restore selected** to put them back into consideration. |
| Likely matches and Check matches | Review candidate faces after running optional person matching. |

### Exclude several pictures at once

The review toolbar stays at the top as you scroll. Click a checkbox in the upper-right corner of a photo to select it without opening the editor. **Select page** checks the current page of up to 60 pictures. Click **Clear** to clear all checks.

Checks remain active across searches, tabs and pages during this session. The count tells you how many checked photos are outside the current view. **Exclude selected** applies to every checked photo, including those outside the view. The app saves the exclusions and recalculates the timeline. It never deletes the original files.

Use **Undo exclusion** to reverse the most recent batch while the page is open. Later, use the **Excluded** tab to restore individual photos or batches. New exclusions preserve previous pins, confirmed dates, chosen faces and eye marks. A restored candidate may still lose its place to a higher-quality photo or an active person filter.

## Find the same person across different ages

1. Open **All photos**. Choose a clear face and click **Use as reference**. Repeat with three to six different ages and angles. A project supports one person and up to 24 reference pictures.
2. Expand **Find the same person** and click **Find matches**. First use downloads the OpenCV SFace model. The app compares faces on this computer.
3. Review the suggestions. The score out of 100 rates photo quality. The decimal score measures facial similarity. It is not a probability. Relatives, changing ages, poor lighting and profiles can all produce errors.
4. Choose **Use matches on timeline** to apply the filter. Existing manual selections, pins and exclusions take priority. Suggested group faces compete with other eligible photos without becoming pinned.
5. Use **Restore unfiltered timeline** to turn the filter off. **Clear face matching** removes references and scores from this project. Changing the references resets the results. After adding files, use **Match remaining photos**.

A candidate must reach a cosine similarity of 0.48 and lead the next face in the same image by at least 0.08. These are review heuristics. Check each chosen portrait before sharing a video.

## Capture date and age

Automatic dates come from the camera's original EXIF capture field. If that field is absent, the review can offer available EXIF, XMP, IPTC, GPS, filename, folder, creation and modification dates. File dates can reflect a copy or an edit. Choose one only if it matches the day the photo was taken. Undated photos wait for confirmation.

With **Birth date** blank, choose a full date, month and year, or no caption. Entering a birth date switches the bottom-right caption to a month, year and completed age, for example **Mar 2024 · 2 years 3 months**. The full capture day still determines the age. For shorter months the last day counts as the anniversary. Earlier photos display only the month and year and trigger a review warning. Clear the birth date to return to the previous formatting option.

## Soundtracks

Choose a mood, click **Preview** and set **Volume**. The selected music and level are saved per project. Five original AI-generated instrumental recordings are included. No music service is needed. The music repeats continuously, with a single gentle fade-in at the beginning and a fade-out at the end. The fades shorten automatically for short videos.

| Mood | Sound | Loop |
| --- | --- | ---: |
| [Lullaby](app/music/lullaby.wav) | Soft piano and cello | 44.82 s |
| [Starlight](app/music/starlight.wav) | Rounded kalimba notes and soft chords | 45.00 s |
| [Keepsake](app/music/keepsake.wav) | Fingerpicked guitar and warm strings | 45.06 s |
| [Wonder](app/music/wonder.wav) | Floating, bell-like tones | 44.96 s |
| [Sunbeams](app/music/sunbeams.wav) | Light ukulele and marimba | 45.32 s |

**No music** creates a silent video with no audio stream. With a soundtrack, the MP4 uses stereo AAC at 48 kHz. The music files are [CC0](app/music/LICENSE.txt).

## Video settings

- Choose one eligible portrait per week, month or quarter, or include all eligible photos. Pins take priority over automatic choices.
- The automatic selection compares pose, focus, lighting, eyes, facial detail and crop space. It also considers whether adjacent faces line up well.
- Choose square 1080 × 1080 or vertical 1080 × 1920. Output is H.264 at 30 frames per second.
- Choose **Morph and fade** or **Fade only**. The app uses an aligned fade when landmarks are missing or the poses are too different.
- Quick, gentle and slow pacing control the hold and transition lengths. The first and last pictures stay on screen slightly longer.
- Supported input extensions include JPEG, PNG, WebP, HEIC, HEIF, AVIF, TIFF and BMP. Decoder support varies by file. Only the first frame of a multi-frame picture is used.

## Saved work and upgrades

When upgrading from the earlier edition, place the new EXE beside the old **Projects** directory and reopen the same source folder. Growing Up looks for matching project data there and in the local app data directory. It copies matching scan records, thumbnails and choices into a separate music project. It leaves the earlier project and its exported videos in place.

| Windows location | Contents |
| --- | --- |
| %LOCALAPPDATA%\GrowingUp\ProjectsMusic | One folder per source path with choices, settings, scan results, thumbnails, logs and exports |
| %LOCALAPPDATA%\GrowingUp\AudioV1 | Private Node.js runtime, application resources, music and media libraries |
| %LOCALAPPDATA%\GrowingUp | Downloaded face models. Existing models beside the executable can also be reused. |

On reopening a folder, the app compares paths, sizes and modification times. Unchanged files reuse saved results. Changed files are checked for exact duplicates before analysis. Moving a source folder creates a different project. Use only one running instance per project.

## Privacy and safe sharing

The app reads source photos without modifying them. Detection, matching and rendering run locally. Internet access is used for setup and model downloads. The review server listens only on 127.0.0.1 with a random session address. Keep that address private.

Project data can include thumbnails, names, file paths, dates, birth dates, facial landmarks, reference choices and similarity scores. Recognition vectors are held in memory. The stored project files are not encrypted by the app. Your backup or cloud-sync software may copy them independently.

Keep projects and photos out of a public repository. Share only the finished MP4 when appropriate. Check visible faces and captions before sharing. To remove a project, close the program, copy out any videos you want to keep and remove that project's directory.

## Command line

Run from the directory containing the executable.

~~~bat
GrowingUp.exe "D:\Family photos"
GrowingUp.exe --threads 3 "D:\Family photos"
GrowingUp.exe --auto "D:\Family photos"
GrowingUp.exe --manual "D:\Family photos"
GrowingUp.exe --rescan "D:\Family photos"
GrowingUp.exe --check
GrowingUp.exe --check-match
~~~

- **--threads N** sets parallel scan workers. The default is two to four. Try one or two on a low-memory PC.
- **--auto** exports using saved choices. If new faces require detection, a browser tab opens for the scan. Leave it open until processing finishes.
- **--manual** skips automatic detection for new photos. Use the eye-marking controls.
- **--rescan** forces fresh analysis and resets recognition references and scores. Use it after changes that preserved both file size and modification time.
- **--check** checks local libraries, encoder availability and the detector model file. **--check-match** tests SFace inference on a blank image.

## Troubleshooting and development

If setup fails, check the console for the failed download. Windows PowerShell, access to Node.js and the npm registry, and permission to run the local application are required. Do not disable system protection. For native-library errors check the [Microsoft x64 Visual C++ runtime](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist). For a clean application reinstall, close the app and rename only the AudioV1 directory. Keep ProjectsMusic intact.

For an interrupted scan, restart the application and select the same folder. Read scan-log.txt for skipped files. If detection is unavailable, try manual mode.

See [BUILD.md](BUILD.md) for Windows compilation and tests, and [THIRD_PARTY.md](THIRD_PARTY.md) for dependencies and model sources. When reporting a problem, include the version, operating system, reproduction steps and a redacted error. Use synthetic test pictures in public issues.

## Licence

The application code is licensed under the [GNU General Public License version 3 only](LICENSE) (GPL-3.0-only). The five included instrumental loops are dedicated under [CC0 1.0 Universal](app/music/LICENSE.txt). You can use, edit and share these loops in videos and forks without credit. Third-party software and models remain subject to their own terms.
