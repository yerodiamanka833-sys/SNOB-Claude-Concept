"use client";
import { useEffect, useState } from "react";
import { ThinkingOrb, type OrbState } from "thinking-orbs";
import { BorderBeam } from "border-beam";
import { useLab } from "../LabShell";

const STATES: OrbState[] = [
  "working",
  "searching",
  "solving",
  "listening",
  "connecting",
  "composing",
  "breathing",
  "weaving",
  "shaping",
];

/** ThinkingOrb that switches states: auto-cycles, or pick one. Paused under reduced motion. */
export function OrbDemo() {
  const { dark, reduced } = useLab();
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || reduced) return;
    const t = setInterval(() => setI((x) => (x + 1) % STATES.length), 2600);
    return () => clearInterval(t);
  }, [auto, reduced]);
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex items-end gap-6">
        <ThinkingOrb
          state={STATES[i]}
          size={64}
          theme={dark ? "dark" : "light"}
          paused={reduced}
          aria-label={`Assistant is ${STATES[i]}`}
        />
        <ThinkingOrb
          state={STATES[i]}
          size={20}
          theme={dark ? "dark" : "light"}
          paused={reduced}
          aria-hidden
        />
      </div>
      <div className="text-sm font-medium capitalize" aria-live="polite">
        {STATES[i]}…
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {STATES.map((s, k) => (
          <button
            key={s}
            onClick={() => {
              setAuto(false);
              setI(k);
            }}
            aria-pressed={k === i}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${k === i ? "bg-foreground text-background" : "border border-border hover:bg-muted"}`}
          >
            {s}
          </button>
        ))}
        <button
          onClick={() => setAuto((a) => !a)}
          className="rounded-full px-2.5 py-1 text-[11px] font-medium text-muted-foreground underline underline-offset-2"
        >
          {auto ? "stop cycling" : "auto-cycle"}
        </button>
      </div>
      {reduced && (
        <p className="text-xs text-muted-foreground">
          Reduced motion: the orb holds a still frame.
        </p>
      )}
    </div>
  );
}

/** BorderBeam around a prompt input. The beam runs while the field is focused or a request is "thinking". */
export function PromptDemo() {
  const { dark, reduced } = useLab();
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const submit = () => {
    if (!value.trim()) return;
    setBusy(true);
    setAnswer(null);
    setTimeout(() => {
      setBusy(false);
      setAnswer(
        "Camel overcoat, cream knit, dark straight denim, white leather sneakers. Let the coat do the talking.",
      );
    }, 1800);
  };
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <BorderBeam
        size="md"
        colorVariant="sunset"
        theme={dark ? "dark" : "light"}
        active={!reduced && (focused || busy)}
        className="rounded-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-2 rounded-2xl border border-border bg-background p-2 pl-4"
        >
          <label htmlFor="lab-prompt" className="sr-only">
            Ask the stylist
          </label>
          <input
            id="lab-prompt"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="What should I wear to a gallery opening?"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {busy ? (
            <ThinkingOrb
              state="composing"
              size={20}
              theme={dark ? "dark" : "light"}
              paused={reduced}
              aria-label="Thinking"
            />
          ) : null}
          <button
            type="submit"
            disabled={busy || !value.trim()}
            className="rounded-xl bg-foreground px-3 py-2 text-xs font-semibold text-background disabled:opacity-40"
          >
            Ask
          </button>
        </form>
      </BorderBeam>
      <p className="min-h-10 text-sm text-muted-foreground" aria-live="polite">
        {answer ?? (busy ? "Thinking…" : "Focus the field to light the beam.")}
      </p>
    </div>
  );
}
