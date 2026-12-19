/** Haptic-inspired feedback: vibration where supported + tiny synthesized sounds. */
let soundOn = true;
let ctx: AudioContext | null = null;

export function setSoundEnabled(v: boolean) {
  soundOn = v;
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = C ? new C() : null;
    }
    if (ctx && ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function haptic(pattern: number | number[] = 8) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
  } catch {
    /* noop */
  }
}

function blip(freq: number, dur: number, vol: number, type: OscillatorType = "sine", glideTo?: number) {
  if (!soundOn) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Counter tick — a dry, clicky "mechanical scoreboard" sound. */
export function tick(intensity = 0) {
  blip(2200 + intensity * 900, 0.022, 0.035, "square");
  haptic(4);
}

export function tap() {
  blip(1400, 0.03, 0.03, "triangle");
  haptic(6);
}

export function thud() {
  blip(140, 0.32, 0.22, "sine", 48);
  blip(880, 0.08, 0.04, "triangle");
  haptic([18, 30, 40]);
}

export function chime() {
  blip(988, 0.35, 0.06, "sine");
  setTimeout(() => blip(1318, 0.5, 0.05, "sine"), 90);
  setTimeout(() => blip(1976, 0.7, 0.035, "sine"), 190);
  haptic([10, 40, 10, 40, 60]);
}

export function swoosh(dir: 1 | -1 = 1) {
  blip(dir > 0 ? 520 : 380, 0.14, 0.04, "sine", dir > 0 ? 980 : 180);
  haptic(10);
}

export function shutter() {
  if (soundOn) {
    const a = ac();
    if (a) {
      const len = Math.floor(a.sampleRate * 0.09);
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = a.createBufferSource();
      const g = a.createGain();
      g.gain.value = 0.18;
      s.buffer = buf;
      s.connect(g).connect(a.destination);
      s.start();
    }
  }
  haptic(14);
}
