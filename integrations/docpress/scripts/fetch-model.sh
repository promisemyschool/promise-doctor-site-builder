#!/bin/sh
# Downloads the free Bengali speech model (about 87 MB) into apps/api/models/bn.
set -eu
dir="${1:-$(dirname "$0")/../apps/api/models/bn}"
name=sherpa-onnx-streaming-zipformer-bn-vosk-2026-02-09
mkdir -p "$dir"
curl -fsSL "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$name.tar.bz2" |
  tar -xjf - -C "$dir" --strip-components=1 "$name/encoder.onnx" "$name/decoder.onnx" "$name/joiner.onnx" "$name/tokens.txt"
