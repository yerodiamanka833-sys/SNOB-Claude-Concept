"""
SNOB trailer v2 score, "THE SPORT": synthesised from scratch with numpy (no samples, no services).

150 BPM hard techno in A minor with a resonant acid line, plus a sports-broadcast SFX kit
(referee whistle, crowd, marker squeak, rewind, phone dings, stamps).
One beat = 0.4 s = 12 video frames at 30 fps; one bar = 1.6 s. Every hit sits on the cue sheet in
DIRECTOR.md, and the picture is cut to this grid, not the other way round.

    python3 marketing/trailer/score.py  ->  marketing/trailer/build/score.wav
"""

from __future__ import annotations

import math
import os
import wave

import numpy as np

SR = 48_000
DUR = 32.0
N = int(SR * DUR)
BEAT = 0.4
BAR = 1.6
S16 = BEAT / 4
RNG = np.random.default_rng(150_2026)
OUT = os.path.join(os.path.dirname(__file__), "build", "score.wav")

# ── cue sheet (seconds) ─────────────────────────────────────────────────────
DROP1, BRAND, WIPE, WORLD = 3.2, 4.8, 6.0, 6.4
PLAY_STOP, SQUEAK1, LABEL1, SCORE1 = 9.6, 9.6, 10.0, 10.4
FOUL, SQUEAK2, LABEL2, SCORE2 = 11.2, 11.6, 12.0, 12.4
REPLAY, ARROW3, LABEL3, REPLAY_END = 13.2, 13.8, 14.0, 14.8
ROBBED = 16.4
TURN, ZIP_A, LOCK_A = 17.2, 17.6, 18.0
RUN_CUTS = [19.2, 20.0, 20.8, 21.2, 21.6, 22.0]
TEASE, KICK_OUT, REEL_STOP = 22.4, 23.2, 23.6
SILENCE, SWELL, DROP2 = 24.0, 25.2, 25.6
BARRAGE_CUTS = [26.4, 26.8, 27.2, 27.6, 28.0, 28.4]
BUTTON = 28.8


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


def tv_filter(x: np.ndarray, fc_at, kind="lp", order=2, n=2048) -> np.ndarray:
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


def svf_lp(x: np.ndarray, fc: np.ndarray, res: np.ndarray) -> np.ndarray:
    """Zavalishin TPT state-variable low-pass with per-sample cutoff and resonance (the 303 heart)."""
    g = np.tan(np.pi * np.clip(fc, 20, 12_000) / SR)
    k = 2.0 - 2.0 * np.clip(res, 0, 0.97)
    a1 = 1.0 / (1.0 + g * (g + k))
    a2 = g * a1
    a3 = g * a2
    xs, a1s, a2s, a3s = x.tolist(), a1.tolist(), a2.tolist(), a3.tolist()
    out = [0.0] * len(xs)
    ic1 = ic2 = 0.0
    for i in range(len(xs)):
        v3 = xs[i] - ic2
        v1 = a1s[i] * ic1 + a2s[i] * v3
        v2 = ic2 + a2s[i] * ic1 + a3s[i] * v3
        ic1 = 2.0 * v1 - ic1
        ic2 = 2.0 * v2 - ic2
        out[i] = v2
    return np.asarray(out)


def sat(x, drive=1.0):
    return np.tanh(x * drive) / math.tanh(drive)


def osc_saw(freq_t: np.ndarray) -> np.ndarray:
    ph = np.cumsum(freq_t) / SR
    return 2.0 * (ph % 1.0) - 1.0


def hz(semi_from_a4: float) -> float:
    return 440.0 * 2 ** (semi_from_a4 / 12)


def conv(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n = int(2 ** math.ceil(math.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]


# ── buses (stereo) ──────────────────────────────────────────────────────────
def bus():
    return np.zeros((2, N))


kick_bus, drums, acid_bus, music, fx, send, post = (bus() for _ in range(7))


def put(b, at: float, sig: np.ndarray, gain=1.0, pan=0.0, width=0.0):
    """Mix a mono (or (2,n) stereo) signal into a bus at time `at` with constant-power pan."""
    i = int(round(at * SR))
    if i >= N:
        return
    if sig.ndim == 1:
        l = r = sig
        if width:
            d = int(SR * 0.011 * width)
            r = np.concatenate([np.zeros(d), sig])[: len(sig)]
        th = (pan + 1) * math.pi / 4
        sig = np.vstack([l * math.cos(th) * math.sqrt(2), r * math.sin(th) * math.sqrt(2)])
    n = min(sig.shape[1], N - i)
    b[:, i : i + n] += sig[:, :n] * gain


# ── instruments ─────────────────────────────────────────────────────────────
def kick() -> np.ndarray:
    """Hard-techno kick: fast pitch dive, long distorted body, sharp click."""
    t = t_axis(0.42)
    f = 52 + 190 * np.exp(-t / 0.02)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.15)
    knock = np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.018) * 0.55
    click = filt(noise(0.42), hp=2500) * np.exp(-t / 0.0022) * 0.9
    x = sat((body + knock + click) * np.clip(t / 0.0008, 0, 1), 3.4)
    return filt(x, lp=9000) * np.clip((0.42 - t) / 0.02, 0, 1)


