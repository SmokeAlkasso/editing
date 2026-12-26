#!/usr/bin/env bash
# One-time setup for the optional helpers: Whisper (caption timing) and face/eye detection (clip choice + 9:16 framing).
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p .ai/models
[ -x .ai/venv/bin/python ] || python3 -m venv .ai/venv
.ai/venv/bin/pip install -q --disable-pip-version-check faster-whisper onnxruntime onnx pillow numpy
get() { [ -s ".ai/models/$1" ] || { curl -sfL --retry 3 -o ".ai/models/$1.part" "$2" && mv ".ai/models/$1.part" ".ai/models/$1"; }; }
H=https://huggingface.co
get anime_face.onnx $H/deepghs/anime_face_detection/resolve/main/face_detect_v1.4_s/model.onnx &
get anime_eye.onnx $H/deepghs/anime_eye_detection/resolve/main/eye_detect_v0.7_s/model.onnx &
get real_face.onnx $H/deepghs/real_face_detection/resolve/main/face_detect_v0_s_yv11/model.onnx &
get realesr-animevideov3.pth https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-animevideov3.pth &
get rife425lite.onnx $H/t9749/rife-4.25-lite-onnx/resolve/main/rife_v425lite.onnx &
get isnetis.onnx $H/skytnt/anime-seg/resolve/main/isnetis.onnx &
W=${WHISPER_MODEL:-medium}; mkdir -p ".ai/models/whisper-$W"
for f in config.json tokenizer.json vocabulary.txt model.bin; do get "whisper-$W/$f" "$H/Systran/faster-whisper-$W/resolve/main/$f" & done
wait; .ai/venv/bin/python ai/build_upscaler.py; ls -la .ai/models .ai/models/whisper-$W | awk 'NF>8{print $5,$9}'
