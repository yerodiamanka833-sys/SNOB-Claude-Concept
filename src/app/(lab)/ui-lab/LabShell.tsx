"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/* Lab-wide state: dark mode (class on <html>) + reduced motion (OS setting, with an in-page override for testing). */

type LabCtx = { dark: boolean; reduced: boolean };
const Ctx = createContext<LabCtx>({ dark: false, reduced: false });
export const useLab = () => useContext(Ctx);

export function LabShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  const [osReduced, setOsReduced] = useState(false);
  const [forceReduced, setForceReduced] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setOsReduced(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  const reduced = osReduced || forceReduced;
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reduced ? "true" : "false";
  }, [reduced]);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ui-lab-theme", next ? "dark" : "light");
    } catch {}
  };

  return (
    <Ctx.Provider value={{ dark, reduced }}>
      <div className="min-h-dvh bg-background text-foreground">
        <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
            <div>
              <h1 className="text-base font-semibold tracking-tight">UI Lab</h1>
              <p className="text-xs text-muted-foreground">One working piece from each library · free / open-source tiers only</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setForceReduced((v) => !v)}
                aria-pressed={reduced}
                disabled={osReduced}
                title={osReduced ? "Your OS asks for reduced motion" : "Simulate prefers-reduced-motion"}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted disabled:opacity-60"
              >
                Reduced motion: {reduced ? (osReduced ? "on (OS)" : "on") : "off"}
              </button>
              <button onClick={toggleDark} aria-pressed={dark} className="rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background">
                {dark ? "Light" : "Dark"} mode
              </button>
              <a href="/" className="rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                ← SNOB
              </a>
            </div>
          </div>
        </header>
        <main className="mx-auto grid max-w-6xl gap-5 px-5 py-8 md:grid-cols-2">{children}</main>
      </div>
    </Ctx.Provider>
  );
}

export function Demo({ lib, title, license, cmd, children, wide }: { lib: string; title: string; license: string; cmd: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground ${wide ? "md:col-span-2" : ""}`}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{lib}</div>
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">{license}</span>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">{children}</div>
      <code className="block truncate border-t border-border bg-muted/50 px-5 py-2 font-mono text-[11px] text-muted-foreground" title={cmd}>
        {cmd}
      </code>
    </section>
  );
}