def impact(freq=44.0, d=2.4, weight=1.0) -> np.ndarray:
    t = t_axis(d)
    f = freq * (1 + 1.2 * np.exp(-t / 0.045))
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.8)
    boom = filt(noise(d), lp=200) * np.exp(-t / 0.25) * 2.6
    snap = filt(noise(d), hp=1500) * np.exp(-t / 0.03) * 0.8
    return sat((sub + boom + snap) * weight, 2.2)


def crash(d=2.2) -> np.ndarray:
    t = t_axis(d)
    l = filt(noise(d), hp=4500) * np.exp(-t / 0.7)
    r = filt(noise(d), hp=4500) * np.exp(-t / 0.7)
    return np.vstack([l, r]) * 0.3


def hat(open_=False) -> np.ndarray:
    d = 0.22 if open_ else 0.05
    t = t_axis(d)
    tone = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (5400, 7130, 8460)) / 3
    x = filt(noise(d) * 0.7 + tone * 0.5, hp=7000) * np.exp(-t / (0.07 if open_ else 0.012))
    return x


def clap() -> np.ndarray:
    d = 0.4
    t = t_axis(d)
    env = sum(np.exp(-np.clip(t - o, 0, None) / 0.006) * (t >= o) for o in (0.0, 0.011, 0.022))
    env = env + np.exp(-np.clip(t - 0.03, 0, None) / 0.11) * (t >= 0.03)
    return filt(noise(d), lp=3800, hp=900) * env * 0.9


def snare(v=1.0) -> np.ndarray:
    t = t_axis(0.2)
    tone = np.sin(2 * np.pi * 195 * t) * np.exp(-t / 0.03)
    return (filt(noise(0.2), hp=1200, lp=8000) * np.exp(-t / 0.06) + tone * 0.6) * v


def stab(root=-12, d=0.5, bright=2600) -> np.ndarray:
    """Minor-chord stab (A minor around A3): detuned saws through a plucked low-pass."""
    t = t_axis(d)
    x = np.zeros_like(t)
    for semi in (root, root + 3, root + 7, root + 12):
        for c in (-9, 0, 9):
            x += osc_saw(np.full_like(t, hz(semi) * 2 ** (c / 1200)))
    x = tv_filter(x / 12, lambda s: float(300 + bright * math.exp(-s / 0.07)), "lp", order=3, n=1024)
    return x * np.exp(-t / 0.16) * np.clip(t / 0.002, 0, 1)


def pad(d: float, root=-24, lp=900) -> np.ndarray:
    t = t_axis(d)
    l = np.zeros_like(t)
    r = np.zeros_like(t)
    for semi in (root, root + 7, root + 12, root + 15, root + 19):
        l += osc_saw(np.full_like(t, hz(semi) * 2 ** (-6 / 1200)))
        r += osc_saw(np.full_like(t, hz(semi) * 2 ** (6 / 1200)))
    env = np.clip(t / 0.4, 0, 1) * np.clip((d - t) / 0.8, 0, 1)
    return np.vstack([filt(l, lp=lp), filt(r, lp=lp)]) * env * 0.08


def ding(f=1975.5) -> np.ndarray:
    t = t_axis(0.5)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.05)
    return x * np.exp(-t / 0.16) * np.clip(t / 0.002, 0, 1) * 0.5


def stamp(pitch=1.0) -> np.ndarray:
    t = t_axis(0.3)
    f = (95 + 60 * np.exp(-t / 0.01)) * pitch
    thud = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07)
    slap = filt(noise(0.3), lp=2200, hp=300) * np.exp(-t / 0.03) * 0.9
    paper = filt(noise(0.3), hp=4000) * np.exp(-t / 0.012) * 0.5
    return sat(thud + slap + paper, 1.8)


