import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { IconButton } from "./controls.js";
import { Icon } from "./icon.js";
import { cx, prefersReducedMotion } from "./utils.js";

/* -------------------------------------------------------------------- Card */

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Makes the whole card one link, raising it on hover. */
  href?: string;
}

export function Card({ href, className, children, ...rest }: CardProps) {
  if (href) {
    return (
      <a href={href} className={cx("hd-card", "is-link", className)} {...(rest as HTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  }
  return (
    <div className={cx("hd-card", className)} {...(rest as HTMLAttributes<HTMLDivElement>)}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------- Stat */

/** Counts from 0 to `to` once, the first time the element is seen. Under reduced motion it shows the number at once. */
export function useCountUp(to: number, duration = 600): [number, React.RefObject<HTMLElement | null>] {
  const [value, setValue] = useState(to);
  const ref = useRef<HTMLElement>(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    const node = ref.current;
    if (!node) return;
    setValue(0);
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      done.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(to * eased);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(node);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      setValue(to);
    };
  }, [to, duration]);

  return [value, ref];
}

export interface StatProps {
  label: ReactNode;
  value: number;
  format?: (value: number) => string;
  /** The change against the last period, as a number: positive is up. */
  change?: number;
  /** How the change reads, for example "12% vs last week". */
  changeLabel?: ReactNode;
  /** Set when a rise is bad news, for example costs. */
  upIsBad?: boolean;
  className?: string;
}

export function Stat({ label, value, format = (v) => Math.round(v).toLocaleString(), change, changeLabel, upIsBad, className }: StatProps) {
  const [shown, ref] = useCountUp(value);
  const good = change === undefined ? undefined : upIsBad ? change < 0 : change >= 0;
  return (
    <div className={cx("hd-stat", className)}>
      <p className="hd-stat-label">{label}</p>
      <p className="hd-stat-num" ref={ref as React.RefObject<HTMLParagraphElement>}>
        <span aria-hidden="true">{format(shown)}</span>
        <span className="hd-visually-hidden">{format(value)}</span>
      </p>
      {change !== undefined && (
        <p className={cx("hd-stat-change", good ? "is-good" : "is-bad")}>
          <Icon name={change >= 0 ? "arrow-up" : "arrow-down"} size="sm" /> {changeLabel}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- Chart card */

export interface ChartSeries {
  name: string;
  values: number[];
}

export interface ChartCardProps {
  /** Says the finding, not the metric: "Signups doubled after launch". */
  title: ReactNode;
  categories: string[];
  /** Up to five series, coloured chart-1 to chart-5 in order. Group the rest as Other. */
  series: ChartSeries[];
  format?: (value: number) => string;
  className?: string;
}

/** A grouped bar chart drawn in SVG, with a table for screen readers. */
export function ChartCard({ title, categories, series, format = (v) => v.toLocaleString(), className }: ChartCardProps) {
  const tableId = useId();
  const shown = series.slice(0, 5);
  const max = Math.max(1, ...shown.flatMap((s) => s.values));
  const W = 600;
  const H = 220;
  const pad = 24;
  const groupW = (W - pad * 2) / Math.max(1, categories.length);
  const barW = Math.max(4, (groupW * 0.7) / Math.max(1, shown.length));

  return (
    <figure className={cx("hd-card", "hd-chart", className)}>
      <figcaption className="hd-chart-title">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-labelledby={tableId} className="hd-chart-svg">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad} x2={W - pad} y1={H - (H - pad) * f} y2={H - (H - pad) * f} className="hd-chart-grid" />
        ))}
        {categories.map((cat, ci) => (
          <g key={cat}>
            {shown.map((s, si) => {
              const v = s.values[ci] ?? 0;
              const h = ((H - pad) * v) / max;
              const x = pad + ci * groupW + (groupW - barW * shown.length) / 2 + si * barW;
              return <rect key={s.name} x={x} y={H - h} width={barW - 2} height={h} rx={3} className={`hd-chart-bar hd-chart-${si + 1}`} />;
            })}
            <text x={pad + ci * groupW + groupW / 2} y={H + 18} textAnchor="middle" className="hd-chart-axis">
              {cat}
            </text>
          </g>
        ))}
      </svg>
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
            <th scope="col">Category</th>
            {shown.map((s) => (
              <th key={s.name} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((cat, ci) => (
            <tr key={cat}>
              <th scope="row">{cat}</th>
              {shown.map((s) => (
                <td key={s.name}>{format(s.values[ci] ?? 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/* ------------------------------------------------------------------- Table */

export interface Column<Row> {
  key: string;
  header: ReactNode;
  /** Numbers are right-aligned and tabular. */
  numeric?: boolean;
  sortable?: boolean;
  render?: (row: Row) => ReactNode;
  sortValue?: (row: Row) => string | number;
}

export type SortState = { key: string; direction: "ascending" | "descending" } | null;

export interface TableProps<Row> {
  caption: ReactNode;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  loading?: boolean;
  /** Shown when there are no rows and nothing is loading. */
  empty?: ReactNode;
  sort?: SortState;
  onSortChange?: (sort: SortState) => void;
  className?: string;
}

export function sortRows<Row>(rows: Row[], columns: Column<Row>[], sort: SortState): Row[] {
  if (!sort) return rows;
  const col = columns.find((c) => c.key === sort.key);
  if (!col) return rows;
  const get = col.sortValue ?? ((r: Row) => (r as Record<string, unknown>)[col.key] as string | number);
  const dir = sort.direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * dir;
  });
}

export function Table<Row>({
  caption,
  columns,
  rows,
  rowKey,
  loading,
  empty = "Nothing here yet.",
  sort: sortProp,
  onSortChange,
  className,
}: TableProps<Row>) {
  const [inner, setInner] = useState<SortState>(null);
  const sort = sortProp !== undefined ? sortProp : inner;
  const setSort = (s: SortState) => {
    if (sortProp === undefined) setInner(s);
    onSortChange?.(s);
  };
  const shown = onSortChange && sortProp !== undefined ? rows : sortRows(rows, columns, sort);

  return (
    <div className={cx("hd-table-wrap", className)}>
      <table className="hd-table" aria-busy={loading || undefined}>
        <caption className="hd-table-caption">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={cx(c.numeric && "is-num")}
                  aria-sort={active ? sort!.direction : c.sortable ? "none" : undefined}
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      className="hd-table-sort"
                      onClick={() =>
                        setSort(
                          active && sort!.direction === "ascending"
                            ? { key: c.key, direction: "descending" }
                            : { key: c.key, direction: "ascending" },
                        )
                      }
                    >
                      {c.header}
                      <span aria-hidden="true" className="hd-table-arrow">
                        <Icon size="sm" name={active ? (sort!.direction === "ascending" ? "arrow-up" : "arrow-down") : "chevrons-up-down"} />
                      </span>
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 3 }, (_, i) => (
              <tr key={`skel-${i}`} aria-hidden="true">
                {columns.map((c) => (
                  <td key={c.key}>
                    <span className="hd-skeleton hd-skeleton-line" />
                  </td>
                ))}
              </tr>
            ))
          ) : shown.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="hd-table-empty">
                {empty}
              </td>
            </tr>
          ) : (
            shown.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((c) => (
                  <td key={c.key} className={cx(c.numeric && "is-num")}>
                    {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ Avatar */

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export interface AvatarProps {
  name: string;
  src?: string;
  size?: 24 | 32 | 40;
  online?: boolean;
  className?: string;
}

export function Avatar({ name, src, size = 32, online, className }: AvatarProps) {
  return (
    <span className={cx("hd-avatar", `hd-avatar-${size}`, className)} role="img" aria-label={online ? `${name}, online` : name}>
      {src ? <img src={src} alt="" /> : <span aria-hidden="true">{initials(name)}</span>}
      {online && <span className="hd-avatar-dot" aria-hidden="true" />}
    </span>
  );
}

export function AvatarGroup({
  people,
  max = 4,
  size = 32,
  className,
}: {
  people: Array<{ name: string; src?: string }>;
  max?: number;
  size?: 24 | 32 | 40;
  className?: string;
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className={cx("hd-avatar-group", className)}>
      {shown.map((p) => (
        <Avatar key={p.name} name={p.name} src={p.src} size={size} />
      ))}
      {rest > 0 && (
        <span className={cx("hd-avatar", `hd-avatar-${size}`, "hd-avatar-more")} role="img" aria-label={`and ${rest} more`}>
          <span aria-hidden="true">+{rest}</span>
        </span>
      )}
    </span>
  );
}

/* --------------------------------------------------------------- Accordion */

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
  defaultOpen?: boolean;
}

/** Built on details and summary, so it works without JavaScript; several rows may stay open. */
export function Accordion({ items, className }: { items: AccordionItem[]; className?: string }) {
  return (
    <div className={cx("hd-accordion", className)}>
      {items.map((item) => (
        <details key={item.id} className="hd-accordion-item" open={item.defaultOpen}>
          <summary className="hd-accordion-head">
            <span>{item.title}</span>
            <span className="hd-accordion-mark" aria-hidden="true" />
          </summary>
          <div className="hd-accordion-body">{item.content}</div>
        </details>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ Pricing card */

export interface PricingCardProps {
  name: ReactNode;
  price: ReactNode;
  period?: ReactNode;
  /** One line on who it suits. */
  description?: ReactNode;
  features: ReactNode[];
  action: ReactNode;
  /** Only one plan on a page should be recommended. */
  recommended?: boolean;
  badge?: ReactNode;
  className?: string;
}

export function PricingCard({
  name,
  price,
  period,
  description,
  features,
  action,
  recommended,
  badge = "Most popular",
  className,
}: PricingCardProps) {
  return (
    <div className={cx("hd-card", "hd-pricing", recommended && "is-recommended", className)}>
      <div className="hd-pricing-head">
        <h3 className="hd-pricing-name">{name}</h3>
        {recommended && <span className="hd-badge hd-badge-accent">{badge}</span>}
      </div>
      <p className="hd-pricing-price">
        {price}
        {period && <span className="hd-pricing-period"> {period}</span>}
      </p>
      {description && <p className="hd-pricing-desc">{description}</p>}
      {action}
      <ul className="hd-pricing-features">
        {features.map((f, i) => (
          <li key={i}>
            <Icon name="check" size="sm" className="hd-tick" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------- Chip */

export interface ChipProps {
  label: string;
  selected?: boolean;
  onToggle?: (selected: boolean) => void;
  /** Adds a remove button named "Remove {label}". */
  onRemove?: () => void;
  className?: string;
}

export function Chip({ label, selected, onToggle, onRemove, className }: ChipProps) {
  if (onToggle) {
    return (
      <button
        type="button"
        className={cx("hd-chip", selected && "is-selected", className)}
        aria-pressed={!!selected}
        onClick={() => onToggle(!selected)}
      >
        {selected && (
          <Icon name="check" size="sm" />
        )}
        {label}
      </button>
    );
  }
  return (
    <span className={cx("hd-chip", selected && "is-selected", className)}>
      {label}
      {onRemove && (
        <IconButton label={`Remove ${label}`} size="sm" className="hd-chip-remove" onClick={onRemove}>
          <Icon name="x" size="sm" />
        </IconButton>
      )}
    </span>
  );
}

/* ------------------------------------------------------------ Progress bar */

export interface ProgressBarProps {
  label: ReactNode;
  /** 0 to max. Leave it out only when there is truly no measure. */
  value?: number;
  max?: number;
  /** How the value reads, for example "3 of 5 steps". Defaults to a percentage. */
  valueText?: string;
  tone?: "primary" | "success" | "warning" | "danger";
  className?: string;
}

export function ProgressBar({ label, value, max = 100, valueText, tone = "primary", className }: ProgressBarProps) {
  const labelId = useId();
  const pct = value === undefined ? undefined : Math.round((Math.min(max, Math.max(0, value)) / max) * 100);
  const text = valueText ?? (pct === undefined ? undefined : `${pct}%`);
  return (
    <div className={cx("hd-progress", className)}>
      <div className="hd-progress-head">
        <span id={labelId} className="hd-label">
          {label}
        </span>
        {text && <span className="hd-progress-value">{text}</span>}
      </div>
      <div
        className={cx("hd-bar", `hd-bar-${tone}`, pct === undefined && "is-indeterminate")}
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={pct === undefined ? undefined : 0}
        aria-valuemax={pct === undefined ? undefined : max}
        aria-valuenow={pct === undefined ? undefined : value}
        aria-valuetext={text}
      >
        <span style={pct === undefined ? undefined : { width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Banner */

export interface BannerProps {
  tone?: "info" | "success" | "warning" | "danger";
  title?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  /** Only when nothing is lost by dismissing. */
  onDismiss?: () => void;
  className?: string;
}

export const TONE_ICON = { info: "info", success: "circle-check", warning: "triangle-alert", danger: "circle-alert" } as const;

export function Banner({ tone = "info", title, children, action, onDismiss, className }: BannerProps) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("hd-banner", `hd-banner-${tone}`, className)}>
      <Icon name={TONE_ICON[tone]} className="hd-banner-icon" />
      <div className="hd-banner-text">
        {title && <strong>{title} </strong>}
        {children}
      </div>
      {action}
      {onDismiss && (
        <IconButton label="Dismiss" size="sm" onClick={onDismiss}>
          <Icon name="x" size="sm" />
        </IconButton>
      )}
    </div>
  );
}

/* ------------------------------------------------------ Badge, Kbd, Band */

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "primary" | "accent" | "success" | "warning" | "danger";
  children: ReactNode;
  className?: string;
}) {
  return <span className={cx("hd-badge", `hd-badge-${tone}`, className)}>{children}</span>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="hd-kbd">{children}</kbd>;
}

export interface BandProps {
  title: ReactNode;
  /** The secondary line, in on-primary-muted. */
  text?: ReactNode;
  action?: ReactNode;
  tone?: "primary" | "accent";
  className?: string;
}

/** One full-width brand section per page. */
export function Band({ title, text, action, tone = "primary", className }: BandProps) {
  return (
    <section className={cx("hd-band", `hd-band-${tone}`, className)}>
      <div className="hd-band-inner">
        <h2 className="hd-band-title">{title}</h2>
        {text && <p className="hd-band-text">{text}</p>}
        {action}
      </div>
    </section>
  );
}
