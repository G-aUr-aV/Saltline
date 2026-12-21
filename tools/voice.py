"""Render the original Saltline script using local Kokoro ONNX weights. No network access."""

from pathlib import Path
import json, sys
import numpy as np
import onnxruntime as ort
import lameenc
from phonemizer.backend import EspeakBackend

root = Path(__file__).resolve().parent.parent
weights = Path(sys.argv[1])
vocab = json.loads((weights / "tokenizer.json").read_text())["model"]["vocab"]
sessions = ort.SessionOptions()
sessions.intra_op_num_threads = 4
sessions.inter_op_num_threads = 1
s = ort.InferenceSession(str(weights / "model_quantized.onnx"), sessions)
profiles = ["bf_emma", "af_heart", "bm_george", "am_michael"]
styles = [
    np.fromfile(weights / (name + ".bin"), np.float32).reshape(-1, 256)
    for name in profiles
]
engines = {
    lang: EspeakBackend(lang, preserve_punctuation=True, with_stress=True)
    for lang in ["en-us", "en-gb"]
}
script = json.loads((root / "src/dialogue.json").read_text())
for key, (who, line) in script.items():
    if len(sys.argv) > 2 and key not in sys.argv[2:]:
        continue
    text = (
        line.replace("Rao", "Rau")
        .replace("Mina", "Meena")
        .replace("Noor", "Noor")
        .replace("Min?", "Minn?")
    )
    ph = engines["en-gb" if who in (0, 2) else "en-us"].phonemize([text])[0].strip()
    for a, b in [
        ("aɪ", "I"),
        ("aʊ", "W"),
        ("eɪ", "A"),
        ("ɔɪ", "Y"),
        ("oʊ", "O"),
        ("əʊ", "Q"),
        ("tʃ", "ʧ"),
        ("dʒ", "ʤ"),
        ("ɝ", "ɜɹ"),
        ("ɚ", "əɹ"),
        ("ɬ", "l"),
        ("ɐ", "ə"),
        ("r", "ɹ"),
        ("x", "k"),
        ("ˌ", "ˌ"),
    ]:
        ph = ph.replace(a, b)
    ids = [vocab[ch] for ch in ph if ch in vocab]
    signal = s.run(
        None,
        {
            "input_ids": np.array([[0, *ids, 0]], np.int64),
            "style": styles[who][[len(ids) - 1]],
            "speed": np.array([[1.12, 1.08, 1.11, 1.06][who]], np.float32),
        },
    )[0].flatten()
    signal = signal[: np.where(np.abs(signal) > 0.008)[0][-1] + 1800]
    audio = np.tanh(signal * 2.0) * 0.87
    enc = lameenc.Encoder()
    enc.set_bit_rate(64)
    enc.set_in_sample_rate(24000)
    enc.set_channels(1)
    enc.set_quality(2)
    out = enc.encode((audio * 32767).astype(np.int16).tobytes()) + enc.flush()
    (root / "assets/radio" / f"{key}.mp3").write_bytes(out)
    print(key, round(len(audio) / 24000, 2), ph, flush=True)
