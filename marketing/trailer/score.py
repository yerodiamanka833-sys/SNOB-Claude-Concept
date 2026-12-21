"""
SNOB trailer score — synthesised from scratch with numpy (no samples, no services).

120 BPM, A minor. One beat = 0.5 s = 15 video frames at 30 fps. Every hit sits on the
cue sheet in DIRECTOR.md; picture is cut to this grid, not the other way round.

    python3 marketing/trailer/score.py  ->  marketing/trailer/build/score.wav
"""

from __future__ import annotations

import os
import wave

import numpy as np

SR = 48_000
DUR = 32.0
N = int(SR * DUR)
BEAT = 0.5
RNG = np.random.default_rng(20261221)
OUT = os.path.join(os.path.dirname(__file__), "build", "score.wav")


# ── primitives ──────────────────────────────────────────────────────────────
def t_axis(d: float) -> np.ndarray:
    return np.arange(int(SR * d)) / SR


def noise(d: float) -> np.ndarray:
    return RNG.standard_normal(int(SR * d))


def resp_lp(f, fc, order=2):
    return 1.0 / np.sqrt(1.0 + (np.maximum(f, 1e-9) / fc) ** (2 * order))


def resp_hp(f, fc, order=2):
    r = (np.maximum(f, 1e-9) / fc) ** order
    return r / np.sqrt(1.0 + r * r)


def filt(x: np.ndarray, lp: float | None = None, hp: float | None = None, order=2) -> np.ndarray:
    n = int(2 ** np.ceil(np.log2(len(x) + 1)))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    if lp:
        X *= resp_lp(f, lp, order)
    if hp:
        X *= resp_hp(f, hp, order)
    return np.fft.irfft(X, n)[: len(x)]


def tv_filter(x: np.ndarray, fc_at, kind="lp", order=2, n=2048) -> np.ndarray:
    """Time-varying zero-phase filter by windowed overlap-add."""
    hop = n // 2
    win = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / n)  # periodic Hann, sums to 1 at 50 %
    pad = np.concatenate([np.zeros(hop), x, np.zeros(n)])
    y = np.zeros_like(pad)
    f = np.fft.rfftfreq(n, 1 / SR)
    for i in range(0, len(pad) - n, hop):
        X = np.fft.rfft(pad[i : i + n] * win)
        fc = fc_at((i - hop + n / 2) / SR)
        X *= resp_lp(f, fc, order) if kind == "lp" else resp_hp(f, fc, order)
        y[i : i + n] += np.fft.irfft(X, n)
    return y[hop : hop + len(x)]


def adsr(n: int, a=0.004, d=0.08, s=0.7, r=0.03) -> np.ndarray:
    t = np.arange(n) / SR
    dur = n / SR
    e = np.where(t < a, t / a, s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    rel = np.clip((dur - t) / r, 0, 1)
    return e * rel


def saw(freq: float, d: float, detune_cents=0.0) -> np.ndarray:
    f = freq * 2 ** (detune_cents / 1200)
    ph = (t_axis(d) * f + RNG.random()) % 1.0
    return 2 * ph - 1


def sat(x, drive=1.0):
    return np.tanh(x * drive) / np.tanh(drive)


def note(name: str) -> float:
    names = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3, "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    pitch, octave = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((names[pitch] + 12 * (octave - 4)) / 12)


# ── instruments ─────────────────────────────────────────────────────────────
def kick(punch=1.0) -> np.ndarray:
    t = t_axis(0.5)
    f = 44 + (155 - 44) * np.exp(-t / 0.032)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.17)
    click = filt(noise(0.5), hp=2500) * np.exp(-t / 0.0025) * 0.35
    att = np.clip(t / 0.0015, 0, 1)
    return sat((body + click) * att * punch, 1.6)


def impact(freq=55.0, d=2.2, weight=1.0) -> np.ndarray:
    """Trailer hit: pitched sub drop + low boom + air."""
    t = t_axis(d)
    f = freq * (1 + 0.9 * np.exp(-t / 0.05))
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.75)
    boom = filt(noise(d), lp=220) * np.exp(-t / 0.22) * 2.2
    air = filt(noise(d), hp=3500) * np.exp(-t / 0.09) * 0.25
    return sat((sub + boom + air) * weight, 2.0)


def crash(d=1.8) -> np.ndarray:
    t = t_axis(d)
    return filt(noise(d), hp=5000) * np.exp(-t / 0.55) * 0.28


