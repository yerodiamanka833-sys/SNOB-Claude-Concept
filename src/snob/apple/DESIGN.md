# SNOB × Apple — interface rules

SNOB (one outfit a day, scored by a critic, judged by strangers, ranked against friends) was rebuilt in December 2026 on Apple's interface and motion principles (WWDC *Designing Fluid Interfaces*, *Principles of Great Design*, *The Details of UI Typography*). The full reference is the `apple-design` skill: `/home/user/.claude/skills/apple-design/SKILL.md`. This file is the house version.

## What stays SNOB

- **Colour.** Powder canvas (`bg-bg`), midnight ink (`text-label`), Flare as the one tint. Flare *fills* carry midnight text (`bg-tint text-on-tint`); Flare *text* uses the darker `text-tint-text` so it stays legible on powder. Positive deltas use `text-positive`.
- **The critic's voice.** Bodoni italic (`t-critic`) is reserved for the critic's own words: verdict headlines, pull quotes. Nothing else.
- **The wordmark.** `<Wordmark/>` appears once on Today (nav bar) and on splash/onboarding/recap brand moments. Not as decoration elsewhere.
- **Content rule.** Criticism is only ever about clothes and styling. Never bodies, attractiveness, ethnicity, wealth or physical traits. Photos stay collar-down; avatars are crops of fits, never faces.
- **Every feature, number, store action and data function stays.** This is a redesign of presentation and interaction, not of the product. Keep aria labels meaningful.

## What changes

### Type — system face, size-specific tracking
Use the ramp utilities from `src/app/(snob)/snob.css`, each sets family, size (rem), weight, leading and tracking together:

`t-hero` 48 · `t-large-title` 34 · `t-title-1` 28 · `t-title-2` 22 · `t-title-3` 20 · `t-headline` 17 semibold · `t-body` 17 · `t-callout` 16 · `t-subhead` 15 · `t-footnote` 13 · `t-caption-1` 12 · `t-caption-2` 11 · `t-score` rounded tabular numerals for scores (set size inline or with `text-[..]`).

- Retire the old voices in the app UI: `t-display`, `t-wide`, `t-cond`, `t-label` (mono uppercase). Sentence case, not ALL CAPS. Emphasise with weight (`font-semibold`), not size alone.
- Large display moments (the score reveal, a big headline) may use `t-hero` or a bigger inline size with `t-score`, never letter-spaced caps.
- Numbers that change or line up: add `t-num` (tabular).

### Colour tokens (Tailwind classes)
Surfaces `bg-bg` (grouped background), `bg-card`, `bg-card-2`, fills `bg-fill`, `bg-fill-2`, separators `bg-separator` / `shadow-[inset_0_-0.5px_0_var(--separator)]`, labels `text-label`, `text-label-2`, `text-label-3`, `text-label-4`, tint `bg-tint`, `text-tint-text`, `text-on-tint`, `text-positive`. Photos and dark immersive surfaces may use `#070c1f` (midnight). The Judge tab and some full-screen surfaces are scoped `data-theme="dark"`; the same tokens flip automatically.

### Layout
- Every tab is a `<Screen title="…" tabId="…">` (`src/snob/apple/Screen.tsx`): large title that collapses into a compact title under a translucent bar, scroll-edge fade instead of a hairline, re-tapping the tab scrolls to top. Bar items go in `trailing` / `leading` as `<GlassButton>`s. Use `eyebrow`/`subtitle` for date or context lines, `accessory` for a segmented control, `hero` only if the screen truly needs a custom top.
- Content sits in **inset grouped** blocks: `<Group header footer>` + `<Row>` (`Controls.tsx`), or your own `rounded-[18px] bg-card` cards inside `px-4`. 8-point spacing; 28–36px between sections. Section headers: `t-title-3` (or `t-title-2` for a screen's main sections), sentence case.
- Photos: rounded corners (`rounded-[22px]` large, `rounded-[14px]` thumbnails, `rounded-full` avatars), no hard square frames, no viewfinder brackets.
- Wayfinding: every pushed or modal surface has an obvious way out (Close/Done in a bar, swipe down).
- Simplicity, not minimalism: most important thing most obvious. Cut ornament (tickers, stamps, scanlines, grain) unless it carries meaning; a stamp may stay where it *is* the verdict.

### Materials
`material-thin` / `material-regular` / `material-thick` + `material-edge` (bright top edge + shadow) for floating chrome only: bars, floating buttons, HUDs, overlays on photos. Never stack a light material on another. Text on materials is `font-semibold` and full-contrast. Cards in content are solid `bg-card`, not glass.

### Motion — springs, interruptible, from the current value
Import from `src/snob/apple/motion.ts`:
- `springs.ui` (default, no overshoot), `springs.snappy` (selection, toggles), `springs.move`, `springs.sheet`, `springs.sheetFlick`, `springs.flick` (bounce only after a flick/throw), `springs.surface` (large surfaces).
- `project(velocity)` (Apple's momentum projection), `rubberband(overshoot, dimension)`, `nearest(points, value)`, `VelocityTracker`.
- Gesture-driven things use motion values + pointer events (`setPointerCapture`, respect the grab offset), project the release, snap to the nearest target, and hand the release velocity to the spring (`animate(mv, target, { ...springs.flick, velocity })`). Never lock input during a transition.
- Enter and exit along the same path; things open from their trigger (`transform-origin`).
- No CSS keyframes for anything a user can touch. No infinite decorative loops (pulsing rings, marquees). A live dot may stay, static or a gentle opacity change.
- Reduced motion: `useReducedMotion()` → replace slides/springs with ~200ms opacity fades; keep feedback.

### Feedback
- Press feedback on pointer-down: the `press` utility (scale 0.97) for buttons/cards, `press-row` for list rows, or `<Button>`/`<GlassButton>`/`<Row onPress>` which already do it.
- Sound/haptics (`../lib/feedback`): `tap()` on commit (Button/Row/GlassButton already call it, do not double up), `swoosh` on a vote, `chime` for big moments, `thud` for a verdict landing. Fire on the same frame as the visual. Utility first: not on every hover.
- Status / completion / warning / error: `toast(text, "ink" | "flare")` for completion and status HUDs.

## Primitives (`src/snob/apple/`)

| File | Exports |
|---|---|
| `Screen.tsx` | `Screen` (large-title tab screen) |
| `Sheet.tsx` | `Sheet` (props: `open, onClose, children, height, detents: ("medium"\|"large")[], dark, label, title, leading, trailing, header`), `SheetBar` |
| `Controls.tsx` | `Button` (variants `filled` `tinted` `gray` `plain` `ink` `glass`; sizes `sm` `md` `lg`; `icon`), `GlassButton`, `SegmentedControl`, `Switch`, `Group`, `Row`, `IconTile`, `toast`, `Toasts` |
| `Symbols.tsx` | SF-style symbols: `SToday SRanks SJudge SYou SCamera SGear SEllipsis SXmark SCheck SStar SUndo SChevronRight SChevronLeft SShare SPlus SFlame` (`size`, `filled`) |
| `motion.ts` | `springs`, `fade`, `project`, `rubberband`, `nearest`, `VelocityTracker` |

`../components/Bits.tsx` re-exports `Sheet`, `toast`, `Toasts`, and maps its legacy `Button`/`Segmented`/`Label`/`SectionHead`/`TierTag`/`ScoreNum` onto the new look, so legacy imports keep working. Prefer the `apple/` primitives in new code. `FitImg`, `Frame`, `Avatar`, `Swatches`, `useCountUp`, `Portal` stay in `Bits.tsx`. Existing icons in `../components/Icons.tsx` may still be used.
