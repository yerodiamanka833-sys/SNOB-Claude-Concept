"""
SNOB trailer v3 score, "THE THRILLER": synthesised from scratch with numpy (no samples, no services).

Horror-trailer sound design in D minor: a phone buzzing on a nightstand, room tone that never stops,
a low drone doubled an octave up so it survives phone speakers, a detuned music-box lullaby that
winds down, a camera-flash charge whine and shutter, trailer braams, an accelerating heartbeat,
haptic ticks from an audience of phones, a string riser, a cut to room tone, the title hit.
Every cue sits on the 24 fps frame grid of DIRECTOR.md (one frame = 1/24 s).

    python3 marketing/trailer/score.py  ->  marketing/trailer/build/score.wav
"""

from __future__ import annotations

import math
import os
import wave

import numpy as np

SR = 48_000
DUR = 35.5
N = int(SR * DUR)
FR = 1 / 24
RNG = np.random.default_rng(2026_1221)
OUT = os.path.join(os.path.dirname(__file__), "build", "score.wav")

# ── cue sheet (seconds; mirrors index.html) ─────────────────────────────────
BUZZ = [0.0, 0.54]
CARD1, MBOX_IN, MIRROR, CARD2, MIRROR2 = 3.0, 3.5, 5.5, 8.0, 9.75
WHINE, FLASH0, BLACK, CARD3 = 10.1, 10.5, 11.0, 11.5
CRITIC, F1, F2, F3, JURY = 13.5, 16.5, 18.25, 19.75, 20.5
BARRAGE = [22.5 + f * FR for f in (0, 12, 24, 34, 44, 52, 60, 66)]
SILENCE, SWELL, TITLE = 25.5, 27.25 - 8 * FR, 27.25
BUTTON, BUZZ_B, END = 30.0, [30.25, 30.79], 32.0


# ── primitives ──────────────────────────────────────────────────────────────
def t_axis(d: float) -> np.ndarray:
    return np.arange(int(SR * d)) / SR


def noise(d: float) -> np.ndarray:
    return RNG.standard_normal(int(SR * d))


def _lp(f, fc, order):
    return 1.0 / np.sqrt(1.0 + (np.maximum(f, 1e-9) / fc) ** (2 * order))


def _hp(f, fc, order):
    r = (np.maximum(f, 1e-9) / fc) ** order
    return r / np.sqrt(1.0 + r * r)


def filt(x: np.ndarray, lp: float | None = None, hp: float | None = None, order=2) -> np.ndarray:
    n = int(2 ** math.ceil(math.log2(len(x) + 1)))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    if lp:
        X *= _lp(f, lp, order)
    if hp:
        X *= _hp(f, hp, order)
    return np.fft.irfft(X, n)[: len(x)]


def tv_filter(x: np.ndarray, fc_at, kind="lp", order=2, n=1024) -> np.ndarray:
    """Time-varying zero-phase filter (windowed overlap-add; periodic Hann sums to 1 at 50 %)."""
    hop = n // 2
    win = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / n)
    pad = np.concatenate([np.zeros(hop), x, np.zeros(n)])
    y = np.zeros_like(pad)
    f = np.fft.rfftfreq(n, 1 / SR)
    for i in range(0, len(pad) - n, hop):
        X = np.fft.rfft(pad[i : i + n] * win)
        fc = fc_at((i - hop + n / 2) / SR)
        X *= _lp(f, fc, order) if kind == "lp" else _hp(f, fc, order)
        y[i : i + n] += np.fft.irfft(X, n)
    return y[hop : hop + len(x)]


def resonate(x: np.ndarray, peaks, q=40.0) -> np.ndarray:
    """Bank of narrow resonances (gaussian bumps in the spectrum): metal, glass, wood."""
    n = int(2 ** math.ceil(math.log2(len(x) + 1)))
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    H = np.zeros_like(f)
    for fc, g in peaks:
        H += g * np.exp(-0.5 * ((f - fc) / (fc / q)) ** 2)
    return np.fft.irfft(X * H, n)[: len(x)]


def sat(x, drive=1.0):
    return np.tanh(x * drive) / math.tanh(drive)


def osc_saw(freq_t: np.ndarray, ph0=0.0) -> np.ndarray:
    ph = ph0 + np.cumsum(freq_t) / SR
    return 2.0 * (ph % 1.0) - 1.0