def whistle() -> np.ndarray:
    """Pea whistle: short blast then a long one, trilled by the pea (FM + AM at ~38 Hz)."""
    d = 0.78
    t = t_axis(d)
    trill = np.sin(2 * np.pi * 38 * t)
    f = 3050 + 160 * trill
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.7 + 0.3 * trill)
    tone += 0.25 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    air = filt(noise(d), lp=4200, hp=2300) * 0.35
    env = np.zeros_like(t)
    for a, b in ((0.0, 0.15), (0.22, 0.74)):
        env += np.clip((t - a) / 0.008, 0, 1) * np.clip((b - t) / 0.03, 0, 1)
    return (tone + air) * env * 0.6


def squeak(d=0.33) -> np.ndarray:
    """Felt-tip marker on glass."""
    t = t_axis(d)
    f = 1900 + 500 * np.sin(np.pi * t / d) + 90 * np.sin(2 * np.pi * 61 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    x += filt(noise(d), hp=3000) * 0.3
    return x * np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.03, 0, 1) * 0.22


def slap() -> np.ndarray:
    """Tape label hitting the screen."""
    t = t_axis(0.12)
    return filt(noise(0.12), lp=3000, hp=500) * np.exp(-t / 0.018) * 0.8


def crowd(d=2.4, rise=0.25, fall=1.1, bright=3200) -> np.ndarray:
    t = t_axis(d)
    out = []
    for ch in range(2):
        w = noise(d)
        x = filt(w, lp=bright, hp=260)
        am = 0.65 + 0.35 * np.sin(2 * np.pi * (5.3 + ch) * t + RNG.random() * 6) * np.sin(2 * np.pi * 1.7 * t + ch)
        env = np.clip(t / rise, 0, 1) * np.exp(-np.clip(t - rise, 0, None) / fall)
        out.append(x * am * env)
    return np.vstack(out) * 0.32


def rewind(d=0.36) -> np.ndarray:
    t = t_axis(d)
    f = 260 + 1500 * np.abs(np.sin(2 * np.pi * 7.5 * t)) * (1 - t / d * 0.4)
    x = osc_saw(f) * 0.5 + filt(noise(d), hp=1500) * 0.35
    return filt(x, lp=4200) * np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.04, 0, 1) * 0.55


def zip_(d=0.4, up=True) -> np.ndarray:
    t = t_axis(d)
    k = t / d if up else 1 - t / d
    f = 350 + 1500 * k**1.4
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 90 * t)))
    return filt(x, lp=5000) * np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.02, 0, 1) * 0.18


def click(bright=6000, d=0.03, gain=0.5) -> np.ndarray:
    t = t_axis(d)
    return filt(noise(d), hp=bright) * np.exp(-t / 0.003) * gain


def whoosh(d=0.6, peak=0.6, top=6000) -> np.ndarray:
    t = t_axis(d)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    x = tv_filter(noise(d), lambda s: 400 + top * math.sin(math.pi * min(s / d, 1)) ** 2, "lp", 2)
    return x * env * 0.5


def riser(d=1.6) -> np.ndarray:
    t = t_axis(d)
    k = t / d
    x = tv_filter(noise(d), lambda s: 300 + 9000 * (s / d) ** 2, "lp", 2) * k**1.6 * 0.5
    x += osc_saw(110 * 2 ** (3 * k**1.5)) * k**2 * 0.12
    return x


def reverse_swell(d=0.4) -> np.ndarray:
    c = crash(1.6)[:, ::-1]
    return c[:, -int(SR * d) :] * np.linspace(0, 1, int(SR * d)) ** 2 * 2.4


def bell(f: float, d=2.6) -> np.ndarray:
    t = t_axis(d)
    mod = np.sin(2 * np.pi * f * 3.5 * t) * 2.2 * np.exp(-t / 0.4)
    return np.sin(2 * np.pi * f * t + mod) * np.exp(-t / 0.9) * 0.12


# ── arrangement ─────────────────────────────────────────────────────────────
def beats(a: float, b: float, step=BEAT):
    k = math.ceil(round(a / step, 6))
    while k * step < b - 1e-6:
        yield round(k * step, 6)
        k += 1


K = kick()
kick_times = [t for t in beats(DROP1, KICK_OUT)
              if not (FOUL <= t < FOUL + BEAT)                       # the whistle owns 11.2
              and not (REPLAY < t < REPLAY_END and abs(t - 14.0) > 1e-6)]  # half-time replay
