"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ThinkingOrb } from "thinking-orbs";
import { BorderBeam } from "border-beam";
import { useSnob } from "../store";
import { useUI } from "../ui";
import { getFit as getFitSafe, registerFit, type Fit } from "../data/fits";
import { CATEGORIES, INTENSITIES, PROCESSING_LINES, critique, scoreFromPalette, tierFor, type Intensity } from "../data/critic";
import { myStats } from "../data/derive";
import { DEMO_DATE, fmtShort } from "../lib/time";
import { chime, haptic, shutter, swoosh, tap, thud, tick } from "../lib/feedback";
import { FitImg, Label, Swatches, toast } from "../components/Bits";
import { Ring, Seal, Stamp } from "../components/Brand";
import { IClose, IFlip, IMirror, ITimer, IUpload, IBack, IShare, IGavel } from "../components/Icons";
import { BoxScore, CriticNotes, MarkedPhoto, useContain } from "./Breakdown";

type Step = "camera" | "critic" | "predict" | "commit" | "processing" | "reveal";

export default function Capture({ roll }: { roll: Fit[] }) {
  const ui = useUI();
  const submit = useSnob((s) => s.submit);
  const existing = useSnob((s) => s.submission);
  const criticDefault = useSnob((s) => s.criticDefault);
  const [step, setStep] = useState<Step>(existing ? "reveal" : "camera");
  const [fit, setFit] = useState<Fit | null>(null);
  const [intensity, setIntensity] = useState<Intensity>(criticDefault);
  const [prediction, setPrediction] = useState(82);
  const reduce = useReducedMotion();
  const close = useCallback(() => ui.close("capture"), [ui]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "processing") close();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [step, close]);

  const commit = () => {
    if (!fit) return;
    if (fit.user) registerFit(fit);
    submit({ fitId: fit.id, score: fit.suggestedScore, intensity, prediction, userFit: fit.user ? fit : undefined });
    setStep("processing");
  };

  const sub = existing;
  const backable = step === "critic" || step === "predict" || step === "commit";
  const back = () => setStep(step === "commit" ? "predict" : step === "predict" ? "critic" : "camera");

  return (
    <motion.div
      data-theme="dark"
      className="absolute inset-0 z-40 bg-bg text-ink overflow-hidden"
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={reduce ? { duration: 0 } : { type: "spring", damping: 32, stiffness: 300 }}
      role="dialog"
      aria-modal="true"
      aria-label="Today's fit"
    >
      {step !== "reveal" && step !== "processing" && (
        <div className="absolute left-0 right-0 z-20 flex items-center justify-between px-4 h-[52px]" style={{ top: "var(--sat)" }}>
          <button onClick={backable ? back : close} className="tap w-10 h-10 grid place-items-center -ml-1" aria-label={backable ? "Back" : "Close"}>
            {backable ? <IBack /> : <IClose />}
          </button>
          <Steps step={step} />
          <div className="w-10" />
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="absolute inset-0"
          initial={{ opacity: 0, x: step === "reveal" || step === "processing" ? 0 : 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: reduce ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {step === "camera" && <CameraStep roll={roll} fit={fit} setFit={setFit} onNext={() => setStep("critic")} />}
          {step === "critic" && fit && <CriticStep value={intensity} onChange={setIntensity} onNext={() => setStep("predict")} />}
          {step === "predict" && <PredictStep value={prediction} onChange={setPrediction} onNext={() => setStep("commit")} />}
          {step === "commit" && fit && <CommitStep fit={fit} intensity={intensity} prediction={prediction} onCommit={commit} />}
          {step === "processing" && fit && <Processing fit={fit} onDone={() => setStep("reveal")} />}
          {step === "reveal" && (sub || fit) && <Reveal onClose={close} />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function Steps({ step }: { step: Step }) {
  const order: Step[] = ["camera", "critic", "predict", "commit"];
  const i = order.indexOf(step);
  return (
    <div className="flex gap-1.5" aria-label={`Step ${i + 1} of 4`}>
      {order.map((s, k) => (
        <span key={s} className="h-[3px] w-7 transition-colors" style={{ background: k <= i ? "var(--ink)" : "var(--ink-4)" }} />
      ))}
    </div>
  );
}

/* ───────────────────────── 1. Camera ───────────────────────── */

function CameraStep({ roll, fit, setFit, onNext }: { roll: Fit[]; fit: Fit | null; setFit: (f: Fit) => void; onNext: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [timer, setTimer] = useState<0 | 3 | 10>(0);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);

  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  const startCam = async (face = facing) => {
    try {
      stream?.getTracks().forEach((t) => t.stop());
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: false });
      setStream(s);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play();
        }
      });
    } catch {
      toast("Camera unavailable here — use the demo roll or upload");
    }
  };

  const snapVideo = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const ratio = 2 / 3;
    let sw = v.videoWidth;
    let sh = v.videoHeight;
    if (sw / sh > ratio) sw = sh * ratio;
    else sh = sw / ratio;
    const c = document.createElement("canvas");
    c.width = Math.round(Math.min(720, sw));
    c.height = Math.round(c.width / ratio);
    const ctx = c.getContext("2d")!;
    if (facing === "user") {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    const f = userFitFromCanvas(c);
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setFit(f);
  };

  const shoot = () => {
    if (!stream && !fit) {
      toast("Pick a fit from the roll, upload one, or start the camera");
      return;
    }
    const go = () => {
      shutter();
      setFlash((x) => x + 1);
      if (stream) snapVideo();
      setTimeout(() => onNext(), stream ? 450 : 380);
    };
    if (timer) {
      let n = timer;
      setCount(n);
      const id = setInterval(() => {
        n -= 1;
        if (n <= 0) {
          clearInterval(id);
          setCount(null);
          go();
        } else {
          setCount(n);
          tick(0.4);
        }
      }, 1000);
    } else go();
  };

  const onFile = (file?: File | null) => {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1000 / img.height, 800 / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      setFit(userFitFromCanvas(c));
      stream?.getTracks().forEach((t) => t.stop());
      setStream(null);
      tap();
    };
    img.src = url;
  };

  return (
    <div className="absolute inset-0 flex flex-col" style={{ paddingTop: "calc(var(--sat) + 52px)", paddingBottom: "var(--sab)" }}>
      <div className="relative flex-1 mx-3 overflow-hidden bg-[#0c1330] rounded-[18px]">
        {stream ? (
          <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }} />
        ) : fit ? (
          <motion.div key={fit.id} className="absolute inset-0" initial={{ scale: 1.04, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35 }}>
            <FitImg fit={fit} className="absolute inset-0 w-full h-full" eager />
          </motion.div>
        ) : (
          <EmptyViewfinder onCamera={() => startCam()} />
        )}
        {/* the fit frame: collar to shoes */}
        <div className="absolute inset-x-0 top-[7%] border-t border-dashed border-[#eef3fb]/55 pointer-events-none">
          <span className="absolute left-3 -top-[18px] t-label text-[#eef3fb]/75" style={{ fontSize: 9 }}>
            Collar
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-[5%] border-t border-dashed border-[#eef3fb]/55 pointer-events-none">
          <span className="absolute left-3 top-1.5 t-label text-[#eef3fb]/75" style={{ fontSize: 9 }}>
            Shoes
          </span>
        </div>
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            onClick={() => {
              setTimer((t) => (t === 0 ? 3 : t === 3 ? 10 : 0));
              tap();
            }}
            className="tap h-9 px-3 rounded-full bg-[rgb(7_12_31/0.6)] backdrop-blur text-[#eef3fb] flex items-center gap-1.5 t-label"
            aria-label="Timer"
          >
            <ITimer size={16} /> {timer ? `${timer}s` : "Off"}
          </button>
          {stream && (
            <button
              onClick={() => {
                const nf = facing === "user" ? "environment" : "user";
                setFacing(nf);
                void startCam(nf);
              }}
              className="tap h-9 px-3 rounded-full bg-[rgb(7_12_31/0.6)] backdrop-blur text-[#eef3fb] flex items-center gap-1.5 t-label"
            >
              <IFlip size={16} /> Flip
            </button>
          )}
        </div>
        <AnimatePresence>
          {count != null && (
            <motion.div key={count} className="absolute inset-0 grid place-items-center pointer-events-none" initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              <span className="t-cond text-[180px] text-[#eef3fb] drop-shadow-xl">{count}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {flash > 0 && (
            <motion.div key={flash} className="absolute inset-0 bg-white pointer-events-none" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
          )}
        </AnimatePresence>
      </div>

      <div className="px-4 pt-3">
        <div className="flex items-center justify-between mb-2">
          <Label>Demo roll · pick today&apos;s fit</Label>
          <span className="t-label text-ink-3">Collar to shoes</span>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
          {roll.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                tap();
                stream?.getTracks().forEach((t) => t.stop());
                setStream(null);
                setFit(r);
              }}
              className="tap shrink-0 relative w-[52px] h-[70px] overflow-hidden"
              style={{ boxShadow: fit?.id === r.id ? "0 0 0 2px var(--bg), 0 0 0 4px var(--flare)" : undefined, margin: 4 }}
              aria-label={`Select fit: ${r.description}`}
              aria-pressed={fit?.id === r.id}
            >
              <FitImg fit={r} thumb className="w-full h-full" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-8 py-4">
        <button onClick={() => fileRef.current?.click()} className="tap w-14 flex flex-col items-center gap-1 text-ink-2" aria-label="Upload a photo">
          <IUpload size={24} />
          <span className="t-label" style={{ fontSize: 9 }}>
            Upload
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <motion.button whileTap={{ scale: 0.9 }} onClick={shoot} className="tap relative w-[78px] h-[78px] rounded-full grid place-items-center" aria-label="Take photo">
          <span className="absolute inset-0 rounded-full border-[4px] border-ink" />
          <span className={`w-[62px] h-[62px] rounded-full ${fit || stream ? "bg-flare" : "bg-ink"}`} />
        </motion.button>
        <button onClick={() => (stream ? undefined : startCam())} className="tap w-14 flex flex-col items-center gap-1 text-ink-2" aria-label="Mirror camera">
          <IMirror size={24} />
          <span className="t-label" style={{ fontSize: 9 }}>
            {stream ? "Live" : "Mirror"}
          </span>
        </button>
      </div>
    </div>
  );
}