def midi(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def conv(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n = int(2 ** math.ceil(math.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]


def env_keys(keys, d=DUR) -> np.ndarray:
    ks = np.array(keys, dtype=float)
    return np.interp(t_axis(d), ks[:, 0], ks[:, 1])


# ── buses (stereo) ──────────────────────────────────────────────────────────
def bus():
    return np.zeros((2, N))


room, music, fx, send, post = (bus() for _ in range(5))


def put(b, at: float, sig: np.ndarray, gain=1.0, pan=0.0, width=0.0):
    """Mix a mono (or (2,n) stereo) signal into a bus at time `at` with constant-power pan."""
    i = int(round(at * SR))
    if i >= N:
        return
    if i < 0:
        sig = sig[..., -i:]
        i = 0
    if sig.ndim == 1:
        l = r = sig
        if width:
            d = int(SR * 0.011 * width)
            r = np.concatenate([np.zeros(d), sig])[: len(sig)]
        th = (pan + 1) * math.pi / 4
        sig = np.vstack([l * math.cos(th) * math.sqrt(2), r * math.sin(th) * math.sqrt(2)])
    n = min(sig.shape[1], N - i)
    b[:, i : i + n] += sig[:, :n] * gain


def put_wet(at, sig, dry=1.0, wet=0.5, pan=0.0, width=0.0, b=None):
    put(fx if b is None else b, at, sig, dry, pan, width)
    put(send, at, sig, wet, pan, width)


# ── instruments ─────────────────────────────────────────────────────────────
def buzz(d=0.34) -> np.ndarray:
    """A phone vibrating on a wooden nightstand: squarish 172 Hz motor, rattle, wood body."""
    t = t_axis(d)
    s = np.sin(2 * np.pi * 172 * t + 0.4 * np.sin(2 * np.pi * 9 * t))
    motor = 0.55 * np.sign(s) + 0.45 * s
    rattle = 0.62 + 0.38 * np.sign(np.sin(2 * np.pi * 31 * t + 0.5 * np.sin(2 * np.pi * 6 * t)))
    x = motor * rattle + filt(noise(d), lp=2600, hp=300) * 0.35 * rattle
    x = filt(x, lp=1900, hp=120) + resonate(x, [(340, 1.2), (780, 0.8), (1320, 0.5)], q=12) * 0.6
    env = np.clip(t / 0.012, 0, 1) * np.clip((d - t) / 0.035, 0, 1)
    return sat(x * env * 0.9, 1.6)


def tine(freq: float, d=2.6, bright=1.0) -> np.ndarray:
    """Music-box comb tine: clamped-bar partials (1 : 6.27 : 17.55), a pluck click, a little wobble."""
    t = t_axis(d)
    wob = 1 + 0.0016 * np.sin(2 * np.pi * 5.3 * t)
    ph = 2 * np.pi * np.cumsum(freq * wob) / SR
    x = np.sin(ph) * np.exp(-t / 1.15)
    x += 0.32 * bright * np.sin(6.27 * ph) * np.exp(-t / 0.16)
    x += 0.12 * bright * np.sin(17.55 * ph) * np.exp(-t / 0.035)
    x += filt(noise(d), hp=3500) * np.exp(-t / 0.0025) * 0.35
    return x * np.clip(t / 0.0015, 0, 1) * np.clip((d - t) / 0.05, 0, 1)


def heart(weight=1.0) -> np.ndarray:
    """Lub-dub: low thumps with an octave layer (110 Hz) so the heartbeat is audible on a phone."""
    out = np.zeros(int(SR * 0.6))
    for off, g in ((0.0, 1.0), (0.17, 0.72)):
        t = t_axis(0.35)
        f = 52 * (1 + 0.8 * np.exp(-t / 0.025))
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.075)
        x += 0.45 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / 0.05)
        x += filt(noise(0.35), lp=900) * np.exp(-t / 0.012) * 0.25
        x += resonate(noise(0.35), [(310, 1.0), (620, 0.45)], q=5) * np.exp(-t / 0.028) * 0.5
        i = int(off * SR)
        out[i : i + len(x)] += sat(x * g * weight, 1.8)
    return out


def shutter(weight=1.0) -> np.ndarray:
    """Camera shutter: two mechanical clicks (mirror up / down) with a small metallic ping."""
    d = 0.16
    t = t_axis(d)
    out = np.zeros(len(t))
    for off, g in ((0.0, 1.0), (0.045, 0.75)):
        tt = t_axis(d - off)
        c = filt(noise(d - off), hp=1800, lp=9000) * np.exp(-tt / 0.0035)
        c += resonate(noise(d - off), [(3150, 1.0), (4720, 0.6)], q=30) * np.exp(-tt / 0.018) * 0.8
        c += np.sin(2 * np.pi * 1180 * tt) * np.exp(-tt / 0.006) * 0.5
        i = int(off * SR)
        out[i:] += c * g
    return out * weight


def flash_pop(weight=1.0) -> np.ndarray:
    """The flash tube firing: a bright zap and a soft low whump."""
    d = 0.9
    t = t_axis(d)
    zap = filt(noise(d), hp=2500) * np.exp(-t / 0.012) * 1.2
    f = 60 * (1 + 1.5 * np.exp(-t / 0.03))
    whump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18)
    whump += 0.5 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / 0.1)
    return sat((zap + whump) * weight, 2.0)


