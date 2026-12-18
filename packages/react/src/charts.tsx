import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { usePlayIn } from "./effects.js";
import { cx } from "./utils.js";

/*
 * Charts: small, honest data pictures drawn in SVG on the chart-1 to chart-5 roles, so they follow
 * light, dark and any brand. Every chart has its numbers in words for screen readers, reads its
 * values out from the keyboard, and draws in once when it scrolls into view (or is simply there
 * with less motion asked). No chart library.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const fmtDefault = (v: number) => v.toLocaleString();

/** Rounds a top value up to 1, 2, 2.5 or 5 times a power of ten, so the grid lines land on round numbers. */
export function niceMax(max: number): number {
  if (!(max > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= max) return m * p;
  return 10 * p;
}

/** Builds an SVG path through points; `smooth` rounds the corners with a gentle curve that never overshoots. */
function linePath(pts: Array<[number, number]>, smooth: boolean): string {
  if (!pts.length) return "";
  if (!smooth || pts.length < 3) return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

/* --------------------------------------------------------------- Sparkline */

export interface SparklineProps {
  /** The values, oldest first. */
  values: number[];
  /** What the line is, for screen readers: "Revenue, last 12 weeks". The range is added for you. */
  label: string;
  /** Which colour role draws it. Default `primary`. */
  tone?: "primary" | "success" | "danger" | "muted";
  /** Fill a soft area under the line. */
  area?: boolean;
  width?: number;
  height?: number;
  format?: (value: number) => string;
  className?: string;
}

/** A tiny trend line for a table row or a stat: no axes, a dot on the latest value, read out as words. */
export function Sparkline({ values, label, tone = "primary", area = false, width = 120, height = 32, format = fmtDefault, className }: SparklineProps) {
  const ref = useRef<SVGSVGElement>(null);
  const play = usePlayIn(ref);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const pts: Array<[number, number]> = values.map((v, i) => [
    pad + (i * (width - pad * 2)) / Math.max(1, values.length - 1),
    pad + (height - pad * 2) * (1 - (v - min) / span),
  ]);
  const d = linePath(pts, true);
  const last = pts[pts.length - 1];
  const words = values.length ? `${label}: from ${format(values[0])} to ${format(values[values.length - 1])}, high ${format(max)}, low ${format(min)}` : label;
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={words}
      className={cx("hd-spark", `hd-spark-${tone}`, className)}
      data-play={play}
    >
      {area && last && <path d={`${d} L${last[0].toFixed(1)} ${height} L${pad} ${height} Z`} className="hd-spark-area" />}
      <path d={d} pathLength={1} className="hd-spark-line hd-draw" />
      {last && <circle cx={last[0]} cy={last[1]} r={2.5} className="hd-spark-dot" />}
    </svg>
  );
}

/* --------------------------------------------------------------- Line chart */

export interface LineSeries {
  name: string;
  values: number[];
}

export interface LineChartProps {
  /** Says the finding, not the metric: "Orders doubled after the holiday sale". */
  title: ReactNode;
  /** One label per point along the bottom: months, days, weeks. */
  categories: string[];
  /** Up to five series, coloured chart-1 to chart-5 in order. */
  series: LineSeries[];
  /** Fill under each line with a soft fade of its colour. */
  area?: boolean;
  /** Mark the highest point of the first series with its value. */
  peak?: boolean;
  /** Curve the line between points. Default true. */
  smooth?: boolean;
  format?: (value: number) => string;
  /** Plot height in px (the width follows its box). Default 240. */
  height?: number;
  className?: string;
}

/**
 * A line or area chart with a crosshair: hover, touch or focus it and use the arrow keys to read
 * every series at one point, said aloud as you move. The lines draw in from the left on first view.
 */
export function LineChart({ title, categories, series, area = false, peak = false, smooth = true, format = fmtDefault, height = 240, className }: LineChartProps) {
  const ref = useRef<HTMLElement>(null);
  const play = usePlayIn(ref);
  const uid = useId().replace(/:/g, "");
  const tableId = `${uid}-table`;
  const [active, setActive] = useState<number | null>(null);
  const shown = series.slice(0, 5);
  const n = categories.length;
  const W = 640;
  const H = height;
  const left = 48;
  const right = 16;
  const top = 16;
  const bottom = 28;
  const top0 = niceMax(Math.max(0, ...shown.flatMap((s) => s.values)));
  const x = (i: number) => left + (n <= 1 ? (W - left - right) / 2 : (i * (W - left - right)) / (n - 1));
  const y = (v: number) => top + (H - top - bottom) * (1 - v / top0);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top0);
  const step = Math.max(1, Math.ceil(n / 8));

  const first = shown[0]?.values ?? [];
  const peakIndex = peak && first.length ? first.indexOf(Math.max(...first)) : -1;

  function fromPointer(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || n === 0) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - left) / (W - left - right)) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (n === 0) return;
    const cur = active ?? -1;
    const next =
      e.key === "ArrowRight" ? Math.min(n - 1, cur + 1) : e.key === "ArrowLeft" ? Math.max(0, cur < 0 ? n - 1 : cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next !== null) {
      e.preventDefault();
      setActive(next);
    } else if (e.key === "Escape") setActive(null);
  }

  const said = active === null ? "" : `${categories[active]}: ${shown.map((s) => `${s.name} ${format(s.values[active] ?? 0)}`).join(", ")}`;
  const tipLeft = active === null ? 0 : (x(active) / W) * 100;

  return (
    <figure ref={ref} className={cx("hd-card", "hd-chart", "hd-line-chart", className)} data-play={play}>
      <figcaption className="hd-chart-title">{title}</figcaption>
      <div
        className="hd-line-plot"
        tabIndex={0}
        role="group"
        aria-label="Chart values. Use the left and right arrow keys to read each point."
        aria-describedby={tableId}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="hd-chart-svg"
          aria-hidden="true"
          onPointerMove={fromPointer}
          onPointerDown={fromPointer}
          onPointerLeave={() => setActive(null)}
        >
          <defs>
            {shown.map((_, si) => (
              <linearGradient key={si} id={`${uid}-fade-${si}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" className={`hd-stop hd-stop-${si + 1}`} stopOpacity={0.28} />
                <stop offset="1" className={`hd-stop hd-stop-${si + 1}`} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className="hd-chart-grid" />
              <text x={left - 8} y={y(t) + 4} textAnchor="end" className="hd-chart-axis">
                {format(t)}
              </text>
            </g>
          ))}
          {categories.map((c, i) =>
            i % step === 0 || i === n - 1 ? (
              <text key={c + i} x={x(i)} y={H - 8} textAnchor={i === 0 && n > 1 ? "start" : i === n - 1 && n > 1 ? "end" : "middle"} className="hd-chart-axis">
                {c}
              </text>
            ) : null,
          )}
          {shown.map((s, si) => {
            const pts = s.values.slice(0, n).map((v, i) => [x(i), y(v)] as [number, number]);
            const d = linePath(pts, smooth);
            return (
              <g key={s.name} className={`hd-line-series hd-line-${si + 1}`} style={{ "--hd-i": si } as Vars}>
                {area && pts.length > 1 && (
                  <path d={`${d} L${pts[pts.length - 1][0]} ${y(0)} L${pts[0][0]} ${y(0)} Z`} fill={`url(#${uid}-fade-${si})`} className="hd-line-area" />
                )}
                <path d={d} pathLength={1} className="hd-line-stroke hd-draw" />
              </g>
            );
          })}
          {peakIndex >= 0 && (
            <g className="hd-line-peak" transform={`translate(${x(peakIndex)} ${y(first[peakIndex])})`}>
              <circle r={5} className="hd-line-peak-dot" />
              <g transform={`translate(0 -14)`}>
                <rect x={-34} y={-14} width={68} height={22} rx={11} className="hd-line-peak-pill" />
                <text y={1} textAnchor="middle" className="hd-line-peak-text">
                  {format(first[peakIndex])}
                </text>
              </g>
            </g>
          )}
          {active !== null && (
            <g className="hd-line-cross">
              <line x1={x(active)} x2={x(active)} y1={top} y2={y(0)} className="hd-line-cross-rule" />
              {shown.map((s, si) => (
                <circle key={s.name} cx={x(active)} cy={y(s.values[active] ?? 0)} r={4.5} className={`hd-line-cross-dot hd-line-${si + 1}`} />
              ))}
            </g>
          )}
        </svg>
        {active !== null && (
          <div className={cx("hd-line-tip", tipLeft > 60 && "is-left")} style={{ "--hd-x": `${tipLeft}%` } as Vars} aria-hidden="true">
            <strong>{categories[active]}</strong>
            {shown.map((s, si) => (
              <span key={s.name}>
                <i className={`hd-chart-swatch hd-chart-${si + 1}`} />
                {s.name} <b>{format(s.values[active] ?? 0)}</b>
              </span>
            ))}
          </div>
        )}
      </div>
      <p className="hd-visually-hidden" aria-live="polite">
        {said}
      </p>
      {shown.length > 1 && (
        <ul className="hd-chart-legend" aria-hidden="true">
          {shown.map((s, i) => (
            <li key={s.name}>
              <span className={`hd-chart-swatch hd-chart-${i + 1}`} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <table id={tableId} className="hd-visually-hidden">
        <thead>
          <tr>
            <th scope="col">Point</th>
            {shown.map((s) => (
              <th key={s.name} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((c, i) => (
            <tr key={c + i}>
              <th scope="row">{c}</th>
              {shown.map((s) => (
                <td key={s.name}>{format(s.values[i] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/* -------------------------------------------------------------- Donut chart */

export interface DonutSlice {
  name: string;
  value: number;
}

export interface DonutChartProps {
  /** Says the finding: "Most orders ship with UPS". */
  title: ReactNode;
  /** Up to five slices, coloured chart-1 to chart-5; anything past five is added up as Other. */
  data: DonutSlice[];
  /** The words under the number in the middle. Default "Total". */
  totalLabel?: string;
  format?: (value: number) => string;
  /** Size of the ring in px. Default 180. */
  size?: number;
  className?: string;
}

/**
 * A ring of up to five parts with the total in the middle. The arcs sweep in one after another;
 * hovering or focusing a row of the legend lifts its arc and puts its value in the middle.
 */
export function DonutChart({ title, data, totalLabel = "Total", format = fmtDefault, size = 180, className }: DonutChartProps) {
  const ref = useRef<HTMLElement>(null);
  const play = usePlayIn(ref);
  const [active, setActive] = useState<number | null>(null);
  const slices = data.length > 5 ? [...data.slice(0, 4), { name: "Other", value: data.slice(4).reduce((a, d) => a + d.value, 0) }] : data;
  const total = slices.reduce((a, d) => a + Math.max(0, d.value), 0) || 1;
  const gap = slices.length > 1 ? 0.6 : 0;
  let start = 0;
  const arcs = slices.map((d) => {
    const pct = (Math.max(0, d.value) / total) * 100;
    const arc = { pct, start, len: Math.max(0, pct - gap) };
    start += pct;
    return arc;
  });
  const percent = (v: number) => `${Math.round((v / total) * 100)}%`;
  const shownValue = active === null ? format(total) : format(slices[active].value);
  const shownLabel = active === null ? totalLabel : `${slices[active].name}, ${percent(slices[active].value)}`;

  return (
    <figure ref={ref} className={cx("hd-card", "hd-chart", "hd-donut", className)} data-play={play}>
      <figcaption className="hd-chart-title">{title}</figcaption>
      <div className="hd-donut-body">
        <div className="hd-donut-ring" style={{ "--hd-size": `${size}px` } as Vars}>
          <svg viewBox="0 0 42 42" aria-hidden="true">
            <circle cx={21} cy={21} r={15.915} className="hd-donut-track" />
            {arcs.map((a, i) => (
              <circle
                key={slices[i].name}
                cx={21}
                cy={21}
                r={15.915}
                pathLength={100}
                className={cx("hd-donut-arc", `hd-line-${i + 1}`, active === i && "is-active", active !== null && active !== i && "is-dim")}
                style={{ "--hd-len": a.len, "--hd-off": 25 - a.start, "--hd-i": i } as Vars}
              />
            ))}
          </svg>
          <div className="hd-donut-centre" aria-hidden="true">
            <strong>{shownValue}</strong>
            <span>{shownLabel}</span>
          </div>
        </div>
        <ul className="hd-donut-legend">
          {slices.map((d, i) => (
            <li
              key={d.name}
              tabIndex={0}
              className={cx(active === i && "is-active")}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <span className={`hd-chart-swatch hd-chart-${i + 1}`} aria-hidden="true" />
              <span className="hd-donut-name">{d.name}</span>
              <span className="hd-donut-value">
                {format(d.value)} <small>{percent(d.value)}</small>
              </span>
            </li>
          ))}
          <li className="hd-visually-hidden">
            {totalLabel} {format(total)}
          </li>
        </ul>
      </div>
    </figure>
  );
}

/* ----------------------------------------------------------------- Bar list */

export interface BarListItem {
  name: string;
  value: number;
  /** Makes the row a link: a page that shows more about this item. */
  href?: string;
}

export interface BarListProps {
  /** Names the list for screen readers: "Orders by shop". */
  label: string;
  items: BarListItem[];
  /** Largest first. Default true; turn off when the order means something, like steps of a funnel. */
  sort?: boolean;
  format?: (value: number) => string;
  /** Which colour role fills the bars. Default 1 (`chart-1`). */
  color?: 1 | 2 | 3 | 4 | 5;
  className?: string;
}

/**
 * Ranked rows with a bar behind each name, for "top pages", "orders by shop" and funnels: easier
 * to read than a pie past three items. A real list with its numbers in text; the bars grow in once.
 */
export function BarList({ label, items, sort = true, format = fmtDefault, color = 1, className }: BarListProps) {
  const ref = useRef<HTMLUListElement>(null);
  const play = usePlayIn(ref);
  const rows = sort ? [...items].sort((a, b) => b.value - a.value) : items;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul ref={ref} aria-label={label} className={cx("hd-barlist", className)} data-play={play}>
      {rows.map((r, i) => {
        const inner = (
          <>
            <span className={cx("hd-barlist-bar", `hd-chart-${color}`)} style={{ "--hd-w": r.value / max, "--hd-i": Math.min(i, 12) } as Vars} aria-hidden="true" />
            <span className="hd-barlist-name">{r.name}</span>
            <span className="hd-barlist-value">{format(r.value)}</span>
          </>
        );
        return (
          <li key={r.name} className="hd-barlist-row">
            {r.href ? (
              <a href={r.href} className="hd-barlist-link">
                {inner}
              </a>
            ) : (
              <div className="hd-barlist-link">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