def clap() -> np.ndarray:
    d = 0.35
    t = t_axis(d)
    n = filt(noise(d), lp=5200, hp=950)
    env = np.zeros_like(t)
    for k, off in enumerate((0.0, 0.009, 0.018, 0.026)):
        tt = t - off
        tau = 0.006 if k < 3 else 0.11
        env += np.where(tt >= 0, np.exp(-np.maximum(tt, 0) / tau), 0)
    return n * env * 0.55


def hat(open_=False, amp=1.0) -> np.ndarray:
    d = 0.4 if open_ else 0.08
    t = t_axis(d)
    return filt(noise(d), hp=7200) * np.exp(-t / (0.22 if open_ else 0.028)) * 0.32 * amp


def snare(amp=1.0) -> np.ndarray:
    d = 0.25
    t = t_axis(d)
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.06) * 0.6
    sn = filt(noise(d), lp=8000, hp=1200) * np.exp(-t / 0.1)
    return (body + sn) * 0.5 * amp


def bass(freq: float, d: float) -> np.ndarray:
    raw = saw(freq, d) + 0.5 * saw(freq, d, 6)
    bright = filt(raw, lp=1100)
    dark = filt(raw, lp=260)
    t = t_axis(d)
    k = np.exp(-t / 0.07)
    tone = bright * k + dark * (1 - k)
    sub = np.sin(2 * np.pi * freq * t)
    return (tone * 0.55 + sub * 0.7) * adsr(len(t), d=0.12, s=0.65, r=0.02)


def pluck(freq: float, d=0.28) -> np.ndarray:
    raw = saw(freq, d) + saw(freq, d, 9) + 0.6 * np.sign(np.sin(2 * np.pi * freq * t_axis(d)))
    bright = filt(raw, lp=5200)
    dark = filt(raw, lp=700)
    t = t_axis(d)
    k = np.exp(-t / 0.05)
    return (bright * k + dark * (1 - k)) * np.exp(-t / 0.14) * adsr(len(t), a=0.002, d=1, s=1, r=0.02) * 0.16


def stab(freqs, d=0.32) -> np.ndarray:
    t = t_axis(d)
    x = sum(saw(f, d, c) for f in freqs for c in (-8, 0, 8))
    return filt(x, lp=2600, hp=180) * np.exp(-t / 0.13) * adsr(len(t), a=0.003, d=1, s=1, r=0.03) * 0.07


def pad(freqs, d: float, lp=1100) -> np.ndarray:
    x = sum(saw(f, d, c) for f in freqs for c in (-11, -3, 4, 12))
    t = t_axis(d)
    env = np.clip(t / 0.6, 0, 1) * np.clip((d - t) / 1.2, 0, 1)
    return filt(x, lp=lp, hp=120) * env * 0.035


def riser(d: float) -> np.ndarray:
    t = t_axis(d)
    n = tv_filter(noise(d), lambda s: 300 * (40 ** np.clip(s / d, 0, 1)))
    sweep = np.sin(2 * np.pi * np.cumsum(220 * (6 ** (t / d))) / SR) * 0.25
    return (n * 0.5 + sweep) * (t / d) ** 2.2


def reverse_swell(d: float) -> np.ndarray:
    t = t_axis(d)
    return filt(noise(d), hp=2500) * (t / d) ** 3 * 0.45


def whoosh(d=0.32, amp=1.0) -> np.ndarray:
    t = t_axis(d)
    centre = lambda s: 700 + 3800 * np.sin(np.pi * np.clip(s / d, 0, 1))  # noqa: E731
    n = tv_filter(noise(d), centre, n=512)
    return n * np.sin(np.pi * t / d) ** 2 * 0.55 * amp


def stamp(weight=1.0) -> np.ndarray:
    d = 0.5
    t = t_axis(d)
    thud = np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-t / 0.02)) / SR) * np.exp(-t / 0.1)
    slap = filt(noise(d), lp=6500, hp=1400) * np.exp(-t / 0.035) * 0.7
    return sat((thud + slap) * weight, 1.5) * 0.9


def shutter() -> np.ndarray:
    d = 0.16
    t = t_axis(d)
    clicks = sum(np.where(t >= o, np.exp(-np.maximum(t - o, 0) / 0.0018), 0) for o in (0.0, 0.065))
    return filt(noise(d), hp=2800) * (clicks + 0.08 * (t < 0.065)) * 0.7


def tick(freq=2300.0, amp=1.0) -> np.ndarray:
    d = 0.05
    t = t_axis(d)
    return (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.008) + filt(noise(d), hp=3000) * np.exp(-t / 0.002) * 0.3) * 0.32 * amp