def whine(d=0.42) -> np.ndarray:
    """Flash capacitor charging: a thin sine sweeping 2.2 → 9 kHz."""
    t = t_axis(d)
    f = 2200 * (9000 / 2200) ** (t / d) * (1 + 0.004 * np.sin(2 * np.pi * 37 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(t / 0.05, 0, 1) * (0.35 + 0.65 * t / d)


def impact(freq=44.0, d=2.4, weight=1.0, lp=None) -> np.ndarray:
    t = t_axis(d)
    f = freq * (1 + 1.2 * np.exp(-t / 0.045))
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.8)
    sub += 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / 0.4)
    boom = filt(noise(d), lp=200) * np.exp(-t / 0.25) * 2.4
    snap = filt(noise(d), hp=1500) * np.exp(-t / 0.03) * 0.7
    x = sat((sub + boom + snap) * weight, 2.2)
    return filt(x, lp=lp) if lp else x


def braam(d=3.0, notes=(38, 45, 50, 53), weight=1.0, bright=2600.0) -> np.ndarray:
    """Trailer braam: detuned saw stack (D minor), a filter that slams open and closes, saturated."""
    t = t_axis(d)
    x = np.zeros(len(t))
    for i, m in enumerate(notes):
        for c in (-8, 0, 7):
            f = midi(m) * 2 ** (c / 1200) * (1 + 0.003 * np.sin(2 * np.pi * 0.6 * t + i + c))
            x += osc_saw(np.full(len(t), f), RNG.random()) * (1.0 if i < 2 else 0.7)
    fc = lambda tt: 170 + bright * math.exp(-tt / 0.38) * (1 - math.exp(-tt / 0.02))
    x = tv_filter(x, fc, "lp", order=3)
    env = (1 - np.exp(-t / 0.022)) * np.exp(-t / (d * 0.42))
    x = sat(x * env * 0.5 * weight, 2.4)
    x += np.sin(2 * np.pi * midi(notes[0]) * t) * env * 0.5 * weight
    return x * np.clip((d - t) / 0.2, 0, 1)


def stinger(d=1.1) -> np.ndarray:
    """A dissonant high string stab (clustered saws, fast tremolo) for the critic card."""
    t = t_axis(d)
    x = np.zeros(len(t))
    for m in (74, 75, 81, 82, 87):
        x += osc_saw(np.full(len(t), midi(m) * (1 + 0.002 * RNG.standard_normal())), RNG.random())
    x = filt(x, lp=3800, hp=300) * (0.7 + 0.3 * np.sin(2 * np.pi * 14 * t))
    return x * (1 - np.exp(-t / 0.01)) * np.exp(-t / 0.35) * 0.25


