# Last Summer · 副驾

Leo asks you to ride with Tess tomorrow so he can ask June out. Then June saves you the front seat.

A short, branching conversation game set on the night before a ferry ride. What you promise, who you tell and whether you change your mind lead to eight different endings. The dialogue is in English, with Chinese narration and optional translations.

**[Download the playable HTML](https://github.com/xuxu8421/last-summer/releases/latest/download/Last-Summer.html)** · Open the file in a desktop browser. No account or server required.

![June picks up a conversation you thought she'd forgotten, with three possible replies.](docs/scene.jpg)

## Play

Use **1–4** to choose a reply, **R** to replay the line or **T** to type your own. The game suggests the closest scripted response and waits for confirmation. Try the same conversation again after talking to Tess.

The browser version supports typing and system dictation. The optional Mac app transcribes speech locally. Both use the same story and rule-based matching. There is no chat API or generated dialogue at runtime.

## Build and test

Run these commands in the repository root. The build uses only the Python 3 standard library. The route tests use Node.js 22 or newer.

```sh
python3 build.py
node tests/story.mjs
```

Open `dist/index.html`. The build embeds art, text and the recorded lines in one file. The test walks the reachable story states, checks dialogue references and exercises the matching rules.

| File | What to change |
| --- | --- |
| [story.js](story.js) | Scenes, choices, promises, consequences and reply matching |
| [dialog.txt](dialog.txt) | Speaker, English line and Chinese subtitle, keyed by audio ID |
| [game.js](game.js) | Rendering, sound, input, transcript and rewind |
| [Mac/](Mac/) | WebKit host, microphone handling and local recognition |

## Optional Mac app

Tested on Apple silicon. Building the native host requires Xcode Command Line Tools, a sherpa-onnx C API SDK and a compatible SenseVoiceSmall model. See [dependency notes](THIRD_PARTY.md) for sources and versions.

```sh
export SHERPA_ROOT=/path/to/sherpa-onnx
export SENSEVOICE_DIR=/path/to/sensevoice
bash build-mac.sh
open "dist/Last Summer.app"
```

The SDK must contain `include/sherpa-onnx/c-api/c-api.h` and the two libraries `lib/libsherpa-onnx-c-api.dylib` and `lib/libonnxruntime.dylib` with relocatable install names. The model directory must contain `tokens.txt` and `model.int8.onnx`. The script signs the app locally for development.

Press Space to start and finish a spoken reply. The Mac app uses a temporary recording for recognition and removes it after reading it into memory. An interrupted run can leave a temporary file behind.

## Credits and license

The original source code is [MIT licensed](LICENSE). The story, illustrations and synthesized performances are included to play and build this game. They are outside the code license. See [art and audio credits](THIRD_PARTY.md).