kick_times += list(beats(DROP2, BUTTON))
for t in kick_times:
    put(kick_bus, t, K, 1.0)

# rumble: the kick through a dark room, low-passed, ducked so it breathes on the off-beat
kick_mono = kick_bus[0].copy()
ir_t = t_axis(1.1)
ir = RNG.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.22)
rumble = filt(sat(filt(conv(kick_mono, ir), lp=150) * 0.06, 2.0), lp=180)
tt = np.arange(N) / SR
phase = (tt % BEAT) / BEAT
duck_shape = np.clip((phase - 0.08) / 0.35, 0, 1) ** 1.5
live = np.zeros(N)
for t in kick_times:
    i = int(t * SR)
    live[i : i + int(BEAT * SR)] = 1
rumble *= duck_shape * live
put(drums, 0.0, filt(rumble, hp=38), 0.42)

# claps on 2 and 4; half-time snare in the replay
for t in list(beats(4.8, TEASE)) + list(beats(DROP2, BUTTON)):
    if round((t / BEAT)) % 2 == 1 and not (REPLAY <= t < REPLAY_END) and not (FOUL <= t < FOUL + BEAT):
        put(drums, t, clap(), 0.85, width=0.6)
        put(send, t, clap(), 0.25)
put(drums, 14.0, snare(1.2), 0.9)
put(send, 14.0, snare(), 0.6)

# hats
for t in beats(4.8, TEASE, S16):
    if REPLAY <= t < REPLAY_END:
        continue
    pos = round(t / S16) % 4
    if pos == 2:
        put(drums, t, hat(open_=t >= WORLD), 0.55 if t >= WORLD else 0.42, pan=0.15)
    elif t >= WORLD and pos in (1, 3):
        put(drums, t, hat(), 0.2 + (0.1 if t >= RUN_CUTS[0] else 0), pan=-0.2 if pos == 1 else 0.25)
for t in beats(DROP2, BUTTON, S16):
    pos = round(t / S16) % 4
    put(drums, t, hat(open_=pos == 2), 0.6 if pos == 2 else 0.28, pan=0.15 if pos == 2 else -0.2)

# acid line: 16 steps per bar; (semitones above A2, accent, slide); None = rest
PAT = [(0, 1, 0), (0, 0, 0), (12, 0, 1), (0, 0, 0), (3, 0, 0), None, (0, 1, 0), (10, 0, 0),
       (0, 0, 0), (7, 1, 0), (0, 0, 0), (5, 0, 0), (0, 0, 1), (12, 1, 0), (10, 0, 0), (7, 0, 0)]
LIFT = [(15, 1, 1), (12, 0, 0), (10, 1, 0), (7, 0, 0)]
freq = np.full(N, hz(-24))
gate = np.zeros(N)
envp = np.zeros(N)
accent = np.zeros(N)
step_n = int(S16 * SR)
last_f = hz(-24)
prev_slide = False
for s in range(int(DUR / S16)):
    bar_i, k = divmod(s, 16)
    ev = (LIFT[k - 12] if (bar_i % 4 == 3 and k >= 12) else PAT[k])
    i0 = s * step_n
    if ev is None:
        prev_slide = False
        continue
    semi, acc, slide = ev
    f = hz(-24 + semi)
    seg = np.arange(step_n)
    glide = np.exp(-seg / (0.012 * SR)) if prev_slide else 0
    freq[i0 : i0 + step_n] = f + (last_f - f) * glide
    last_f, prev_slide = f, bool(slide)
    gl = step_n if slide else int(step_n * 0.62)
    gate[i0 : i0 + gl] = 1
    envp[i0 : i0 + step_n] = np.exp(-seg / ((0.13 if acc else 0.085) * SR))
    accent[i0 : i0 + step_n] = acc


def acid_cut(t: np.ndarray) -> np.ndarray:
    """Cutoff automation: buried in the intro, opening through act 2, screaming in the build."""
    pts = [(0, 150), (DROP1, 150), (DROP1 + 0.01, 300), (WORLD, 420), (REPLAY, 1300), (REPLAY + 0.05, 380),
           (REPLAY_END - 0.05, 420), (REPLAY_END, 1350), (RUN_CUTS[0], 1650), (TEASE, 2300), (SILENCE, 5200),
           (DROP2, 2400), (BUTTON, 2600), (BUTTON + 0.05, 1500), (DUR, 160)]
    xs, ys = zip(*pts)
    return np.exp(np.interp(t, xs, np.log(ys)))


