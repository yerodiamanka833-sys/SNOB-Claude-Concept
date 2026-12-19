# Setup log: UI libraries (free tiers only)

Every install command run for this project, in order, including the ones that failed. Commands ran from
`SNOB-Claude-Concept/`. Wrappers such as `timeout` and `2>&1` are left out. Nothing was bought, and no trial,
signup or licence token was used at any point.

## 1. Project

`/home/user` was not a React project, so a fresh Next.js app was scaffolded here (npm package names can't contain
capitals, so the package is named `snob-claude-concept`):

```
npx -y create-next-app@latest SNOB-Claude-Concept --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack --yes
npx -y create-next-app@latest snob-claude-concept --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack --yes
npx -y shadcn@latest init -d
```

Result: Next.js 16.5.3, React 19.3.1, Tailwind v4, shadcn 4.24.1 (style `base-nova`). The libraries live in the
`src/app/(lab)` route group (stylesheet `src/app/(lab)/lab.css`), so none of their CSS reaches the SNOB app.

## 2. Skills

```
npx -y skills@latest add Jakubantalik/transitions.dev -a claude-code -y
npx -y skills@latest add Jakubantalik/Libraries.dev -a claude-code -y
```

## 3. MCP servers (all three succeeded; project scope, written to `.mcp.json`)

```
claude mcp add --scope project --transport http beui https://mcp.beui.dev/mcp
claude mcp add --scope project --transport http evilcharts https://evilcharts.com/mcp
claude mcp add --scope project --transport http affectui https://www.affectui.com/api/mcp
```

## 4. Libraries

Libraries.dev:
```
npm install thinking-orbs border-beam voice-glow bot-avatars liquid-gooey metal-fx img-fx
```

Evil Charts:
```
npm install recharts
npx -y shadcn@latest add @evilcharts/recharts-area-chart @evilcharts/recharts-bar-chart @evilcharts/recharts-line-chart -y
```

beUI (the first command failed because `@beui/button` doesn't exist; Button ships as variant slugs, so `button-base` was
used. The rerun answered "no" to overwriting shadcn's `src/lib/utils.ts`):
```
npx -y shadcn@latest add @beui/button @beui/bottom-sheet @beui/animated-toast-stack -y
yes n | npx -y shadcn@latest add @beui/button-base @beui/bottom-sheet @beui/animated-toast-stack
```

Bencho (`liquid-toggle.json` returns 404; the block's registry slug is `liq-toggle`):
```
npm install framer-motion lucide-react
npx -y shadcn@latest add https://bencho.dev/r/like.json https://bencho.dev/r/liquid-toggle.json
npx -y shadcn@latest add https://bencho.dev/r/like.json https://bencho.dev/r/liq-toggle.json
```

Arc UI, free tier:
```
npx -y shadcn@latest add @uiarc/arc-foundation
npx -y shadcn@latest add @uiarc/hold-to-confirm
```

affectUI, free items:
```
npx -y shadcn@latest add https://www.affectui.com/r/reaction-bar.json https://www.affectui.com/r/number-ticker.json
```

Kobra, its 11 free components. The batch failed on a paid dependency, so each one was then added on its own:
```
npx -y shadcn@latest add @kobra/input-otp @kobra/navigation-menu @kobra/video @kobra/carousel @kobra/ai-editor @kobra/morphing-icons @kobra/command-menu @kobra/toast @kobra/conversation @kobra/halftone-dots @kobra/sound
npx -y shadcn@latest add @kobra/<name>      # once per component
```
Installed: input-otp, navigation-menu, morphing-icons, command-menu, conversation, halftone-dots, sound.
Skipped: video, carousel, ai-editor and toast, each because it pulls in a paid Kobra dependency (tooltip, button,
streaming-text and alert respectively).

BoardUI. Node's built-in fetch ignores HTTPS_PROXY in this sandbox, so `NODE_USE_ENV_PROXY=1` was needed;
telemetry was turned off:
```
NODE_USE_ENV_PROXY=1 BOARDUI_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 npx -y boardui@latest list
NODE_USE_ENV_PROXY=1 BOARDUI_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 npx -y boardui@latest init --yes
NODE_USE_ENV_PROXY=1 BOARDUI_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 npx -y boardui@latest add agent-chat agent-thinking composer-loader data-table data-grid --yes
npm install motion@^15.0.3        # BoardUI's add downgraded motion to ^12; restored for beUI
```

Transitions.dev:
```
npx -y transitions-dev@0.3.0 add --free
npx -y transitions-agent@0.12.0   # scan only: motion score 89/100. Its `fix` step needs a signup, so it was not run
```

Lab extras:
```
npm install @fontsource-variable/inter
```

## 5. Verification

```
npx tsc --noEmit -p .
npm run build
npx next start -p 3100
```
Playwright tours of `/ui-lab` in light, dark and reduced-motion modes, and of the SNOB app. No console errors.

## Network

The sandbox's network allowlist was extended, with approval, to reach these registry hosts: ui.shadcn.com,
evilcharts.com, www.affectui.com, beui.dev, bencho.dev, uiarc.dev, kobra.systems, www.boardui.com.