def riser(d: float) -> np.ndarray:
    """String-cluster glissando climbing ~2.5 octaves, tremolo speeding up, filter opening."""
    t = t_axis(d)
    u = t / d
    x = np.zeros(len(t))
    for _ in range(14):
        f0 = RNG.uniform(160, 360)
        f = f0 * (RNG.uniform(4.2, 6.0)) ** (u ** 1.5)
        trem = 0.6 + 0.4 * np.sin(2 * np.pi * (7 + 11 * u) * t + RNG.random() * 6)
        x += osc_saw(f, RNG.random()) * trem
    x = tv_filter(x, lambda tt: 700 + 6500 * (tt / d) ** 1.6, "lp", order=2)
    hiss = tv_filter(noise(d), lambda tt: 300 + 7000 * (tt / d) ** 2, "hp", order=2)
    return (x * 0.07 + hiss * 0.25) * u ** 2.2


def scrape(d=2.2) -> np.ndarray:
    """Metal scraped across metal: inharmonic resonances, slowly falling."""
    t = t_axis(d)
    x = resonate(noise(d), [(523, 1.0), (1187, 0.8), (1873, 0.7), (2711, 0.5), (3540, 0.4)], q=55)
    return x * np.exp(-t / 0.7) * (1 - np.exp(-t / 0.04)) * 0.5


def tick(weight=1.0) -> np.ndarray:
    """A phone's haptic tick: a tiny click with a muted body."""
    d = 0.05
    t = t_axis(d)
    c = resonate(noise(d), [(RNG.uniform(2200, 4200), 1.0)], q=18) * np.exp(-t / 0.004)
    c += np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.01) * 0.35
    return c * weight


def reverse_swell(d: float) -> np.ndarray:
    t = t_axis(d)
    u = t / d
    x = filt(noise(d), hp=1400, lp=11000) * u ** 3.2
    x += np.sin(2 * np.pi * np.cumsum(55 * (1 + u)) / SR) * u ** 4 * 0.5
    return x


def reverb_ir(d=3.6, tau=0.55, lp=5200) -> np.ndarray:
    t = t_axis(d)
    pre = int(0.022 * SR)
    ir = np.zeros((2, len(t)))
    for c in range(2):
        tail = filt(noise(d), lp=lp, hp=120) * np.exp(-t / tau)
        ir[c, pre:] = tail[: len(t) - pre]
    return ir / np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True)) * 0.9


# ── score ───────────────────────────────────────────────────────────────────
tt = t_axis(DUR)

# Room tone: one unbroken region under the whole film (the continuity glue; also the silence floor).
for c in range(2):
    rt = filt(noise(DUR), lp=280, hp=28, order=1) * 0.6 + filt(noise(DUR), hp=2500, lp=8000) * 0.05
    rt *= 1 + 0.15 * np.sin(2 * np.pi * 0.07 * tt + c)
    room[c] += rt / np.sqrt(np.mean(rt ** 2)) * 0.0045

# Cold open: the phone buzzes on the nightstand.
for b in BUZZ:
    put_wet(b, buzz(), 0.7, 0.12)

# Drone: low D with a slow beat, an octave-up minor-second cluster (D3/Eb3) for phone speakers,
# and a glassy high pair in the quiet stretches. Sound leads picture: it swells in before the cut.
drone_env = env_keys([
    (0, 0), (2.4, 0), (3.0, 0.5), (5.5, 0.62), (8.0, 0.7), (10.45, 0.85), (10.5, 0.25), (11.5, 0.55),
    (13.5, 0.7), (20.5, 0.9), (22.5, 1.0), (SILENCE, 1.15), (SILENCE + 0.001, 0),
    (END, 0), (END + 0.05, 0.32), (DUR - 0.8, 0.22), (DUR, 0),
])
sub = (np.sin(2 * np.pi * midi(38) * tt) + np.sin(2 * np.pi * (midi(38) + 0.45) * tt)) * 0.5
mid = osc_saw(np.full(N, midi(50))) + osc_saw(np.full(N, midi(51) * 1.0015), 0.3)
mid = tv_filter(mid, lambda x: 300 + 260 * (0.5 + 0.5 * math.sin(2 * math.pi * 0.11 * x)), "lp", order=2, n=4096)
glass_env = env_keys([(0, 0), (3.0, 0), (4.0, 1), (10.3, 1), (10.5, 0), (13.5, 0), (15.0, 0.6), (22.5, 0.4), (SILENCE, 0)])
glass = (np.sin(2 * np.pi * midi(81) * tt) + 0.7 * np.sin(2 * np.pi * midi(82) * tt)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * tt))
for c, ph in ((0, 0.0), (1, 0.8)):
    music[c] += (sub * 0.16 + mid * 0.05) * drone_env
    music[c] += glass * glass_env * 0.006 * (1 + 0.3 * math.cos(ph))
