"use client";
/**
 * Text motion built on Anime.js (MIT, https://animejs.com).
 *
 * - <SplitChars>: splits a headline into characters and rises them out of a
 *   clipped line one after another.
 * - <Scramble>: decodes a mono label from noise into its text.
 *
 * Both render plain text first and skip the effect under reduced motion. The
 * scenes using them only mount after hydration, so the layout effect hides the
 * text before the first paint and there is no flash.
 */
import { animate, scrambleText, splitText, stagger, utils } from "animejs";
import { useLayoutEffect, useRef, type CSSProperties } from "react";

const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type SplitProps = {
  text: string;
  className?: string;
  style?: CSSProperties;
  as?: "div" | "span";
  /** seconds */
  delay?: number;
  /** ms between characters */
  step?: number;
  from?: "first" | "center" | "last";
  /** Render a trailing coloured full stop. */
  dot?: string;
};

export function SplitChars({ text, className, style, as = "div", delay = 0, step = 34, from = "first", dot }: SplitProps) {
  const ref = useRef<HTMLDivElement & HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const split = splitText(el, { words: { wrap: "clip" }, chars: true });
    utils.set(split.chars, { y: "110%", rotate: 8 });
    const anim = animate(split.chars, {
      y: "0%",
      rotate: 0,
      duration: 900,
      ease: "out(4)",
      delay: stagger(step, { start: delay * 1000, from }),
    });
    return () => {
      anim.revert();
      split.revert();
    };
  }, [text, delay, step, from, dot]);
  const Tag = as;
  return (
    <Tag ref={ref} className={className} style={style}>
      {text}
      {dot ? <span style={{ color: dot }}>.</span> : null}
    </Tag>
  );
}

type ScrambleProps = {
  text: string;
  className?: string;
  style?: CSSProperties;
  /** seconds */
  delay?: number;
};

export function Scramble({ text, className, style, delay = 0 }: ScrambleProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const anim = animate(el, {
      textContent: scrambleText({ chars: "uppercase", revealRate: 70, settleDuration: 260, cursor: false }),
      delay: delay * 1000,
    });
    return () => {
      anim.revert();
      el.textContent = text;
    };
  }, [text, delay]);
  return (
    <span className={className} style={style}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {text}
      </span>
    </span>
  );
}
