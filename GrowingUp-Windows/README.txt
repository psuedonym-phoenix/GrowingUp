GROWING UP
A local photo timelapse for Windows 10 or 11, 64-bit Intel or AMD
=======================================================================

WINDOWS PREVIEW   |   Keep your current installation

1. Exit the previous version. Copy only GrowingUp.exe into the folder
   with your existing Start.cmd, Projects and .venv. Keep those files.
   Reopen the same photos to reuse the saved scan, picks and settings.
   The app makes a one-time copy of the previous choices.json named
   choices.before-growingup-win.json before upgrading each old project.

2. Double-click GrowingUp.exe. It uses your existing .venv when the
   old setup completed. Otherwise it uses a private runtime downloaded
   automatically to %LOCALAPPDATA%\GrowingUp with the media libraries.
   First setup requires internet and Windows PowerShell. The launcher
   uses uv to install Python 3.12 for this user. No Rust installation
   is needed to run the preview. Keep the console window open.

   On a new PC, uncompress the EXE into a writable private folder.
   The default data location is %LOCALAPPDATA%\GrowingUp. An existing
   Projects folder alongside the EXE or a completed old installation
   there makes that directory the data location. The console shows it.
   The application file and local settings are separate. On a fresh
   installation, the first automatic scan downloads Face Landmarker.

3. Choose your photo folder. For a first test, try 20 to 50 pictures
   across several months, including a few groups. Subfolders are
   included. A private review page opens in your default browser.
   The program does not upload the pictures.

Find the same person
--------------------

• Go to All photos. Open a clear photo, select the person's face if it
  contains more than one, then click Use as reference. This saves just
  a reference. Use the normal photo controls separately to edit a date
  or pin a photo. Start with three to six different ages and angles.
  A project follows one person at a time. Up to 24 photos can be used.
• Expand Find the same person. Click Find matches. The first use
  downloads OpenCV SFace (about 39 MB) and OpenCV if missing. The app
  verifies the model download, then compares cached faces locally.
  This works with earlier scans without re-running the detector.
• Open Likely matches and Check matches. A score out of 100 measures
  photo quality. A decimal is face similarity, not a confidence percentage.
  The strongest comparison must reach 0.48 and beat any second face in
  the same picture by 0.08. These are starting thresholds. Check for
  errors with relatives, changing ages, blurry photos and profiles.
• Click Use matches on timeline to include likely group faces in the
  usual competition for the best photo and filter out other unassigned
  faces. Adding a match does not pin it. Existing manual selections,
  exclusions, eye marks and pins take priority. The app still requires
  a confirmed capture date. Review the resulting timeline before export.
• Open any photo to correct the subject, exclude it, pin it or add a
  missed face to automatic selection. Restore unfiltered timeline turns
  off the filter without losing your edits. After adding photos, use
  Match remaining photos. The app reuses earlier results.
• Clicking a reference removes it. Changing references resets match
  scores and turns off the filter. Clear face matching removes references
  and scores from this project. The model remains available. Reference
  choices and match scores are saved locally. Face vectors are held in
  memory only for this session. Clearing references does not remove
  the original scan, its thumbnails or the saved manual choices.

Show age in the video
---------------------

Enter Birth date in Video options. The bottom right will show the photo's
capture month and year alongside the age, for example
    Mar 2022  ·  2 years 0 months
This uses the complete confirmed capture date, even when the day is
hidden. If a month lacks the birthday's day, its last day counts.
Pictures dated before birth show only month and year. A warning in the
review identifies these dates. Clearing Birth date restores the earlier
Date taken setting. The birth date is saved in the local project file.
The video shows the age, never a separate birthday field.

Review and export
-----------------