put(send, 0, mid * drone_env * 0.03)

# Tension strings (act 2 → silence): a bowed D5/Eb5/A5 cluster, tremolo tightening. This is the
# dread you can hear on a phone speaker, which drops everything under ~200 Hz.
str_env = env_keys([(0, 0), (CRITIC, 0), (CRITIC + 1.5, 0.35), (JURY, 0.6), (BARRAGE[0], 0.8), (SILENCE, 1.0), (SILENCE + 0.001, 0)])
strings = np.zeros(N)
for m in (74, 75, 81):
    for c in (-6, 5):
        strings += osc_saw(np.full(N, midi(m) * 2 ** (c / 1200)), RNG.random())
strings = filt(strings, lp=2400, hp=280) * (0.72 + 0.28 * np.sin(2 * np.pi * (6 + 8 * str_env) * tt))
for c in range(2):
    music[c] += strings * str_env * 0.25
put(send, 0, strings * str_env * 0.12)

# Music box: an original D-minor lullaby in 3/4 (beat 0.5 s). From 8.0 it winds down: later and flatter.
LULLABY = [
    (3.50, 81), (4.00, 86), (4.50, 89), (5.00, 88), (5.75, 86), (6.00, 85),
    (6.50, 86), (7.00, 81), (7.50, 77), (8.00, 79), (8.50, 77), (8.75, 76), (9.00, 77),
    (9.50, 81), (9.95, 82),
]
LOW = [(3.50, 74), (5.00, 69), (6.50, 70), (8.00, 67), (9.50, 69)]
for notes, g, bright in ((LULLABY, 0.095, 1.0), (LOW, 0.05, 0.6)):
    for at, m in notes:
        late = max(0.0, at - 8.0)
        when = at + 0.055 * late ** 2
        cents = -26 * max(0.0, at - 7.5) + RNG.uniform(-9, 9)
        x = tine(midi(m) * 2 ** (cents / 1200), bright=bright)
        cut = int((FLASH0 - when) * SR)  # the flash stops the music box dead
        if 0 < cut < len(x):
            x[cut:] *= np.exp(-np.arange(len(x) - cut) / (0.004 * SR))
        put_wet(when, x, g, g * 1.1, pan=RNG.uniform(-0.25, 0.25))

# The mirror selfie: the flash charges, fires; a braam and a sub hit; the room tone keeps going.
put(fx, WHINE, whine(FLASH0 - WHINE), 0.05, 0.15)
put_wet(FLASH0, shutter(1.0), 0.9, 0.35)
put_wet(FLASH0, flash_pop(1.0), 0.8, 0.3)
put_wet(FLASH0, braam(3.2, weight=0.85), 0.75, 0.45)
put_wet(FLASH0, impact(40, 2.6, 0.9), 0.75, 0.2)

# Act 2: critic card stab, heartbeat accelerating from 58 to ~180 bpm, three flash photos.
put_wet(CRITIC, impact(48, 1.8, 0.55), 0.55, 0.3)
put_wet(CRITIC, stinger(), 0.9, 0.7, width=0.6)
beats, t_b = [], CRITIC
while t_b < SILENCE - 0.1:
    beats.append(t_b)
    bpm = 58 + 92 * ((t_b - CRITIC) / (BARRAGE[0] - CRITIC)) ** 1.4 if t_b < BARRAGE[0] else 150 + 30 * (t_b - BARRAGE[0]) / 3.0
    t_b += 60.0 / bpm
for i, b in enumerate(beats):
    put_wet(b, heart(0.75 + 0.35 * i / len(beats)), 0.6 + 0.35 * i / len(beats), 0.06)

for f in (F1, F2, F3):
    put(fx, f - 0.2, reverse_swell(0.2), 0.18)
    put_wet(f, shutter(0.9), 0.8, 0.3)
    put_wet(f, flash_pop(0.85), 0.7, 0.25)
    put_wet(f, impact(56, 1.1, 0.45), 0.5, 0.2)

