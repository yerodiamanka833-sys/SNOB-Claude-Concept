"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AgentThinking,
  type AgentThinkingVariant,
} from "@/components/application/agent-thinking/agent-thinking";
import { ComposerLoader } from "@/components/application/composer-loader/composer-loader";
import { DataTableExample } from "@/components/application/data-table/data-table";
import { cx } from "@/utils/cx";

/* Three free BoardUI pieces: Agent Thinking + Composer Loader wrapped around a prompt
   (the Chat Starter's loading states), and the Data Table. Replies are canned: no
   provider key, no network. */

const STEPS = [
  "Reading the outfit",
  "Checking proportions",
  "Weighing the palette",
  "Drafting a verdict",
];
const VARIANTS: AgentThinkingVariant[] = ["wave", "spin", "stars", "infinity"];
const REPLIES = [
  "The camel overcoat is doing the heavy lifting. Swap the white sneakers for a loafer and the whole look sharpens.",
  "Good proportions: cropped jacket, full-length trouser. One accessory too many. Lose the second chain.",
  "Tonal greys read considered. A single rust or olive layer would give the eye somewhere to land.",
];

export function BoardUIDemo() {
  const [tab, setTab] = useState<"composer" | "table">("composer");
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Theme + reduced motion arrive from the parent lab page.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "ui-lab-prefs")
        return;
      document.documentElement.classList.toggle("dark", !!e.data.dark);
      document.documentElement.dataset.reducedMotion = e.data.reduced
        ? "true"
        : "false";
      setReduced(!!e.data.reduced);
    };
    addEventListener("message", onMsg);
    parent.postMessage({ type: "boardui-frame-ready" }, location.origin);
    return () => removeEventListener("message", onMsg);
  }, []);

  // Report height so the lab can size the frame without a scrollbar.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      parent.postMessage(
        {
          type: "boardui-frame-height",
          h: Math.ceil(el.getBoundingClientRect().height),
        },
        location.origin,
      ),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={root} className="p-1 font-sans text-text-primary">
      <div
        role="tablist"
        aria-label="BoardUI demos"
        className="mb-4 inline-flex rounded-full border border-separator-border p-0.5 text-sm"
      >
        {(["composer", "table"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx(
              "rounded-full px-3.5 py-1 font-medium transition-colors",
              tab === t
                ? "bg-background-tertiary-default text-text-primary"
                : "text-text-tertiary hover:text-text-secondary",
            )}
          >
            {t === "composer"
              ? "Agent Thinking + Composer Loader"
              : "Data Table"}
          </button>
        ))}
      </div>
      {tab === "composer" ? (
        <ComposerDemo reduced={reduced} />
      ) : (
        <DataTableExample pageSize={5} showSizeToggle={false} />
      )}
    </div>
  );
}

function ComposerDemo({ reduced }: { reduced: boolean }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [variant, setVariant] = useState<AgentThinkingVariant>("wave");
  const n = useRef(0);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(
      () => setStep((s) => Math.min(s + 1, STEPS.length - 1)),
      900,
    );
    const done = setTimeout(() => {
      setBusy(false);
      setAnswer(REPLIES[n.current++ % REPLIES.length]);
    }, 3800);
    return () => {
      clearInterval(t);
      clearTimeout(done);
    };
  }, [busy]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setAnswer(null);
    setStep(0);
    setBusy(true);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-tertiary">
        Indicator:
        {VARIANTS.map((v) => (
          <button
            key={v}
            onClick={() => setVariant(v)}
            aria-pressed={variant === v}
            className={cx(
              "rounded-md border px-2 py-0.5 capitalize",
              variant === v
                ? "border-border-button-hover text-text-primary"
                : "border-separator-border",
            )}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="min-h-[84px] rounded-xl border border-separator-border bg-background-secondary-default px-4 py-3 text-sm leading-relaxed">
        {busy ? (
          <AgentThinking
            variant={variant}
            label={STEPS[step]}
            shimmer={!reduced}
            showTimer
          />
        ) : answer ? (
          <p>{answer}</p>
        ) : (
          <>
            <AgentThinking
              variant={variant}
              label="Idle preview"
              shimmer={!reduced}
              showTimer={false}
            />
            <p className="mt-1 text-text-tertiary">
              Ask about an outfit. The stylist only talks about clothes.
            </p>
          </>
        )}
      </div>

      <ComposerLoader active={busy} radius={22} bloomOnly={reduced}>
        <form
          onSubmit={submit}
          className="flex items-center gap-2 py-1.5 pl-4 pr-1.5"
        >
          <label htmlFor="bui-prompt" className="sr-only">
            Ask the stylist
          </label>
          <input
            id="bui-prompt"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Does a barn jacket work over a hoodie?"
            className="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-placeholder"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-accent-500 px-3.5 py-1.5 text-sm font-medium text-white transition-opacity disabled:opacity-50"
          >
            {busy ? "Thinking" : "Ask"}
          </button>
        </form>
      </ComposerLoader>
    </div>
  );
}
