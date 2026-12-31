# Components and downloads

Growing Up uses a Rust launcher and numeric core in the standard Windows build. The preview also provides an offline cross-build route described in [BUILD.md](BUILD.md). The JavaScript application runs privately on the same computer as the photos. Python is not used.

## Runtime dependencies

The first-run installer in [native/first_run.ps1](native/first_run.ps1) downloads the [Node.js 24.14.0 Windows x64 distribution](https://nodejs.org/en/blog/release/v24.14.0) and checks its SHA-256 digest. npm installs the dependencies in [package.json](package.json) under the current user's profile. Package installation scripts are disabled. The build uses packaged binaries for Windows x64. No system PATH changes are needed.

| Library | Role |
| --- | --- |
| [Sharp](https://sharp.pixelplumbing.com/) and libvips | Image decoding, resizing and thumbnails |
| [Canvas](https://www.npmjs.com/package/@napi-rs/canvas) | Face alignment, drawing and captions |
| [heic-decode](https://www.npmjs.com/package/heic-decode) and [bmp-js](https://www.npmjs.com/package/bmp-js) | Additional image formats |
| [exifr](https://www.npmjs.com/package/exifr) | Photo metadata and capture dates |
| [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) | Face landmarks in browser workers |
| [ONNX Runtime Node](https://onnxruntime.ai/docs/get-started/with-javascript/node.html) | Local CPU inference for the optional SFace model |
| [Koffi](https://koffi.dev/) | Native calculation library adapter |
| [FFmpeg Windows x64](https://www.npmjs.com/package/@ffmpeg-installer/win32-x64) | H.264 and AAC encoding in a separate FFmpeg process |

The runtime package versions are pinned directly in the manifest. Transitive packages are resolved at first installation. Review each package's distributed licence and notices before redistributing it. The FFmpeg package uses an older Windows build. Its executable is downloaded at setup and is not included in the source tree or bootstrap EXE.

## Face models

- [Google MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) is used on automatic scans. [Download face_landmarker.task](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task).
- [OpenCV SFace](https://huggingface.co/opencv/face_recognition_sface) is downloaded on request for local person matching. The app verifies the SHA-256 digest of the [ONNX model](https://huggingface.co/opencv/face_recognition_sface/resolve/main/face_recognition_sface_2021dec.onnx) against 0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79.

For a manual model download, keep the original filename and place it in the GrowingUp directory under local app data. Models are separate downloads and retain their upstream terms.

## Audio

The five instrumental loops were generated with OpenAI Sound for Growing Up. They were edited for repetition, level matched and converted to stereo PCM at 32 kHz. The included WAV files are the editable audio assets for this project. See their [CC0 dedication](app/music/LICENSE.txt).
