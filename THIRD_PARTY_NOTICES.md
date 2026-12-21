# Third-party notices

Source code copied into this repository by the UI library installers (shadcn registries, the BoardUI CLI,
Transitions.dev) mostly arrived without per-file licence headers. Nothing was stripped. This file records where
each piece came from and the licence it was offered under, so the MIT condition ("include the copyright notice
and permission notice in all copies or substantial portions") travels with the code.

Only free tiers were installed. Nothing marked Pro, paid, or token-gated is included.

## Copied source (lives in this repo)

| Library | Where it lives | Licence | Copyright / source |
| --- | --- | --- | --- |
| shadcn/ui (base-nova button, `cn`) | `src/components/ui/button.tsx`, `src/lib/utils.ts` | MIT | © shadcn — ui.shadcn.com |
| Evil Charts | `src/components/evilcharts/**` | MIT | © Evil Charts authors — github.com/legions-developer/evilcharts |
| beUI | `src/components/motion/**`, `src/lib/{ease,sound,audio-context,i18n,layers,presence-gate,scroll-lock,touch,merge-refs,focusable,dev-warn}.*`, `src/lib/hooks/**`, `src/lib/sounds/**` | MIT | © beUI authors — beui.dev |
| Bencho (free blocks: Like, Liquid toggle) | `src/components/bencho/**` | MIT | Copyright (c) 2026 Lorenzo Cabra — bencho.dev/licence |
| Arc UI (free tier: foundation, hold-to-confirm) | `src/components/arc/**` | MIT | © Arc UI authors — uiarc.dev. `foundation.css` edited: `:root` selectors scoped to `.arc-scope` |
| affectUI (free: reaction-bar, number-ticker) | `src/components/ui/reaction-bar.tsx`, `src/components/ui/number-ticker.tsx` | MIT | © affectUI authors — affectui.com |
| BoardUI (free source) | `src/components/{application,base,foundations}/**`, `src/styles/**`, `src/utils/**`, `src/hooks/use-count-up.ts`, `src/app/api/chat/route.ts`, `public/{ai-chat,avatars,brand,carousel,templates}/**` | MIT | © BoardUI — boardui.com/license ("The Free source is published on GitHub under the MIT licence") |
| Kobra (free components) | `src/components/ui/{input-otp,navigation-menu,morphing-icons,copy-check,command-menu,conversation,halftone-dots,sound}.tsx` | Free, no account; **no licence text published** (kobra.systems/license returns 404) | © Kobra — kobra.systems. Treat as "free to use" per the site, not as MIT |
| Transitions.dev (free recipes) | `transitions/**`, `src/app/(lab)/ui-lab/transitions.css` | Transitions.dev licence (free for commercial use; not to be repackaged as a competing library) — **not MIT** | © Transitions.dev — transitions.dev |
| React Bits (Grainient, Counter, TiltedCard) | `src/vendor/react-bits/**` | **MIT + Commons Clause** — free to use inside an application; the components themselves may not be sold or redistributed as a library. **Not plain MIT** | Copyright (c) 2026 David Haz — github.com/DavidHDev/react-bits. Licence text in `src/vendor/react-bits/LICENSE.md` |
| KokonutUI (receipt-printer, particle-button; invite-pass adapted from boarding-pass) | `src/vendor/kokonutui/**` | MIT | Copyright (c) 2025 kokonutUI — github.com/kokonut-labs/kokonutui. Licence text in `src/vendor/kokonutui/LICENSE`. Each file notes what SNOB changed |
| Watermelon UI (floating-label input; hero-35 motion) | `src/vendor/watermelon/**` | MIT | Copyright (c) 2026 Watermelon Platform Contributors — github.com/WatermelonCorp/watermelon-platform. Licence text in `src/vendor/watermelon/LICENSE` |

Some BoardUI files (`token-input`) note behaviour ported from vercel-labs/ui under Apache-2.0; those notes are kept in place.

## npm dependencies (licences ship inside `node_modules`)

| Package | Licence | Copyright |
| --- | --- | --- |
| thinking-orbs, border-beam, voice-glow, bot-avatars, liquid-gooey, metal-fx, img-fx (Libraries.dev) | MIT | Copyright (c) 2026 Jakub Antalik |
| recharts | MIT | Copyright (c) 2015-present recharts |
| motion | MIT | Copyright (c) 2024 Motion B.V. |
| framer-motion | MIT | Copyright (c) 2018 Framer B.V. |
| @tanstack/react-table | MIT | Copyright (c) 2016 Tanner Linsley |
| lucide-react | ISC | Copyright (c) Lucide Icons and Contributors |
| react-aria-components (BoardUI dependency) | Apache-2.0 | Adobe |
| ai, @ai-sdk/* (BoardUI agent runtime; unused without a key) | Apache-2.0 | Copyright 2023 Vercel, Inc. |
| @remixicon/react (BoardUI dependency) | Remix Icon License 1.0 — free in products, no standalone icon sales; **not MIT** | Copyright (c) 2017–2026 Remix Design |
| @fontsource-variable/inter, archivo, bodoni-moda, jetbrains-mono | SIL Open Font License 1.1 | respective type designers |
| @vercel/blob (jury storage) | Apache-2.0 | Copyright Vercel, Inc. |
| animejs (jury headline and label motion) | MIT | Copyright (c) 2025 Julian Garnier |
| echarts (jury "where you split" chart) | Apache-2.0 | Copyright The Apache Software Foundation. Its NOTICE file ships in `node_modules/echarts/NOTICE` |

Static instances of Archivo, Bodoni Moda and JetBrains Mono (for the jury
share card) live in `src/jury/fonts/`, with their OFL texts and a note on how
they were cut.

## MIT licence text

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Photo credits for the SNOB app are in `PHOTO_CREDITS.md`.