function EmptyViewfinder({ onCamera }: { onCamera: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10">
      <svg width="90" height="210" viewBox="0 0 90 210" className="opacity-25 mb-6" aria-hidden>
        <path d="M20 4h50l14 56-10 4-6-30v70l8 100H58l-13-92-13 92H14l8-100V34l-6 30-10-4z" fill="none" stroke="#eef3fb" strokeWidth="2" strokeDasharray="5 5" />
      </svg>
      <div className="t-critic text-[26px] leading-tight text-[#eef3fb]">Show us the fit.</div>
      <div className="text-[13.5px] text-[#eef3fb]/60 mt-2 leading-snug">Mirror, timer or upload. Or pick from the demo roll below.</div>
      <button onClick={onCamera} className="tap mt-5 t-label px-4 py-2.5 rounded-full text-[#eef3fb] shadow-[inset_0_0_0_1px_rgb(238_243_251/0.4)]">
        Start camera
      </button>
    </div>
  );
}

/** Build a scorable fit from a captured/uploaded image (palette from real pixels). */
function userFitFromCanvas(c: HTMLCanvasElement): Fit {
  const ctx = c.getContext("2d")!;
  const { width: w, height: h } = c;
  const data = ctx.getImageData(Math.floor(w * 0.2), Math.floor(h * 0.12), Math.floor(w * 0.6), Math.floor(h * 0.82)).data;
  const buckets: Record<string, { n: number; r: number; g: number; b: number }> = {};
  for (let i = 0; i < data.length; i += 4 * 9) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const k = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const e = (buckets[k] ??= { n: 0, r: 0, g: 0, b: 0 });
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
  }
  const cols = Object.values(buckets)
    .sort((a, b) => b.n - a.n)
    .map((e) => [e.r / e.n, e.g / e.n, e.b / e.n]);
  const pal: number[][] = [];
  for (const col of cols) {
    if (pal.every((p) => Math.hypot(p[0] - col[0], p[1] - col[1], p[2] - col[2]) > 48)) pal.push(col);
    if (pal.length === 4) break;
  }
  const palette = pal.map((p) => "#" + p.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""));
  const url = c.toDataURL("image/jpeg", 0.82);
  const id = "u" + Date.now().toString(36);
  const s = scoreFromPalette(palette, id);
  const f: Fit = {
    id,
    src: url,
    thumb: url,
    cutout: null,
    w,
    h,
    palette,
    garments: [],
    description: "Your fit",
    styleTags: [],
    standout: s.standout,
    weakness: s.weakness,
    fix: s.fix,
    destination: "Somewhere you clearly planned for",
    standoutIdx: null,
    weaknessIdx: null,
    quality: 3,
    suggestedScore: s.score,
    season: "winter",
    user: true,
  };
  registerFit(f);
  return f;
}