base = acid_cut(tt)
res = np.interp(tt, [0, TEASE, SILENCE - 0.01, DROP2, DUR], [0.82, 0.86, 0.93, 0.86, 0.84])
fc = base * 2 ** ((2.3 + 1.2 * accent) * envp)
osc = osc_saw(freq) * 0.8 + 0.2 * np.sign(np.sin(np.cumsum(2 * np.pi * freq) / SR))
vca = filt(gate, lp=400) * (0.75 + 0.45 * accent)
acid = sat(svf_lp(osc * vca, fc, res) * 1.6, 2.2)
acid_gain = np.interp(tt, [0, DROP1 - 0.01, DROP1, WORLD, TEASE, SILENCE, DROP2, BUTTON, DUR],
                      [0.5, 0.5, 0.65, 0.85, 0.95, 1.05, 1.0, 0.9, 0.0])
put(acid_bus, 0.0, filt(acid * acid_gain, hp=90), 1.0)
put(send, 0.0, acid * acid_gain, 0.08)

# intro bed: sub drone + air
d0 = DROP1
t0 = t_axis(d0)
drone = np.sin(2 * np.pi * hz(-36) * t0) * 0.5 + filt(noise(d0), lp=500) * 0.15
put(music, 0.0, drone * np.clip(t0 / 0.6, 0, 1) * (0.6 + 0.4 * t0 / d0), 0.35)

# stabs and pads
for t, g in [(DROP1, 0.9), (BRAND, 0.7), (WORLD, 0.6), (SCORE1, 0.6), (SCORE2, 0.5), (ROBBED, 0.8)]:
    put(music, t, stab(), g * 1.6, width=0.8)
    put(send, t, stab(), g * 0.5)
for t in RUN_CUTS + [DROP2] + BARRAGE_CUTS:
    put(music, t, stab(-12 if t < DROP2 else -9, bright=3200), 1.0, width=0.8)
    put(send, t, stab(), 0.3)
put(music, WORLD, pad(REPLAY - WORLD, lp=700), 0.9)
put(music, REPLAY_END, pad(TEASE - REPLAY_END, lp=900), 0.9)
put(music, DROP2, pad(BUTTON - DROP2, lp=1400), 1.0)
put(music, BUTTON, pad(DUR - BUTTON, lp=1100), 1.1)

# hits
for t, (f, w) in {DROP1: (42, 1.15), BRAND: (55, 0.6), SCORE1: (49, 0.7), SCORE2: (41, 0.75),
                  ROBBED: (44, 1.0), DROP2: (40, 1.3), BUTTON: (44, 1.1)}.items():
    put(fx, t, impact(f, weight=w), 0.85)
for t in (DROP1, WORLD, REPLAY_END, RUN_CUTS[0], DROP2, BUTTON):
    put(fx, t, crash(), 0.9)
for i, f in enumerate((hz(10), hz(15), hz(19), hz(26))):
    put(fx, BUTTON + i * 0.03, bell(f), 1.0, pan=(-0.4, 0.4, -0.2, 0.2)[i])
    put(send, BUTTON, bell(f), 0.5)

# act 1: dings, LIE stamps, swell
for i, t in enumerate((0.8, 1.2, 1.6, 2.0)):
    put(fx, t, ding((1975.5, 2093.0, 2349.3, 2637.0)[i]), 0.55, pan=(-0.25, 0.2, -0.1, 0.25)[i])
    put(send, t, ding(), 0.2)
for i, t in enumerate((2.4, 2.6, 2.8, 3.0)):
    put(fx, t, stamp(1 + i * 0.12), 0.75 + i * 0.08)
put(fx, DROP1 - 0.8, reverse_swell(0.8), 0.7)
put(fx, BRAND, whoosh(0.35, top=7000), 0.5)  # ring spin

# act 2
put(fx, WIPE, whoosh(0.4, top=8000), 0.9)
for t in (WORLD, WORLD + 0.2, WORLD + 0.4, WORLD + 0.8):
    put(fx, t, whoosh(0.18, top=9000), 0.45)