4. Check Timeline, then Group photos and Missing dates. Open any card
   to edit it. Return to Timeline and check every face, date and crop.

   • The bottom-right corner shows the date taken, such as 27 Apr 2023.
     Use Date taken to select the full date, month and year, or no date.
   • In Missing dates, open a picture to see buttons for the dates it
     contains. Each button shows the source and day. Click once to save
     that day as the date taken and open the next missing date. You can
     also type a date and use Save date and next. Skip for now leaves
     the photo pending. Done returns to the grid. The review follows
     your filename search and wraps around to any earlier gaps.

     A card with one detected face and a suggested date still has a
     shortcut such as Use 27 Apr 2023. In Missing dates, that shortcut
     also opens the next picture. Existing face choices and pins stay
     in place. Group shots with no face assigned still need a choice
     under Group photos before they can enter the movie.

   • In Group photos, click her face once. The app saves your choice
     for automatic selection and opens the next unassigned group shot,
     even across pages. It follows your search filter, skips excluded
     and assigned photos, and wraps around to any you missed. After
     the last one, the grid returns. Choose Done to stop early.

     If the camera date is missing, you can still choose a face and
     continue. The app saves your choice and leaves that photo out of
     the movie until you confirm the date in Missing dates. To fix a
     face selection, reopen the photo and choose another face.

   • To force a picture into the movie, open it in All photos and use
     Pin to timeline. A pin takes priority over automatic choices for the
     period. Pin two photos in one month to keep both. To release a pin,
     use Let app choose on a solo photo or Add to automatic selection
     on a group photo. Use Exclude to leave a photo out.

   • If the app missed her face, open No face found or All photos.
     Select Mark eyes if needed and click the centre of each eye,
     starting on the left of the screen. Choose the desired selection
     action. These pictures use an aligned fade.

5. Choose Create video. When it finishes, use Open folder. Each export
   gets a new filename in the project folder. Use Exit
   to shut down the local page. Run GrowingUp.exe again and choose the same
   photo folder to resume with your changes and scan new photos.

Opening a folder again
----------------------

Each input folder has a separate project under Projects in the data
folder. Use Open project folder in the review window to see its files.
The program leaves your source folder untouched.

• choices.json saves video settings, the current timeline, face choices,
  pins, exclusions, manual eye positions and confirmed dates. The app
  creates it after the first scan and updates it after each change.
• scan-index.json saves the inventory and analysis results, including
  duplicates and unreadable files. Keep it together with the cache
  folder and choices.json.
• scan-log.txt lists errors from the latest scan.

Reopening a project checks the relative paths, file sizes and modification
times in the selected folder and its subfolders. If unchanged, the app
loads the saved analysis without hashing, decoding or detecting faces in
the photos. Reviewing an original or exporting a movie still reads the
pictures it needs. Opening Missing dates reads the available date fields
for the individual photo being reviewed.

When you add or replace photos, only new content needs analysis. Removed
pictures drop out of the timeline. Moving or renaming a photo within
the selected folder can reuse the stored result for identical contents.
A different input folder path starts a separate project. Keep only one
copy of the program open on a project while editing it.

What works well
---------------

Try One per month, Square, Morph and fade, and Gentle first. Three years
with one photo each month gives about 43 seconds. The first and last
pictures stay on screen a little longer. Portrait fills a vertical phone
screen. Use One per week for faster changes in early infancy or One per
quarter for a shorter overview. Missing periods are skipped and selected
photos have equal screen time. Choose at least two dated pictures.

Aim for similar lighting and expressions. Look for both eyes and a
straight-on view with space around the whole head. Avoid large differences
in hats, hands, open mouths or hair across adjacent frames. If the face
appears doubled, try another picture for that period. Fade only disables
the feature warp for the whole movie.

The score out of 100 is a rough quality ranking. It considers the head
angle, eye opening, sharpness, brightness, resolution and room to crop.
The chooser also considers differences in pose and expression between
consecutive photos. A lower-scoring image can give a smoother transition.

Detection and optional recognition can both make errors. They can miss
a baby, a turned face or a second person and suggest the wrong subject.
Check solo picks too. People near her may still appear at crop edges.

What happens to the photos
--------------------------

The app reads the source files without editing or moving them. It
does not upload pictures. The browser page talks only to a temporary
server at 127.0.0.1 on your PC. Keep its private review URL to yourself.
External backup or sync software on your PC runs independently.

The Projects folder holds private thumbnails, file names, dates, facial
landmarks, scan logs, choices, optional birth date and movies. Keep it private.
To remove a project, close the app and copy out any finished videos you
want to keep before deleting that project's folder. Put only the exported
MP4 in a shared folder if you intend to share the video.

The scan reads JPEG, PNG, WebP, HEIC/HEIF, AVIF, BMP and TIFF where the
decoder supports them. Only the first frame is used. Exact file copies
are skipped. Download full-resolution originals from any online-only
storage before starting.