/* ───────────────────────── 2. Critic ───────────────────────── */

const SAMPLES: Record<Intensity, string> = {
  supportive: "Brave choices! Let one piece lead and you're there.",
  honest: "You have taste. You've chosen to exercise about 76% of it.",
  ruthless: "The jacket has requested a transfer. Approved.",
};

function CriticStep({ value, onChange, onNext }: { value: Intensity; onChange: (v: Intensity) => void; onNext: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col px-5" style={{ paddingTop: "calc(var(--sat) + 70px)", paddingBottom: "calc(var(--sab) + 20px)" }}>
      <Label>Step 2 · Bedside manner</Label>
      <h2 className="t-display text-[38px] mt-3">
        Pick your
        <br />
        critic.
      </h2>
      <p className="text-ink-2 text-[14.5px] mt-3">Same standard. Same score. Different delivery.</p>
      <div className="mt-6 flex-1 flex flex-col" role="radiogroup">
        {INTENSITIES.map((it) => {
          const on = it.id === value;
          return (
            <button
              key={it.id}
              role="radio"
              aria-checked={on}
              onClick={() => {
                onChange(it.id);
                tap();
              }}
              className="tap text-left py-4 border-t border-line relative transition-opacity"
              style={{ opacity: on ? 1 : 0.42 }}
            >
              {on && <motion.span layoutId="critic-bar" className="absolute -left-5 top-4 bottom-4 w-[3px] bg-flare" />}
              <span className="t-display text-[28px] block">{it.name}</span>
              <span className="t-label text-ink-3 block mt-1">{it.blurb}</span>
              <p className="t-critic text-[19px] mt-2 leading-snug text-ink-2">“{SAMPLES[it.id]}”</p>
            </button>
          );
        })}
      </div>
      <button onClick={onNext} className="tap h-[54px] rounded-full bg-ink text-bg t-wide text-[13px] uppercase tracking-[0.08em]">
        Continue
      </button>
    </div>
  );
}

