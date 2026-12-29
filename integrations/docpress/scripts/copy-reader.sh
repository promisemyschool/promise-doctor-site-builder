#!/bin/sh
# Copies the prescription photo reader (55 MB) from a DocRev checkout, where `npm run ocr:sync` makes it,
# into apps/api/models/ocr. Usage: scripts/copy-reader.sh /path/to/DocRev
set -eu
from="${1:?Give the path of the DocRev folder}/public/ocr/v1"
dir="$(dirname "$0")/../apps/api/models/ocr"
mkdir -p "$dir"
for f in worker.js ort-wasm-simd-threaded.mjs ort-wasm-simd-threaded.wasm PP-OCRv6_small_det_onnx_infer.tar PP-OCRv6_small_rec_onnx_infer.tar; do cp "$from/$f" "$dir/$f"; done
