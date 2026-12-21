"""Encode the staged in-engine preview. Requires PyAV 19 and NumPy."""

from fractions import Fraction
from pathlib import Path
import json
import sys

import av
import numpy as np


def encode(rushes, destination):
    plan = json.loads((rushes / "shots.json").read_text())
    rate, fps = 48_000, plan["fps"]
    step = rate // fps
    assert rate % fps == 0
    out = av.open(str(destination), "w", options={"movflags": "+faststart"})
    video = out.add_stream("libx264", rate=fps)
    video.cctx.width, video.cctx.height = 1280, 720
    video.cctx.pix_fmt = "yuv420p"
    video.cctx.options = {"preset": "fast", "crf": "20", "threads": "5"}
    track = out.add_stream("aac", rate=rate)
    track.cctx.layout = "stereo"
    track.cctx.bit_rate = 176_000
    count = 0
    jpeg = av.CodecContext.create("mjpeg", "r")
    for name, duration, *_ in plan["shots"]:
        folder = rushes / name
        # Match Math.round from capture.cjs for positive half frames.
        total = int(duration * fps + 0.5)
        pcm = np.fromfile(folder / "audio.f32", dtype="<f4").reshape(2, total * step)
        assert np.isfinite(pcm).all()
        n = round(0.026 * rate)
        pcm[:, :n] *= np.linspace(0, 1, n)
        n = round((0.6 if name == "title" else 0.17) * rate)
        pcm[:, -n:] *= np.linspace(1, 0, n)
        print(
            name,
            total,
            round(np.max(abs(pcm)), 3),
            round(np.mean(pcm**2) ** 0.5, 3),
            flush=True,
        )
        for i in range(total):
            raw = (folder / f"{i}.jpg").read_bytes()
            v = jpeg.decode(av.Packet(raw))[0]
            assert v.width == 1280 and v.height == 720
            v = v.reformat(width=1280, height=720, format="yuv420p")
            v.pict_type = av.video.frame.PictureType.NONE
            v.pts, v.time_base = count, Fraction(1, fps)
            for packet in video.encode(v):
                out.mux(packet)
            block = pcm[:, i * step : (i + 1) * step].copy()
            a = av.AudioFrame.from_ndarray(block, format="fltp", layout="stereo")
            a.pts = count * step
            a.sample_rate, a.time_base = rate, Fraction(1, rate)
            for packet in track.encode(a):
                out.mux(packet)
            count += 1
    for stream in [video, track]:
        for packet in stream.encode():
            out.mux(packet)
    out.close()
    with av.open(str(destination)) as movie:
        assert movie.streams.video[0].frames == count
        assert movie.streams.audio[0].duration >= count * step - 1024
    print("Frames", count, "duration", count / fps)


if __name__ == "__main__":
    encode(Path(sys.argv[1]), Path(sys.argv[2]))
