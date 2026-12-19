"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";
import { MotionConfig as FramerMotionConfig } from "framer-motion";

/* Lab-wide state: dark mode (class on <html>) + reduced motion (OS setting, with an in-page override for testing). */

type LabCtx = { dark: boolean; reduced: boolean };
const Ctx = createContext<LabCtx>({ dark: false, reduced: false });
export const useLab = () => useContext(Ctx);

/* Demo bodies render after hydration: several libraries read prefers-reduced-motion (or
   Math.random) during render, which would make server and client markup disagree. */
const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function LabShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  const [osReduced, setOsReduced] = useState(false);
  const [forceReduced, setForceReduced] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    document.documentElement.dataset.theme =
      document.documentElement.classList.contains("dark") ? "dark" : "light";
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
    document.documentElement.dataset.theme = next ? "dark" : "light"; // Arc UI's dark tokens key off data-theme
    try {
      localStorage.setItem("ui-lab-theme", next ? "dark" : "light");
    } catch {}
  };

  // "always" makes motion / framer-motion components skip transform animations when the lab's override is on.
  const motionPref = reduced ? "always" : "user";

  return (
    <Ctx.Provider value={{ dark, reduced }}>
      <MotionConfig reducedMotion={motionPref}>
        <FramerMotionConfig reducedMotion={motionPref}>
          <div className="min-h-dvh bg-background text-foreground">
            <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
                <div>
                  <h1 className="text-base font-semibold tracking-tight">
                    UI Lab
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    One working piece from each library · free / open-source
                    tiers only
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setForceReduced((v) => !v)}
                    aria-pressed={reduced}
                    disabled={osReduced}
                    title={
                      osReduced
                        ? "Your OS asks for reduced motion"
                        : "Simulate prefers-reduced-motion"
                    }
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted disabled:opacity-60"
                  >
                    Reduced motion:{" "}
                    {reduced ? (osReduced ? "on (OS)" : "on") : "off"}
                  </button>
                  <button
                    onClick={toggleDark}
                    aria-pressed={dark}
                    className="rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background"
                  >
                    {dark ? "Light" : "Dark"} mode
                  </button>
                  <a
                    href="/"
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                  >
                    ← SNOB
                  </a>
                </div>
              </div>
            </header>
            <main className="mx-auto grid max-w-6xl gap-5 px-5 py-8 md:grid-cols-2">
              {children}
            </main>
          </div>
        </FramerMotionConfig>
      </MotionConfig>
    </Ctx.Provider>
  );
}

export function Demo({
  lib,
  title,
  license,
  cmd,
  children,
  wide,
}: {
  lib: string;
  title: string;
  license: string;
  cmd: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const hydrated = useHydrated();
  return (
    <section
      className={`flex flex-col rounded-2xl border border-border bg-card text-card-foreground ${wide ? "md:col-span-2" : ""}`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {lib}
          </div>
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
          {license}
        </span>
      </div>
      <div className="flex min-h-40 flex-1 items-center justify-center p-6">
        {hydrated ? children : null}
      </div>
      <code
        className="block truncate rounded-b-2xl border-t border-border bg-muted/50 px-5 py-2 font-mono text-[11px] text-muted-foreground"
        title={cmd}
      >
        {cmd}
      </code>
    </section>
  );
}