/* ───────────────────────── 3. Predict ───────────────────────── */

function PredictStep({ value, onChange, onNext }: { value: number; onChange: (v: number) => void; onNext: () => void }) {
  const t = tierFor(value);
  const last = useRef(value);
  return (
    <div className="absolute inset-0 flex flex-col px-5" style={{ paddingTop: "calc(var(--sat) + 70px)", paddingBottom: "calc(var(--sab) + 20px)" }}>
      <Label>Step 3 · Before the verdict</Label>
      <h2 className="t-display text-[38px] mt-3">
        Call your
        <br />
        shot.
      </h2>
      <p className="text-ink-2 text-[14.5px] mt-3">Land within two and you earn Called It. Miss by twenty and we&apos;ll all know.</p>
      <div className="flex-1 flex flex-col items-center justify-center">
        <motion.div key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="t-label text-ink-2 mb-2">
          {t.name}
        </motion.div>
        <div className="t-cond leading-[0.8]" style={{ fontSize: 190, color: value >= 90 ? "var(--flare)" : undefined }}>
          {value}
        </div>
        <div className="w-full mt-10 relative">
          <Ruler value={value} />
          <input
            type="range"
            min={30}
            max={100}
            value={value}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (v !== last.current) {
                tick(v >= 90 ? 0.6 : 0);
                last.current = v;
              }
              onChange(v);
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
            aria-label="Predicted score"
          />
        </div>
      </div>
      <button onClick={onNext} className="tap h-[54px] rounded-full bg-ink text-bg t-wide text-[13px] uppercase tracking-[0.08em]">
        Lock prediction
      </button>
    </div>
  );
}

function Ruler({ value }: { value: number }) {
  const pct = ((value - 30) / 70) * 100;
  return (
    <div className="relative h-14 select-none" aria-hidden>
      <div className="absolute inset-x-0 top-0 h-9 flex justify-between items-start">
        {Array.from({ length: 71 }, (_, i) => {
          const v = 30 + i;
          const major = v % 10 === 0;
          return <span key={v} className="w-px" style={{ height: major ? 26 : v % 5 === 0 ? 16 : 9, background: v >= 90 ? "var(--flare)" : "var(--ink-3)" }} />;
        })}
      </div>
      <div className="absolute inset-x-0 top-9 flex justify-between t-label text-ink-3" style={{ fontSize: 9 }}>
        {[30, 40, 50, 60, 70, 80, 90, 100].map((v) => (
          <span key={v}>{v}</span>
        ))}
      </div>
      <motion.div className="absolute -top-2 w-[3px] h-[42px] bg-ink -translate-x-1/2" animate={{ left: `${pct}%` }} transition={{ type: "spring", stiffness: 500, damping: 35 }} />
    </div>
  );
}