def zip_(d: float) -> np.ndarray:
    t = t_axis(d)
    n = tv_filter(noise(d), lambda s: 900 + 2600 * np.clip(s / d, 0, 1), n=512)
    return n * np.sin(np.pi * t / d) * 0.22


def bell(freqs, d=3.2, amp=1.0) -> np.ndarray:
    t = t_axis(d)
    out = np.zeros_like(t)
    for f in freqs:
        idx = 2.2 * np.exp(-t / 0.5)
        out += np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t / 1.1)
    return out / len(freqs) * 0.32 * amp


# ── mixing ──────────────────────────────────────────────────────────────────
class Bus:
    def __init__(self):
        self.x = np.zeros((2, N + SR * 4))

    def add(self, at: float, sig: np.ndarray, gain=1.0, pan=0.0):
        i = int(round(at * SR))
        if i >= self.x.shape[1]:
            return
        sig = sig[: self.x.shape[1] - i]
        a = (pan + 1) * np.pi / 4
        self.x[0, i : i + len(sig)] += sig * gain * np.cos(a)
        self.x[1, i : i + len(sig)] += sig * gain * np.sin(a)


drums, music, fx, verb_send = Bus(), Bus(), Bus(), Bus()
kicks: list[float] = []


def K(at, punch=1.0, gain=0.95):
    kicks.append(at)
    drums.add(at, kick(punch), gain)


def beats(a: float, b: float, step=BEAT):
    return np.arange(a, b - 1e-9, step)


# Chords per bar (A minor: i – VI – III – VII)
PROG = [
    ("A1", ["A3", "C4", "E4"], ["A4", "C5", "E5", "A5"]),
    ("F1", ["F3", "A3", "C4"], ["F4", "A4", "C5", "F5"]),
    ("C2", ["G3", "C4", "E4"], ["C5", "E5", "G5", "C6"]),
    ("G1", ["G3", "B3", "D4"], ["G4", "B4", "D5", "G5"]),
]

# ── 0–2 s · hook: muffled pulse under the headline ──────────────────────────
intro = Bus()
for b in beats(0, 2):
    intro.add(b, kick(0.8), 0.9)
    intro.add(b, bass(note("A1"), 0.22), 0.55)
    intro.add(b + 0.25, bass(note("A2"), 0.2), 0.35)
for b in beats(0, 2, 0.25):
    intro.add(b, hat(amp=0.6), 0.6, 0.25)
for ch in range(2):
    intro.x[ch] = tv_filter(intro.x[ch], lambda s: 260 * (5 ** np.clip(s / 2.0, 0, 1)) if s < 2.0 else 20000)
intro.x[:, int(2.0 * SR) :] = 0
fx.add(1.2, reverse_swell(0.8), 0.9)
fx.add(0.95, stamp(0.9), 0.9, -0.15)
fx.add(1.45, stamp(1.0), 1.0, 0.15)
verb_send.add(0.95, stamp(0.9), 0.25)
verb_send.add(1.45, stamp(1.0), 0.25)

# ── 2–23 s · groove ─────────────────────────────────────────────────────────
DROP = 2.0
fx.add(DROP, impact(note("A1"), 2.4, 1.0), 0.85)
fx.add(DROP, crash(2.2), 1.0)
verb_send.add(DROP, impact(note("A1"), 2.4), 0.35)

for bar in range(1, 12):  # bars 1..11 → 2.0 .. 24.0 (cut at 23)
    t0 = bar * 2.0
    root, chord, arp = PROG[(bar - 1) % 4]
    escal = bar >= 5
    for i, b in enumerate(beats(t0, t0 + 2)):
        if b >= 22.0:
            break
        K(b)
        if i in (1, 3):
            drums.add(b, clap(), 0.9)
            verb_send.add(b, clap(), 0.35)
    for b in beats(t0, t0 + 2, 0.25):
        if b >= 22.0:
            break
        off = abs((b - t0) % 0.5 - 0.25) < 1e-6
        drums.add(b, hat(amp=1.0 if off else 0.45), 0.7, 0.3)
        if escal and off:
            drums.add(b, hat(open_=True, amp=0.5), 0.5, -0.3)
    # bass: root, root, octave, root ... with a fifth to close the bar
    f = note(root)
    pattern = [1, 1, 2, 1, 1, 2, 1, 1.5]
    for k, mult in enumerate(pattern):
        b = t0 + k * 0.25
        if b >= 22.5:
            break
        music.add(b, bass(f * mult, 0.23), 0.6 if not escal else 0.7)
    # pluck arpeggio in eighths, up-down
    seq = arp + arp[-2:0:-1]
    for k in range(8):
        b = t0 + k * 0.25
        if b >= 22.5:
            break
        p = note(seq[k % len(seq)])
        pan = -0.35 if k % 2 else 0.35
        music.add(b, pluck(p), 0.9, pan)
        verb_send.add(b, pluck(p), 0.25)
    if escal:
        for b in (t0 + 0.75, t0 + 1.75):
            if b < 22.5:
                music.add(b, stab([note(n) for n in chord]), 1.0)
                verb_send.add(b, stab([note(n) for n in chord]), 0.3)

