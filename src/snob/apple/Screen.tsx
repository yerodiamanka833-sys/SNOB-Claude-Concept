"use client";
/**
 * A tab's screen: large title that scrolls up under a translucent bar, where a
 * compact title takes over. No hairline under the bar: the material fades in
 * only once content actually passes beneath it, with a soft blurred edge.
 * Pulling down past the top stretches the large title a little, like iOS.
 */
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";

export type ScreenHandle = { scrollToTop: () => void };

export const Screen = forwardRef<
  ScreenHandle,
  {
    title: string;
    /** smaller line above the large title (date, context) */
    eyebrow?: ReactNode;
    /** line under the large title */
    subtitle?: ReactNode;
    leading?: ReactNode;
    trailing?: ReactNode;
    /** sits under the large title, scrolls with content (e.g. a segmented control) */
    accessory?: ReactNode;
    /** replace the large title block entirely (keeps the collapsing bar) */
    hero?: ReactNode;
    children: ReactNode;
    className?: string;
    /** extra bottom space so content clears the floating tab bar */
    bottomInset?: number;
    /** tapping this tab again while it is open scrolls back to the top */
    tabId?: string;
  }
>(function Screen({ title, eyebrow, subtitle, leading, trailing, accessory, hero, children, className = "", bottomInset = 104, tabId }, ref) {
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scroller });
  const [compact, setCompact] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setCompact(v > 44));
  const material = useTransform(scrollY, [8, 40], [0, 1]);
  const stretch = useTransform(scrollY, [-120, 0], [1.1, 1], { clamp: true });

  useEffect(() => {
    if (!tabId) return;
    const f = (e: Event) => (e as CustomEvent).detail === tabId && scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
    window.addEventListener("snob:top", f);
    return () => window.removeEventListener("snob:top", f);
  }, [tabId]);

  useImperativeHandle(ref, () => ({
    scrollToTop: () => scroller.current?.scrollTo({ top: 0, behavior: "smooth" }),
  }));

  return (
    <div className={`absolute inset-0 ${className}`}>
      <div ref={scroller} className="absolute inset-0 overflow-y-auto overscroll-contain no-scrollbar" style={{ paddingBottom: `calc(var(--sab) + ${bottomInset}px)` }}>
        <div style={{ height: "calc(var(--sat) + 44px)" }} aria-hidden />
        {hero ?? (
          <motion.header className="px-5 pt-1 pb-3 origin-left" style={{ scale: stretch }}>
            {eyebrow && <div className="t-footnote font-semibold text-label-2 mb-0.5">{eyebrow}</div>}
            <h1 className="t-large-title text-label">{title}</h1>
            {subtitle && <div className="t-subhead text-label-2 mt-1">{subtitle}</div>}
          </motion.header>
        )}
        {accessory && <div className="px-5 pb-3">{accessory}</div>}
        {children}
      </div>

      {/* compact bar */}
      <div className="absolute left-0 right-0 top-0 z-20 pointer-events-none" style={{ height: "calc(var(--sat) + 44px)" }}>
        <motion.div
          className="absolute inset-0 material-regular"
          style={{ opacity: material, maskImage: "linear-gradient(to bottom, black 72%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, black 72%, transparent)", height: "calc(100% + 14px)" }}
          aria-hidden
        />
        <div className="absolute left-0 right-0 bottom-0 h-11 grid grid-cols-[1fr_auto_1fr] items-center px-3 gap-2">
          <div className="justify-self-start pointer-events-auto flex items-center gap-1">{leading}</div>
          <motion.div
            className="t-headline text-label truncate"
            initial={false}
            animate={{ opacity: compact ? 1 : 0, y: compact ? 0 : 6 }}
            transition={{ type: "spring", visualDuration: 0.25, bounce: 0 }}
            aria-hidden={!compact}
          >
            {title}
          </motion.div>
          <div className="justify-self-end pointer-events-auto flex items-center gap-1.5">{trailing}</div>
        </div>
      </div>
    </div>
  );
});