/* ───────────────────────── 4. Commit (hold) ───────────────────────── */

function CommitStep({ fit, intensity, prediction, onCommit }: { fit: Fit; intensity: Intensity; prediction: number; onCommit: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col px-5" style={{ paddingTop: "calc(var(--sat) + 70px)", paddingBottom: "calc(var(--sab) + 20px)" }}>
      <Label>Step 4 · No take-backs</Label>
      <h2 className="t-display text-[38px] mt-3">
        Make it
        <br />
        official.
      </h2>
      <div className="flex-1 flex gap-5 items-center mt-4 min-h-0">
        <div className="w-[44%] h-full max-h-[340px] relative overflow-hidden bg-bg-2">
          <FitImg fit={fit} className="absolute inset-0 w-full h-full" />
        </div>
        <div className="flex-1 flex flex-col gap-4">
          <div>
            <Label className="mb-1">Date</Label>
            <div className="t-wide text-[15px] uppercase">{fmtShort(DEMO_DATE)}</div>
          </div>
          <div>
            <Label className="mb-1">Critic</Label>
            <div className="t-wide text-[15px] uppercase">{intensity}</div>
          </div>
          <div>
            <Label className="mb-1">You called</Label>
            <div className="t-cond text-[40px] leading-none">{prediction}</div>
          </div>
          <p className="text-[13px] text-ink-2 leading-snug">One official fit per day. It counts toward every league you&apos;re in and the Chicago board.</p>
        </div>
      </div>
      <HoldButton onDone={onCommit} label="Hold to commit" />
    </div>
  );
}

