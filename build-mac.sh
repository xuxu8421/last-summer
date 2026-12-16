#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
: "${SHERPA_ROOT:?Set SHERPA_ROOT to an installed sherpa-onnx SDK (include and lib)}"
: "${SENSEVOICE_DIR:?Set SENSEVOICE_DIR to the directory with model.int8.onnx and tokens.txt}"
python3 build.py
app="$PWD/dist/Last Summer.app"
A="$app/Contents"
mkdir -p "$A"/{Resources,Frameworks,MacOS}
cp dist/index.html "$A/Resources/play.html"
cp Mac/Info.plist "$A/"
cp "$SENSEVOICE_DIR"/{model.int8.onnx,tokens.txt} "$A/Resources/"
cp -L "$SHERPA_ROOT"/lib/{libonnxruntime,libsherpa-onnx-c-api}.dylib "$A/Frameworks/"
cp THIRD_PARTY.md "$A/Resources/"
export CLANG_MODULE_CACHE_PATH="$PWD/dist/clang-cache"
clang++ -mmacosx-version-min=13.0 -std=c++17 -O2 -fobjc-arc -fblocks -Wno-deprecated-declarations \
  -I"$SHERPA_ROOT/include" -L"$A/Frameworks" -lsherpa-onnx-c-api \
  -Wl,-rpath,@executable_path/../Frameworks -framework Cocoa -framework AVFoundation \
  -framework WebKit Mac/App.mm -o "$A/MacOS/LastSummer"
codesign -fs - "$app"
codesign --verify --deep --strict "$app"