# premise foley
fx.add(5.0, shutter(), 0.9, 0.1)
for k, at in enumerate(np.linspace(5.3, 6.35, 12) ** 1.0):
    fx.add(float(at), tick(1800 + k * 60, 0.7), 0.8, 0.2)
fx.add(6.4, impact(note("A2"), 1.2, 0.45), 0.5)
fx.add(6.4, bell([note("A5"), note("E6")], 1.6, 0.8), 0.6)
verb_send.add(6.4, bell([note("A5"), note("E6")], 1.6), 0.3)
at = 6.5
while at < 7.6:
    fx.add(at, tick(3200 + RNG.random() * 900, 0.35 + RNG.random() * 0.25), 0.7, RNG.uniform(-0.2, 0.2))
    at += 0.035 + RNG.random() * 0.04
fx.add(8.5, stamp(1.0), 1.0, -0.1)
fx.add(9.0, stamp(1.15), 1.05, 0.1)
verb_send.add(9.0, stamp(1.15), 0.3)

# crowd
for at, pan in ((10.5, 0.4), (11.0, -0.4), (11.5, 0.4)):
    fx.add(at - 0.08, whoosh(0.34), 0.9, pan)
for at in np.linspace(10.2, 11.9, 16):
    fx.add(float(at), tick(2600, 0.5), 0.6, -0.2)

# robbed
fx.add(12.2, whoosh(0.25, 0.6), 0.6, 0.3)
fx.add(12.45, whoosh(0.25, 0.6), 0.6, 0.3)
fx.add(13.0, stamp(1.4), 1.2)
fx.add(13.0, impact(note("A1"), 2.0, 1.0), 0.8)
fx.add(13.0, crash(1.6), 0.8)
verb_send.add(13.0, stamp(1.4), 0.4)

# league climb
for k, at in enumerate(np.linspace(14.4, 15.3, 5)):
    fx.add(float(at), tick(1500 + 220 * k, 0.9), 0.85, 0.15)
fx.add(15.4, bell([note("E5"), note("A5")], 1.4, 0.7), 0.55)
fx.add(15.4, impact(note("E2"), 1.0, 0.35), 0.45)

# stats count-up
for at in np.linspace(16.2, 17.4, 14):
    fx.add(float(at), tick(2100, 0.45), 0.55, -0.15)

# critic reel: clicks that slow down, then a clunk
at, gap = 18.0, 0.03
while at < 19.45:
    fx.add(at, tick(1300, 0.6), 0.7)
    at += gap
    gap *= 1.11
fx.add(19.5, stamp(0.8), 0.8)

# jury: slider, lock, exit, slider, lock
fx.add(20.4, zip_(0.6), 0.8, 0.1)
fx.add(21.2, stamp(0.75), 0.75)
fx.add(21.2, tick(1600, 0.8), 0.6)
fx.add(21.26, tick(2400, 0.8), 0.6)
fx.add(21.45, whoosh(0.3, 0.7), 0.7, -0.4)
fx.add(21.9, zip_(0.5), 0.8, 0.1)
fx.add(22.6, stamp(0.8), 0.8)
fx.add(22.6, tick(1600, 0.8), 0.6)
fx.add(22.66, tick(2400, 0.8), 0.6)

# build: riser + snare roll 21–23
fx.add(21.0, riser(2.0), 1.1)
for a, b, step in ((21.0, 22.0, 0.25), (22.0, 22.5, 0.125), (22.5, 23.0, 0.0625)):
    for at in np.arange(a, b - 1e-9, step):
        drums.add(float(at), snare(0.35 + 0.65 * (at - 21.0) / 2.0), 0.7)