put(fx, SQUEAK1, squeak(), 1.0, pan=-0.1)
put(fx, LABEL1, slap(), 0.7)
put(fx, SCORE1, crowd(2.6, 0.2, 1.3), 1.0)
put(fx, FOUL, whistle(), 0.95)
put(send, FOUL, whistle(), 0.3)
put(fx, SQUEAK2, squeak(0.3), 1.0, pan=0.1)
put(fx, LABEL2, slap(), 0.7)
put(fx, SCORE2, crowd(1.4, 0.06, 0.6, bright=1400), 0.8)  # the "ooh"
put(fx, REPLAY - 0.02, rewind(), 1.0)
put(fx, ARROW3, squeak(0.25), 1.0)
put(fx, LABEL3, slap(), 0.7)
for t in beats(15.2, ROBBED, S16):
    put(fx, t, click(5000, gain=0.25), 1.0, pan=0.3 if round(t / S16) % 2 else -0.3)
put(fx, ROBBED, stamp(0.85), 1.1)
put(fx, ROBBED, crowd(2.2, 0.1, 1.0), 0.9)
put(fx, ZIP_A, zip_(0.4, True), 1.0)
put(fx, LOCK_A, click(2500, 0.05, 0.9), 1.0)
put(fx, LOCK_A, stamp(1.5), 0.35)
for t in RUN_CUTS:
    put(fx, t - 0.12, whoosh(0.22, top=9000), 0.45)

# build: reel clicks, snare roll, riser; the kick leaves at 23.2
reel_t, gap = TEASE + 0.05, 0.11
while reel_t < REEL_STOP:
    put(fx, reel_t, click(4500, gain=0.35), 1.0)
    reel_t += gap
    gap = max(0.045, gap * 0.9) if reel_t < TEASE + 0.7 else gap * 1.12
put(fx, REEL_STOP, stamp(0.7), 0.8)
for t in beats(TEASE, KICK_OUT, BEAT / 2):
    put(drums, t, snare(0.5 + 0.3 * (t - TEASE)), 0.55)
for t in beats(KICK_OUT, REEL_STOP, S16):
    put(drums, t, snare(0.75), 0.55)
for t in beats(REEL_STOP, SILENCE, S16 / 2):
    put(drums, t, snare(0.9), 0.55)
put(fx, TEASE, riser(SILENCE - TEASE), 0.9)

# act 3: barrage whooshes; the swell after the silence goes on the post bus
for t in BARRAGE_CUTS:
    put(fx, t - 0.1, whoosh(0.18, top=9000), 0.4)
    put(fx, t, stamp(1.1), 0.35)
put(post, SWELL, reverse_swell(DROP2 - SWELL), 1.0)

# ── mix ─────────────────────────────────────────────────────────────────────
# side-chain: everything melodic ducks under the kick
duck = np.ones(N)
for t in kick_times:
    i = int(t * SR)
    n = int(0.22 * SR)
    k = np.arange(n) / n
    duck[i : i + n] = np.minimum(duck[i : i + n], 0.35 + 0.65 * k**0.7)
ir_t = t_axis(2.4)
irl = filt(RNG.standard_normal(len(ir_t)), lp=6000) * np.exp(-ir_t / 0.55)
irr = filt(RNG.standard_normal(len(ir_t)), lp=6000) * np.exp(-ir_t / 0.55)
verb = np.vstack([conv(send[0], irl), conv(send[1], irr)]) * 0.05

mix = kick_bus * 0.8 + drums + acid_bus * duck + music * duck + fx + verb * duck

# arc: act 2 sits ~2 dB under the drops so PROVE IT. lands bigger than anything before it
arc = np.interp(tt, [0, DROP1 + 1.0, WORLD, TEASE, SILENCE, DROP2, DUR], [1.0, 1.0, 0.8, 0.8, 0.95, 1.12, 1.12])
mix *= arc
mix = np.vstack([filt(mix[0], hp=28, order=3), filt(mix[1], hp=28, order=3)])

# hard stop into the silence (24.0–25.6); only the reverse swell comes back from 25.2
i0, i1 = int(SILENCE * SR), int(DROP2 * SR)
fade = int(0.006 * SR)
mix[:, i0 - fade : i0] *= np.linspace(1, 0, fade)
mix[:, i0:i1] = 0
mix += post

# master: gentle glue, last-0.6 s fade, peak-normalise (render.mjs does loudness + true peak)
end = int((DUR - 0.6) * SR)
mix[:, end:] *= np.linspace(1, 0, N - end) ** 2
p = np.percentile(np.abs(mix), 99.95)
mix = np.tanh(mix / p * 0.9) / math.tanh(0.9)
mix *= 0.89 / np.abs(mix).max()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
pcm = (np.clip(mix.T, -1, 1) * 32767).astype("<i2")
with wave.open(OUT, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"wrote {OUT}  ({DUR:.1f}s, {SR} Hz)")