The video uses the original date recorded by the camera in the EXIF
DateTimeOriginal field. You can correct a camera date in the review.
When the original capture date is absent, the app waits for you to
confirm a date. The buttons show valid dates found in EXIF, XMP, IPTC,
GPS (UTC), file and folder names, and file creation and modification
timestamps when available. File dates use your PC's local time. A copy,
edit or download can change them. Choose one only if it matches the
day the picture was taken. The selected day and its source are saved
in choices.json. Original metadata stays unchanged. Automatic exports
skip unconfirmed images. Same-day photos are ordered by filename.

The output is a silent H.264 MP4 at 30 frames per second, 1080 x 1080 or
1080 x 1920. Eye alignment keeps the eyes level, at the same position and
spacing. Face landmarks guide a local warp of each photo towards the next
as the images dissolve. Large pose differences use a fade. Missing edges
are filled with softened colour. Morphing is a visual interpolation of
the photographs. Intermediate frames are artistic approximations.

Repeat runs from Command Prompt
--------------------------------

Open Command Prompt in the extracted program folder. Replace the sample
path with your own. You can also drag a folder onto GrowingUp.exe.

    GrowingUp.exe "D:\Family photos"
    GrowingUp.exe --auto "D:\Family photos"
    GrowingUp.exe --threads 3 "D:\Family photos"
    GrowingUp.exe --rescan "D:\Family photos"
    GrowingUp.exe --manual "D:\Family photos"

--auto renders immediately using saved choices and settings, including
automatic picks from assigned group photos. Use the review when adding
new photos so that you can check faces and dates.

--threads sets the number of parallel scan workers for this run. The
default uses 2 to 4 workers according to your CPU, limited by how many
photos need analysis. Try --threads 2 if large photos use too much
memory, or --threads 1 to run the scan sequentially.

--rescan forces a full scan. Use it to retry earlier read errors, rebuild
missing thumbnails or detect changes that preserved file size and time.
Review your face choices after a forced scan. Changed image contents can
reset that photo's choices. A forced scan clears the matching references
and scores, since the detector can change the ordering of faces.

--manual skips new detections and keeps cached results. Put --manual
on the command line to skip the detector model download. The Python packages
are still required. Mark both eyes on each new picture in the review.

Troubleshooting
---------------

• If setup fails, check that downloads from PyPI and GitHub are allowed
  and your PC is online. The private setup will retry on the next launch.
  Keep the old working setup intact. If needed, return to Start.cmd.
  For an exact rollback, close both versions, preserve the current
  choices.json separately, then copy choices.before-growingup-win.json
  to choices.json in the affected project. Only do this if you want to
  discard the changes made since the upgrade.
• If a model download fails, put the model in the data location shown
  above, next to the Projects directory, with its original file name.
  Google face detector and landmark model
  https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
  OpenCV face recognition
  https://huggingface.co/opencv/face_recognition_sface/resolve/main/face_recognition_sface_2021dec.onnx
  SFace SHA-256
  0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79
• If the browser does not open automatically, copy the complete local
  address from the command window into Edge or Chrome on the same PC.
  A new address is created each time. Opening review.html directly
  cannot load a project.
• If every picture falls in the same month, choose All eligible photos
  or pin more than one. Inspect scan-log.txt for unreadable pictures.
  If names or dates change, exit and reopen the project.
• For a repeat setup check after installation, run this command.
    GrowingUp.exe --check
  To load SFace and verify its output on a blank test image, run
    GrowingUp.exe --check-match

Technical references
--------------------

Google MediaPipe Face Landmarker
https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/python
https://pypi.org/project/mediapipe/0.10.33/

HEIC and HEIF decoding
https://pypi.org/project/pillow-heif/

FFmpeg for Windows
https://pypi.org/project/imageio-ffmpeg/0.6.0/

SFace model and setup tool
https://huggingface.co/opencv/face_recognition_sface
https://pypi.org/project/uv/0.8.22/

The installed packages and models have their own licences. This preview
is unsigned. It combines a native engine and the existing Python media
code. The standard source build uses rustc. The preview was cross-built
using a C host and a C translation of the Rust engine. Windows launch
and actual model inference have not been verified on a Windows device.
