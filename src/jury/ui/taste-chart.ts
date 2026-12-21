/**
 * "Where you split": a dumbbell chart of your score vs SNOB's for all ten
 * looks, drawn with Apache ECharts (Apache-2.0). Loaded lazily so ECharts only
 * downloads once a judge reaches the verdict.
 *
 * Colours were checked with the dataviz palette validator on ICE (#dbe7f7):
 * You #2f55c8 · SNOB #e04a1c — protan ΔE 27, both ≥ 3:1 against the surface.
 * Shape is the second cue: You is a circle, SNOB a diamond.
 */
import { CustomChart, ScatterChart, type CustomSeriesOption, type ScatterSeriesOption } from "echarts/charts";
import { GridComponent, TooltipComponent, type GridComponentOption, type TooltipComponentOption } from "echarts/components";
import { init, use as register, type ComposeOption, type ECharts } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";

register([ScatterChart, CustomChart, GridComponent, TooltipComponent, SVGRenderer]);

type Option = ComposeOption<ScatterSeriesOption | CustomSeriesOption | GridComponentOption | TooltipComponentOption>;

export const YOU = "#2f55c8";
export const SNOB = "#e04a1c";
const INK = "#0a1230";
const SURFACE = "#dbe7f7";
const ink = (a: number) => `rgba(10, 18, 48, ${a})`;

export type SplitRow = { id: string; name: string; you: number; snob: number };

export type SplitChart = { dispose: () => void };

/** Rows arrive sorted top → bottom. `beef` is the id to emphasise. */
export function mountSplit(
  el: HTMLElement,
  rows: SplitRow[],
  opts: { beef: string; font: string; reduced: boolean },
): SplitChart {
  const chart: ECharts = init(el, null, { renderer: "svg" });
  const names = rows.map((r) => r.name);
  const beefAt = rows.findIndex((r) => r.id === opts.beef);
  const row = (i: number) => rows[i];

  // stage 0: your dots sit on SNOB's · 1: they slide out · 2: the beef gets its labels
  const build = (stage: 0 | 1 | 2): Option => {
    const split = stage > 0;
    // Before the split every "you" dot sits on top of SNOB's, then slides out.
    const youAt = (r: SplitRow) => (split ? r.you : r.snob);
    const side = (r: SplitRow, mine: boolean) => {
      const a = mine ? r.you : r.snob;
      const b = mine ? r.snob : r.you;
      return a < b ? ("left" as const) : ("right" as const);
    };
    const label = (r: SplitRow, mine: boolean, i: number) => ({
      show: stage === 2 && i === beefAt,
      position: side(r, mine),
      distance: 7,
      formatter: String(mine ? r.you : r.snob),
      color: INK,
      fontFamily: opts.font,
      fontSize: 11,
      fontWeight: 700 as const,
    });
    return {
      animation: !opts.reduced,
      animationDuration: 650,
      animationEasing: "cubicOut",
      animationDurationUpdate: 900,
      animationEasingUpdate: "cubicOut",
      animationDelayUpdate: (i: number) => i * 45,
      grid: { left: 4, right: 18, top: 6, bottom: 22, containLabel: true },
      xAxis: {
        type: "value",
        min: 0,
        max: 100,
        interval: 25,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: ink(0.5),
          fontFamily: opts.font,
          fontSize: 9,
          formatter: (v: number) => (v % 50 === 0 ? String(v) : ""),
        },
        splitLine: { lineStyle: { color: ink(0.12), type: [2, 4] } },
      },
      yAxis: {
        type: "category",
        data: names,
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: opts.font,
          fontSize: 10,
          color: ink(0.7),
          margin: 10,
          formatter: (v: string, i: number) => (i === beefAt ? `{b|${v}}` : v),
          rich: { b: { color: INK, fontWeight: 700, fontFamily: opts.font, fontSize: 10 } },
        },
        splitLine: { show: false },
      },
      tooltip: {
        trigger: "axis",
        // Hover on desktop, tap on phones. Supported at runtime; missing from the type union.
        triggerOn: "mousemove|click" as "mousemove",
        confine: true,
        axisPointer: { type: "shadow", shadowStyle: { color: ink(0.06) } },
        backgroundColor: INK,
        borderWidth: 0,
        padding: [8, 12],
        textStyle: { color: SURFACE, fontFamily: opts.font, fontSize: 11 },
        extraCssText: "border-radius:12px;box-shadow:0 12px 30px -12px rgba(10,18,48,.6);",
        formatter: (params: unknown) => {
          const p = (Array.isArray(params) ? params[0] : params) as { dataIndex: number };
          const r = row(p.dataIndex);
          if (!r) return "";
          const d = r.you - r.snob;
          const dot = (c: string, diamond = false) =>
            `<span style="display:inline-block;width:8px;height:8px;margin-right:6px;background:${c};${diamond ? "transform:rotate(45deg) scale(.85)" : "border-radius:50%"}"></span>`;
          return (
            `<div style="font-weight:700;margin-bottom:4px">${r.name}</div>` +
            `<div>${dot(YOU)}You <b style="float:right;margin-left:16px">${r.you}</b></div>` +
            `<div>${dot(SNOB, true)}SNOB <b style="float:right;margin-left:16px">${r.snob}</b></div>` +
            `<div style="opacity:.6;margin-top:4px">${d === 0 ? "Dead level with SNOB" : `${Math.abs(d)} ${d > 0 ? "kinder" : "harsher"} than SNOB`}</div>`
          );
        },
      },
      series: [
        {
          // The gap: a line from SNOB's score to yours.
          id: "gap",
          type: "custom",
          silent: true,
          z: 1,
          data: rows.map((r, i) => [i, r.snob, youAt(r)]),
          encode: { y: 0, x: [1, 2] },
          renderItem: (_params, api) => {
            const i = api.value(0) as number;
            const a = api.coord([api.value(1), i]);
            const b = api.coord([api.value(2), i]);
            const hot = i === beefAt;
            return {
              type: "line",
              shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] },
              // Grow the line with the dot instead of jumping to its end.
              transition: ["shape"],
              style: { stroke: hot ? INK : ink(0.28), lineWidth: hot ? 2.5 : 2, lineCap: "round" },
            };
          },
        },
        {
          id: "snob",
          name: "SNOB",
          type: "scatter",
          z: 2,
          symbol: "diamond",
          symbolSize: 14,
          itemStyle: { color: SNOB, borderColor: SURFACE, borderWidth: 2 },
          emphasis: { scale: 1.25 },
          data: rows.map((r, i) => ({ value: [r.snob, i], label: label(r, false, i) })),
        },
        {
          id: "you",
          name: "You",
          type: "scatter",
          z: 3,
          symbol: "circle",
          symbolSize: 12,
          itemStyle: { color: YOU, borderColor: SURFACE, borderWidth: 2 },
          emphasis: { scale: 1.25 },
          data: rows.map((r, i) => ({ value: [youAt(r), i], label: label(r, true, i) })),
        },
      ],
    };
  };

  const timers: ReturnType<typeof setTimeout>[] = [];
  if (opts.reduced) {
    chart.setOption(build(2));
  } else {
    chart.setOption(build(0));
    timers.push(setTimeout(() => chart.setOption(build(1)), 750));
    timers.push(setTimeout(() => chart.setOption(build(2)), 750 + 900 + rows.length * 45));
  }
  const ro = new ResizeObserver(() => chart.resize());
  ro.observe(el);

  return {
    dispose() {
      timers.forEach(clearTimeout);
      ro.disconnect();
      chart.dispose();
    },
  };
}
