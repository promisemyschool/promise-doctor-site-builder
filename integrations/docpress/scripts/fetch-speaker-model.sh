#!/bin/sh
# Downloads the model that tells the doctor's voice from the patient's (28 MB) into apps/api/models/speaker.
set -eu
dir="${1:-$(dirname "$0")/../apps/api/models/speaker}"
sum=53cab20ba8f2eb2f6e2d89ecc18e88ef3222169b61b4419cbc13666744a4574b
mkdir -p "$dir"
curl -fsSL -o "$dir/model.onnx.part" "https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx"
got=$( (sha256sum "$dir/model.onnx.part" 2>/dev/null || shasum -a 256 "$dir/model.onnx.part") | cut -d' ' -f1)
[ "$got" = "$sum" ] || { echo "The download does not match its checksum" >&2; rm -f "$dir/model.onnx.part"; exit 1; }
mv "$dir/model.onnx.part" "$dir/model.onnx"
