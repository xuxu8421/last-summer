## Story assets

The three illustrations were generated for this fictional story. The English dialogue was synthesized locally with [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) by Kyutai, using synthetic reference voices created with Qwen3-TTS Voice Design and Kokoro. The recordings contain character lines only. The voice references and generation models are not distributed.

## Optional native speech input

The macOS target uses separately installed components. The browser build requires none of them.

- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) by k2-fsa, Apache 2.0. Tested using the C API for 2.0.2.
- [ONNX Runtime](https://github.com/microsoft/onnxruntime) by Microsoft, MIT.
- [SenseVoiceSmall](https://huggingface.co/FunAudioLLM/SenseVoiceSmall) by Alibaba Group, FunAudioLLM, under its [model license](https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE). This build uses the [quantized sherpa-onnx release](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models). Tested model SHA-256 is `c71f0ce00bec95b07744e116345e33d8cbbe08cef896382cf907bf4b51a2cd51`.

The build script assembles a local app for development. Before distributing any native binaries, review the upstream licenses and include their notices. No third-party model or native library is included in this source tree.
