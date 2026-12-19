import { Demo, LabShell } from "./LabShell";
import { OrbDemo, PromptDemo } from "./demos/LibrariesDev";
import { AffectDemo, AreaChartDemo, ArcDemo, BenchoDemo, BoardUIFrame, DropdownDemo, KobraDemo, ToastDemo } from "./demos/Libraries";
import "./transitions.css";

export default function UILab() {
  return (
    <LabShell>
      <Demo wide lib="Evil Charts" title="Area chart: weekly activity" license="MIT" cmd="npx shadcn@latest add @evilcharts/recharts-area-chart">
        <AreaChartDemo />
      </Demo>

      <Demo lib="Libraries.dev · thinking-orbs" title="ThinkingOrb that switches states" license="MIT" cmd="npm i thinking-orbs">
        <OrbDemo />
      </Demo>

      <Demo lib="Libraries.dev · border-beam" title="BorderBeam around a prompt input" license="MIT" cmd="npm i border-beam">
        <PromptDemo />
      </Demo>

      <Demo lib="beUI" title="Animated toast stack + motion button" license="MIT" cmd="npx shadcn@latest add @beui/animated-toast-stack @beui/button-base">
        <ToastDemo />
      </Demo>

      <Demo lib="Bencho" title="Like + liquid toggle, with sound" license="MIT blocks" cmd="npx shadcn@latest add https://bencho.dev/r/like.json https://bencho.dev/r/liq-toggle.json">
        <BenchoDemo />
      </Demo>

      <Demo lib="Arc UI · free tier" title="Hold to confirm" license="MIT" cmd="npx shadcn@latest add @uiarc/arc-foundation @uiarc/hold-to-confirm">
        <ArcDemo />
      </Demo>

      <Demo lib="affectUI · free" title="Reaction bar + number ticker" license="MIT" cmd="npx shadcn@latest add @affectui/reaction-bar @affectui/number-ticker">
        <AffectDemo />
      </Demo>

      <Demo lib="Transitions.dev · free recipe" title="Menu dropdown transition" license="Transitions.dev licence" cmd="npx transitions-dev add --free">
        <DropdownDemo />
      </Demo>

      <Demo lib="Kobra · free" title="Halftone dots" license="Free, no account" cmd="npx shadcn@latest add @kobra/halftone-dots">
        <KobraDemo />
      </Demo>

      <Demo wide lib="BoardUI · free" title="Agent Thinking, Composer Loader, Data Table" license="MIT" cmd="npx boardui@latest add agent-chat agent-thinking composer-loader data-table data-grid">
        <BoardUIFrame />
      </Demo>
    </LabShell>
  );
}