function HoldButton({ onDone, label }: { onDone: () => void; label: string }) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const done = useRef(false);
  const reduce = useReducedMotion();
  const DUR = reduce ? 500 : 1100;
  const begin = () => {
    if (done.current) return;
    start.current = performance.now();
    let lastQ = 0;
    const step = (t: number) => {
      const v = Math.min(1, (t - start.current) / DUR);
      setP(v);
      const q = Math.floor(v * 6);
      if (q > lastQ) {
        lastQ = q;
        tick(v);
      }
      if (v >= 1) {
        done.current = true;
        thud();
        onDone();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  const end = () => {
    cancelAnimationFrame(raf.current);
    if (!done.current) setP(0);
  };
  return (
    <button
      onPointerDown={begin}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && begin()}
      onKeyUp={end}
      onContextMenu={(e) => e.preventDefault()}
      className="tap relative h-[58px] rounded-full overflow-hidden bg-ink-4 t-wide text-[13px] uppercase tracking-[0.08em]"
      aria-label={label}
    >
      <span className="absolute inset-y-0 left-0 bg-flare" style={{ width: `${p * 100}%`, transition: p === 0 ? "width .35s ease" : "none" }} />
      <span className="relative" style={{ color: p > 0.5 ? "var(--midnight)" : undefined }}>
        {p > 0 ? (p >= 1 ? "Committed" : "Keep holding…") : label}
      </span>
    </button>
  );
}

/* ───────────────────────── 5. Processing ───────────────────────── */

function Processing({ fit, onDone }: { fit: Fit; onDone: () => void }) {
  const reduce = useReducedMotion();
  const TOTAL = reduce ? 2600 : 7600;
  const [t, setT] = useState(0);
  const [msg, setMsg] = useState(0);
  const [boxRef, box] = useContain((fit.w || 2) / (fit.h || 3));
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => {
      const el = performance.now() - t0;
      setT(el);
      if (el >= TOTAL) {
        clearInterval(id);
        onDone();
      }
    }, 80);
    const m = setInterval(() => setMsg((x) => Math.min(PROCESSING_LINES.length - 1, x + 1)), reduce ? 300 : 780);
    return () => {
      clearInterval(id);
      clearInterval(m);
    };
  }, [TOTAL, onDone, reduce]);
  const k = t / TOTAL;
  const cut = !!fit.cutout && k > 0.14;
  const garmentsShown = fit.garments?.length ? Math.floor(Math.max(0, (k - 0.22) / 0.4) * fit.garments.length + (k > 0.22 ? 1 : 0)) : 0;
  const cats = critique(fit, fit.suggestedScore, "honest").cats;
  const orbState = k < 0.35 ? "searching" : k < 0.7 ? "solving" : "composing";

  useEffect(() => {
    if (garmentsShown > 0) tick(0.3);
  }, [garmentsShown]);

  return (
    <div className="absolute inset-0 grain bg-midnight text-[#eef3fb] flex flex-col" style={{ paddingTop: "calc(var(--sat) + 14px)", paddingBottom: "calc(var(--sab) + 18px)" }}>
      <div className="px-5 flex items-center gap-2.5 h-8">
        <ThinkingOrb state={orbState} size={20} theme="dark" aria-label="Analyzing" />
        <AnimatePresence mode="wait">
          <motion.span key={msg} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="t-label text-[#eef3fb]/80">
            {PROCESSING_LINES[msg]}
          </motion.span>
        </AnimatePresence>
      </div>
      <div ref={boxRef} className="relative flex-1 mx-5 my-4 grid place-items-center min-h-0">
        {box.w > 0 && (
          <BorderBeam size="md" colorVariant="sunset" theme="dark" active={k < 0.92} strength={0.9} style={{ width: box.w, height: box.h, borderRadius: 14 }}>
            <div className="relative overflow-hidden rounded-[14px]" style={{ width: box.w, height: box.h, background: cut ? "#c9d8ec" : "#0c1330" }}>
              <motion.div className="absolute inset-0" animate={{ opacity: cut ? 0 : 1, scale: k < 0.05 ? 1.03 : 1 }} transition={{ duration: 0.9 }}>
                <FitImg fit={fit} className="w-full h-full" eager />
              </motion.div>
              {fit.cutout && (
                <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: cut ? 1 : 0 }} transition={{ duration: 0.9 }}>
                  <FitImg fit={fit} cutout className="w-full h-full" eager position="50% 50%" />
                </motion.div>
              )}
              {!reduce && k < 0.9 && (
                <div className="absolute inset-x-0 top-0 h-[9%]" style={{ animation: "snob-scan 1.8s cubic-bezier(.5,0,.5,1) infinite" }}>
                  <div className="h-full bg-gradient-to-b from-transparent to-[rgb(255_90_44/0.28)]" />
                  <div className="h-[2px] bg-flare shadow-[0_0_14px_2px_rgba(255,90,44,.8)]" />
                </div>
              )}
              {fit.garments?.slice(0, garmentsShown).map((g, i) => (
                <GarmentBox key={i} g={g} dark={cut} />
              ))}
            </div>
          </BorderBeam>
        )}
      </div>
      <div className="px-5">
        <div className="flex items-center justify-between mb-3 h-5">
          {k > 0.3 && fit.palette?.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3">
              <Swatches colors={fit.palette} size={16} />
              <span className="t-label text-[#eef3fb]/55">{fit.palette.join("  ").toUpperCase()}</span>
            </motion.div>
          )}
        </div>
        <div className="grid grid-cols-5 gap-2">
          {CATEGORIES.map((c, i) => {
            const start = 0.5 + i * 0.07;
            const fill = Math.max(0, Math.min(1, (k - start) / 0.18));
            return (
              <div key={c.id}>
                <div className="h-[3px] bg-[#eef3fb]/15 relative overflow-hidden">
                  <div className="absolute inset-y-0 left-0 bg-[#eef3fb]" style={{ width: `${fill * cats[c.id]}%` }} />
                </div>
                <div className="t-label mt-1.5 text-[#eef3fb]/55 truncate" style={{ fontSize: 8.5 }}>
                  {c.name.split(" ")[0]}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <AnimatePresence>{k > 0.96 && <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} />}</AnimatePresence>
    </div>
  );
}

function GarmentBox({ g, dark }: { g: Fit["garments"][number]; dark: boolean }) {
  const [x, y, w, h] = g.box;
  const col = dark ? "#0a1230" : "#eef3fb";
  const c = "absolute w-2.5 h-2.5";
  return (
    <motion.div
      className="absolute"
      style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}
      initial={{ opacity: 0, scale: 1.15 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
    >
      <span className={`${c} left-0 top-0 border-l-2 border-t-2`} style={{ borderColor: col }} />
      <span className={`${c} right-0 top-0 border-r-2 border-t-2`} style={{ borderColor: col }} />
      <span className={`${c} left-0 bottom-0 border-l-2 border-b-2`} style={{ borderColor: col }} />
      <span className={`${c} right-0 bottom-0 border-r-2 border-b-2`} style={{ borderColor: col }} />
      <span className="absolute left-0 -top-[19px] t-label px-1.5 py-[2px] whitespace-nowrap" style={{ background: "var(--flare)", color: "#070c1f", fontSize: 9 }}>
        {g.label}
      </span>
    </motion.div>
  );
}

/* ───────────────────────── 6. Reveal ───────────────────────── */

function Reveal({ onClose }: { onClose: () => void }) {
  const sub = useSnob((s) => s.submission)!;
  const ui = useUI();
  const reduce = useReducedMotion();
  return <RevealInner sub={sub} fitOverride={sub.userFit} reduce={!!reduce} onClose={onClose} onShare={() => ui.open("share")} onAppeal={() => ui.open("appeal")} />;
}

function RevealInner({
  sub,
  fitOverride,
  reduce,
  onClose,
  onShare,
  onAppeal,
}: {
  sub: NonNullable<ReturnType<typeof useSnob.getState>["submission"]>;
  fitOverride?: Fit;
  reduce: boolean;
  onClose: () => void;
  onShare: () => void;
  onAppeal: () => void;
}) {
  // fit lookup (user fit registered on commit)
  const fit = fitOverride ?? getFitSafe(sub.fitId);
  const c = critique(fit, sub.score, sub.intensity, fit.id);
  const [n, setN] = useState(reduce ? sub.score : 0);
  const [landed, setLanded] = useState(reduce);
  const [hot, setHot] = useState(reduce && sub.score >= 90);
  const elite = sub.score >= 90;
  const icon = sub.score >= 95;
  const st = myStats(null);

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const D = 2700;
    const t0 = performance.now() + 250;
    let last = -1;
    const step = (t: number) => {
      const p = Math.max(0, Math.min(1, (t - t0) / D));
      const e = 1 - Math.pow(1 - p, 3.4);
      const v = Math.round(sub.score * e);
      if (v !== last) {
        if (v - last >= 1 && (p > 0.6 || v % 3 === 0)) tick(p);
        last = v;
        setN(v);
      }
      if (p < 1) raf = requestAnimationFrame(step);
      else {
        thud();
        setLanded(true);
        if (sub.score >= 90) {
          setTimeout(() => {
            setHot(true);
            chime();
          }, 380);
        }
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sub.score, reduce]);

  const words = c.headline.split(" ");
  const diff = Math.round((sub.score - st.avg30) * 10) / 10;
  const off = Math.abs(sub.prediction - sub.score);
  const bg = hot ? "#ff5a2c" : "#070c1f";
  const fg = hot ? "#070c1f" : "#eef3fb";

  return (
    <motion.div className="absolute inset-0 overflow-y-auto no-scrollbar" animate={{ backgroundColor: bg, color: fg }} transition={{ duration: 0.5 }} style={{ backgroundColor: bg, color: fg }}>
      <section className="relative min-h-full flex flex-col grain" style={{ paddingTop: "calc(var(--sat) + 8px)", paddingBottom: "calc(var(--sab) + 18px)" }}>
        <div className="flex items-center justify-between px-5 h-11">
          <span className="t-label" style={{ color: fg, opacity: 0.7 }}>
            {fmtShort(DEMO_DATE)} · Official
          </span>
          <button onClick={onClose} className="tap w-10 h-10 -mr-2 grid place-items-center" aria-label="Close">
            <IClose />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6">
          <motion.div animate={landed && !reduce ? { scale: [1.08, 1] } : undefined} transition={{ duration: 0.4 }}>
            <Ring size={262} stroke={7} value={landed ? sub.score : n} color={hot ? "#070c1f" : "var(--flare)"} track={hot ? "rgb(7 12 31 / .14)" : "rgb(238 243 251 / .1)"} duration={reduce ? 0 : 0.15}>
              <div className="flex flex-col items-center">
                <span className="t-cond leading-[0.78]" style={{ fontSize: 150 }} aria-live="polite">
                  {n}
                </span>
                <span className="t-label mt-2" style={{ color: fg, opacity: 0.6 }}>
                  out of 100
                </span>
              </div>
            </Ring>
          </motion.div>
          <AnimatePresence>
            {landed && (
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.45 }} className="mt-7 t-display text-[44px] tracking-[-0.01em]">
                {c.tier.name}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-4 min-h-[96px] max-w-[330px] text-center">
            {landed && (
              <p className="t-critic text-[24px] leading-[1.12]">
                {words.map((w, i) => (
                  <motion.span key={i} initial={{ opacity: 0, filter: "blur(4px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: reduce ? 0 : 0.35 + i * 0.07, duration: 0.3 }}>
                    {w}{" "}
                  </motion.span>
                ))}
              </p>
            )}
          </div>
        </div>
        {icon && hot && (
          <motion.div
            className="absolute right-4 top-[calc(var(--sat)+52px)]"
            initial={{ scale: 2.2, opacity: 0, rotate: -30 }}
            animate={{ scale: 1, opacity: 1, rotate: -12 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.4 }}
            onAnimationComplete={() => haptic([20, 40, 60])}
          >
            <Seal label="Icon" size={112} color="#070c1f">
              <span className="t-cond text-[34px]">{sub.score}</span>
            </Seal>
          </motion.div>
        )}
        <AnimatePresence>
          {landed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.9 }} className="px-5">
              {icon && <div className="text-center t-label mb-4" style={{ color: fg }}>Fewer than 1 in 300 fits score 95+</div>}
              <div className="grid grid-cols-2 items-center mb-5" style={{ color: fg }}>
                <div className="flex flex-col items-center justify-center min-h-[52px] pr-3" style={{ boxShadow: `1px 0 0 ${fg}33` }}>
                  {off <= 2 ? (
                    <Stamp text="Called it" color={fg} size={0.55} rotate={-4} />
                  ) : (
                    <>
                      <span className="t-cond text-[26px] leading-none">{off}</span>
                      <span className="t-label mt-1 opacity-75">off · you called {sub.prediction}</span>
                    </>
                  )}
                </div>
                <div className="flex flex-col items-center justify-center min-h-[52px] pl-3">
                  <span className="t-cond text-[26px] leading-none">
                    {diff >= 0 ? "+" : ""}
                    {diff.toFixed(1)}
                  </span>
                  <span className="t-label mt-1 opacity-75">vs your 30-day</span>
                </div>
              </div>
              <button
                onClick={() => {
                  swoosh();
                  document.getElementById("breakdown")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
                }}
                className="tap w-full h-[54px] rounded-full t-wide text-[13px] uppercase tracking-[0.08em]"
                style={{ background: fg, color: bg }}
              >
                See the breakdown
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section id="breakdown" data-theme={hot ? "light" : "dark"} className="bg-bg text-ink pt-8" style={{ paddingBottom: "calc(var(--sab) + 30px)" }}>
        <div className="px-5 flex items-baseline justify-between mb-5">
          <h3 className="t-display text-[30px]">The notes</h3>
          <span className="t-label text-ink-3">Critic · {sub.intensity}</span>
        </div>
        <div className="px-5">
          <MarkedPhoto fit={fit} maxHeight={460} />
        </div>
        <div className="px-5 mt-8">
          <Label className="mb-2">Box score</Label>
          <BoxScore cats={c.cats} />
        </div>
        <div className="px-5 mt-8">
          <CriticNotes c={c} intensity={sub.intensity} fit={fit} />
        </div>
        <div className="px-5 mt-6">
          <Label className="mb-3">Versus you</Label>
          <div className="grid grid-cols-3 border-y border-line">
            {[
              [`${diff >= 0 ? "+" : ""}${diff.toFixed(1)}`, "vs 30-day avg"],
              [sub.score >= st.pb ? "New PB" : `${st.pb - sub.score}`, sub.score >= st.pb ? "personal best" : "below your PB"],
              [`${st.history.filter((h) => h.date >= "2026-12-01" && h.score > sub.score).length + 1}${["st", "nd", "rd"][st.history.filter((h) => h.date >= "2026-12-01" && h.score > sub.score).length] ?? "th"}`, "best in December"],
            ].map(([v, k], i) => (
              <div key={k} className={`py-4 ${i ? "pl-3 border-l border-line" : ""}`}>
                <div className="t-cond text-[28px]">{v}</div>
                <div className="t-label text-ink-3 mt-1.5" style={{ fontSize: 9.5 }}>
                  {k}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="px-5 mt-8 grid grid-cols-2 gap-2.5">
          <button onClick={onAppeal} className="tap h-[52px] rounded-full t-wide text-[12px] uppercase tracking-[0.06em] flex items-center justify-center gap-2 shadow-[inset_0_0_0_1.5px_var(--ink)]">
            <IGavel size={17} /> Appeal
          </button>
          <button onClick={onShare} className="tap h-[52px] rounded-full bg-ink text-bg t-wide text-[12px] uppercase tracking-[0.06em] flex items-center justify-center gap-2">
            <IShare size={17} /> Share
          </button>
        </div>
        <div className="px-5 mt-3">
          <button onClick={onClose} className="tap w-full h-[52px] rounded-full bg-flare text-midnight t-wide text-[13px] uppercase tracking-[0.08em]">
            Done — see your friends
          </button>
        </div>
      </section>
    </motion.div>
  );
}

