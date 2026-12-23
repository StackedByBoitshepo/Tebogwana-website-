"""Makes the music and the small sounds for the staff portal video.

Everything is worked out here from sine waves, so there is nothing to license.
120 beats a minute: one beat is 15 frames, and every scene starts on a beat.
Run from the video folder:  python scripts/make_audio.py
"""
import wave
from pathlib import Path

import numpy as np

SR = 44100
BEAT = 0.5
SECONDS = 87
OUT = Path("public/audio")
rng = np.random.default_rng(4)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def save(name, sig, peak):
    sig = np.asarray(sig, dtype=float)
    if sig.ndim == 1:
        sig = np.column_stack([sig, sig])
    sig = sig / np.max(np.abs(sig)) * peak
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((sig * 32767).astype(np.int16).tobytes())


def mallet(freq, dur=0.9, decay=0.28):
    """A soft wooden bar: a plain tone with a quick, bright knock on top."""
    t = np.arange(int(dur * SR)) / SR
    body = np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    knock = 0.22 * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / 0.05)
    return (body + knock) * np.minimum(1, t / 0.004)


def pad(freqs, dur):
    t = np.arange(int(dur * SR)) / SR
    s = sum(
        np.sin(2 * np.pi * f * d * t + p) * g
        for f in freqs
        for d, p, g in ((0.998, 0, 1), (1.002, 1, 1), (2.001, 2, 0.18))
    )
    shape = np.minimum(1, t / 0.7) * np.minimum(1, (dur - t) / 0.7)
    return s * np.clip(shape, 0, 1) / len(freqs)


def bass(freq, dur=0.8):
    t = np.arange(int(dur * SR)) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)
    return s * np.minimum(1, t / 0.01) * np.exp(-t / 0.35)


def thump():
    t = np.arange(int(0.3 * SR)) / SR
    f = 48 + 60 * np.exp(-t * 35)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)


def shaker():
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    s = np.diff(rng.standard_normal(n + 1))
    return s * np.minimum(1, t / 0.02) * np.exp(-t / 0.022)


mix = np.zeros((SR * SECONDS, 2))


def place(sig, at, gain, pan=0.0):
    i = int(at * SR)
    sig = sig[: max(0, len(mix) - i)] * gain
    mix[i : i + len(sig), 0] += sig * (1 - max(pan, 0))
    mix[i : i + len(sig), 1] += sig * (1 + min(pan, 0))


# F, C, A minor and G, each with a gentle extra note. One bar is two seconds.
chords = [
    ([53, 57, 60, 64], 41),
    ([52, 55, 60, 62], 36),
    ([52, 57, 60, 67], 45),
    ([50, 55, 59, 62], 43),
]
steps = [0, 2, 1, 3, 2, 1, 3, 2]
bars = SECONDS // 2
for bar in range(bars):
    t0 = bar * 2.0
    notes, low = chords[bar % 4]
    ending = bar >= bars - 2
    if ending:
        notes, low = [52, 55, 60, 64], 36
    place(pad([hz(n) for n in notes], 2.7), t0, 0.20)
    if ending:
        for k, n in enumerate([60, 64, 67, 72]):
            place(mallet(hz(n), 2, 0.7), t0 + k * BEAT / 2, 0.16, 0.3 - k * 0.2)
        continue
    # The steps are quiet and even. What the portal does is a little brighter.
    bright = 21 <= bar < 36
    for k, step in enumerate(steps):
        lift = 12 if not bright or k % 2 else 24
        soft = 0.75 if k % 2 else 1
        swell = rng.uniform(0.85, 1.05)
        place(mallet(hz(notes[step] + lift)), t0 + k * BEAT / 2, 0.15 * soft * swell, 0.35 if k % 2 else -0.35)
    if bar >= 2:
        place(bass(hz(low)), t0, 0.26)
        place(bass(hz(low)), t0 + 3 * BEAT / 2, 0.15)
        place(bass(hz(low + 7)), t0 + 2 * BEAT, 0.17)
        place(thump(), t0, 0.34)
        place(thump(), t0 + 2 * BEAT, 0.28)
        for k in range(8):
            place(shaker(), t0 + k * BEAT / 2, 0.05 if k % 2 else 0.028, 0.25)

# A short echo gives the notes some room.
wet = mix.copy()
for delay, gain in ((0.11, 0.20), (0.19, 0.14), (0.31, 0.09)):
    d = int(delay * SR)
    wet[d:, 0] += mix[:-d, 1] * gain
    wet[d:, 1] += mix[:-d, 0] * gain
fade = np.ones(len(wet))
fade[-int(2.5 * SR) :] = np.linspace(1, 0, int(2.5 * SR)) ** 1.5
save("music.wav", wet * fade[:, None], 0.5)

t = np.arange(int(0.12 * SR)) / SR
save("tap.wav", np.sin(2 * np.pi * (520 + 500 * np.exp(-t * 60)) * t) * np.exp(-t / 0.025), 0.5)
t = np.arange(int(0.04 * SR)) / SR
save("key.wav", (rng.standard_normal(len(t)) * 0.5 + np.sin(2 * np.pi * 1900 * t)) * np.exp(-t / 0.005), 0.35)
ding = np.zeros(int(1.1 * SR))
for at, n in ((0, 76), (0.13, 81)):
    s = mallet(hz(n), 0.95, 0.3)
    ding[int(at * SR) : int(at * SR) + len(s)] += s
save("ding.wav", ding, 0.5)
done = np.zeros(int(1.5 * SR))
for at, n in ((0, 72), (0.1, 76), (0.2, 79), (0.32, 84)):
    s = mallet(hz(n), 1.1, 0.35)
    done[int(at * SR) : int(at * SR) + len(s)] += s
save("done.wav", done, 0.5)
n = int(0.42 * SR)
t = np.arange(n) / SR
air = np.convolve(rng.standard_normal(n), np.ones(24) / 24, "same")
save("turn.wav", air * np.sin(np.pi * t / 0.42) ** 2, 0.4)
print("made", sorted(p.name for p in OUT.glob("*.wav")))