# ── 24–28 s · barrage ───────────────────────────────────────────────────────
for k, root in enumerate(("A1", "C2", "D2", "E2")):
    at = 24.0 + k
    K(at, 1.1, 1.0)
    fx.add(at, impact(note(root), 1.6, 1.15), 0.95)
    fx.add(at, crash(1.0), 0.8)
    drums.add(at, clap(), 0.8)
    verb_send.add(at, impact(note(root), 1.6), 0.4)
    drums.add(at + 0.5, clap(), 0.7)
    drums.add(at + 0.5, snare(0.8), 0.5)
    fx.add(at + 0.42, whoosh(0.16, 0.6), 0.6, 0.3 if k % 2 else -0.3)
    for h in np.arange(at + 0.25, at + 1.0, 0.25):
        drums.add(float(h), hat(amp=0.6), 0.5, 0.3)
music.add(24.0, pad([note("A2"), note("E3"), note("A3"), note("C4")], 4.0, lp=700), 1.0)

# ── 28–32 s · button ────────────────────────────────────────────────────────
K(28.0, 1.1, 1.0)
fx.add(28.0, impact(note("A1"), 3.5, 1.2), 1.0)
fx.add(28.0, crash(2.6), 0.9)
fx.add(28.0, bell([note("A4"), note("C5"), note("E5"), note("B5")], 4.0, 1.0), 0.9)
verb_send.add(28.0, bell([note("A4"), note("C5"), note("E5"), note("B5")], 4.0), 0.6)
verb_send.add(28.0, impact(note("A1"), 3.5), 0.4)
music.add(28.0, pad([note("A2"), note("E3"), note("B3"), note("C4"), note("E4")], 4.0, lp=1400), 1.2)
for at in (28.4, 28.9):
    fx.add(at, tick(2800, 0.5), 0.5)
fx.add(29.5, tick(1900, 0.9), 0.6)
fx.add(29.53, tick(2850, 0.9), 0.6)


# ── render ──────────────────────────────────────────────────────────────────
def reverb(x: np.ndarray, d=1.8) -> np.ndarray:
    t = t_axis(d)
    out = np.zeros_like(x)
    for ch in range(2):
        ir = noise(d) * np.exp(-t / 0.42)
        ir = tv_filter(ir, lambda s: 9000 * np.exp(-s / 0.6) + 500, n=1024)
        n = int(2 ** np.ceil(np.log2(x.shape[1] + len(ir))))
        y = np.fft.irfft(np.fft.rfft(x[ch], n) * np.fft.rfft(ir, n), n)[: x.shape[1]]
        out[ch] = y
    return out / np.max(np.abs(out) + 1e-9) * np.max(np.abs(x) + 1e-9) * 0.5


# sidechain: duck the music under every kick
duck = np.ones(music.x.shape[1])
tt = np.arange(len(duck)) / SR
for k in kicks:
    i = int(k * SR)
    seg = tt[i : i + int(0.3 * SR)] - k
    duck[i : i + len(seg)] = np.minimum(duck[i : i + len(seg)], 1 - 0.55 * np.exp(-seg / 0.11))

# build: thin the music out as the riser climbs (high-pass 20 Hz → 900 Hz over 21–23 s)
for ch in range(2):
    music.x[ch] = tv_filter(music.x[ch], lambda s: 20 + 880 * np.clip((s - 21.0) / 2.0, 0, 1) ** 2, kind="hp")

mix = drums.x * 1.0 + music.x * duck * 0.9 + fx.x * 1.0 + intro.x * 0.5
mix += reverb(verb_send.x) * 0.9
mix = mix[:, :N]

# the full stop: 23.0–24.0 s is silent, with 12 ms fades so nothing clicks
a, b = int(23.0 * SR), int(24.0 * SR)
fade = int(0.012 * SR)
ramp = np.linspace(1, 0, fade)
mix[:, a - fade : a] *= ramp
mix[:, a:b] = 0.0

# final fade over the last 0.6 s so the loop point is clean
mix[:, -int(0.6 * SR) :] *= np.linspace(1, 0, int(0.6 * SR)) ** 2

# gentle peak limiting: scale so only the top 0.1 % of samples reach the tanh knee
mix /= np.percentile(np.abs(mix), 99.9) / 0.85
mix = np.tanh(mix)
mix /= np.max(np.abs(mix)) / 0.89

os.makedirs(os.path.dirname(OUT), exist_ok=True)
pcm = (np.clip(mix.T, -1, 1) * 32767).astype("<i2")
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"wrote {OUT} ({DUR:.1f}s, {SR} Hz)")