# The jury: haptic ticks multiplying across the stereo field.
t_k = JURY
while t_k < BARRAGE[0]:
    u = (t_k - JURY) / (BARRAGE[0] - JURY)
    put_wet(t_k, tick(RNG.uniform(0.4, 1.0)), 2.0 + 1.6 * u, 0.4, pan=RNG.uniform(-0.9, 0.9))
    t_k += RNG.exponential(1.0 / (5 + 55 * u ** 2))

# Barrage: a riser under 8 accelerating flashes, each heavier than the last.
put(music, BARRAGE[0] - 1.0, riser(SILENCE - BARRAGE[0] + 1.0), 0.9)
put(send, BARRAGE[0] - 1.0, riser(SILENCE - BARRAGE[0] + 1.0), 0.3)
for i, b in enumerate(BARRAGE):
    w = 0.6 + 0.4 * i / (len(BARRAGE) - 1)
    put_wet(b, shutter(1.0), 0.8, 0.25, pan=0.15 * (-1) ** i)
    put_wet(b, flash_pop(w), 0.75, 0.25)
    put_wet(b, impact(50, 0.9, 0.5 * w), 0.6, 0.15)

# Title: braam + sub + metal.  Button: the phone again, two music-box notes.  End: a thud, one last
# unresolved note (C#, the leading tone that never resolves: the denied ending).
put_wet(TITLE, braam(3.8, notes=(26, 38, 45, 50, 53), weight=1.15, bright=4200), 0.95, 0.5)
put_wet(TITLE, stinger(1.6), 2.0, 1.2, width=0.7)
put_wet(TITLE, impact(36, 3.2, 1.2), 0.85, 0.25)
put_wet(TITLE, flash_pop(1.0), 0.6, 0.3)
put_wet(TITLE, scrape(), 1.2, 0.9, width=0.8)
for b in BUZZ_B:
    put_wet(b, buzz(), 0.55, 0.12)
put_wet(30.45, tine(midi(81) * 2 ** (-32 / 1200)), 0.1, 0.12, pan=-0.2)
put_wet(31.05, tine(midi(86) * 2 ** (-48 / 1200)), 0.09, 0.12, pan=0.2)
put_wet(END, impact(46, 1.2, 0.55, lp=170), 0.8, 0.25)
put_wet(END + 0.5, tine(midi(85) * 2 ** (-20 / 1200), d=3.0), 0.1, 0.16)

# ── mix ─────────────────────────────────────────────────────────────────────
mix = music + fx
ir = reverb_ir()
wet = np.vstack([conv(send[0], ir[0]), conv(send[1], ir[1])])
mix = mix + wet * 0.85

# The silence: everything stops dead (5 ms) except room tone, then the reverse swell into the title.
gate = np.ones(N)
a, b = int(SILENCE * SR), int(SWELL * SR)
gate[a : a + 240] = np.linspace(1, 0, 240)
gate[a + 240 : b] = 0.0
mix *= gate
put(post, SWELL, reverse_swell(TITLE - SWELL), 0.32)
mix = mix + post

mix = np.vstack([filt(mix[0], hp=26), filt(mix[1], hp=26)]) + room
fade = int(0.8 * SR)
mix[:, -fade:] *= np.linspace(1, 0, fade)
pk = np.percentile(np.abs(mix), 99.97)
mix = np.tanh(mix / pk * 0.9) / math.tanh(0.9)
mix *= 0.89 / np.max(np.abs(mix))

os.makedirs(os.path.dirname(OUT), exist_ok=True)
pcm = (np.clip(mix.T, -1, 1) * 32767).astype("<i2")
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())


def rms_db(a0, a1):
    s = mix[:, int(a0 * SR) : int(a1 * SR)]
    return 20 * math.log10(np.sqrt(np.mean(s ** 2)) + 1e-12)


for name, a0, a1 in (("cold open", 0, 3), ("act 1", 3, 10.4), ("flash", 10.5, 11.5), ("act 2", 13.5, 20.5),
                     ("jury", 20.5, 22.5), ("barrage", 22.5, 25.5), ("silence", 25.6, 26.8), ("title", 27.25, 30),
                     ("button", 30, 32), ("end", 32, 35)):
    print(f"  {name:10s} {rms_db(a0, a1):7.1f} dBFS RMS")
print(f"wrote {OUT}  ({DUR:.1f}s, {SR} Hz)")
