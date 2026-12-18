import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconButton } from "./controls.js";
import { Icon } from "./icon.js";
import { Popover } from "./overlays.js";
import { cx, useControllable } from "./utils.js";

/* ----------------------------------------------------------- Date helpers */

export function sameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function addMonths(d: Date, n: number): Date {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
}

/** The weeks of a month as rows of seven dates, padded with days from the months around it. */
export function monthGrid(year: number, month: number, weekStartsOn = 1): Date[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const start = addDays(first, -offset);
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const row = Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i));
    if (w > 3 && row[0].getMonth() !== month) break;
    weeks.push(row);
  }
  return weeks;
}

/** The order of day, month and year in a locale's short numeric dates, for example ["day","month","year"]. */
export function dateOrder(locale?: string): Array<"day" | "month" | "year"> {
  const parts = new Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(
    new Date(2026, 11, 16),
  );
  return parts.filter((p) => p.type === "day" || p.type === "month" || p.type === "year").map((p) => p.type as "day" | "month" | "year");
}

export function formatDate(d: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Reads a typed date: ISO (2026-12-16) or the locale's numeric order with / . or - between parts. Returns null when it isn't a real date. */
export function parseDate(text: string, locale?: string): Date | null {
  const t = text.trim();
  let y: number, m: number, d: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) {
    [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else {
    const nums = t.split(/[\/.\-\s]+/).filter(Boolean);
    if (nums.length !== 3 || nums.some((n) => !/^\d+$/.test(n))) return null;
    const order = dateOrder(locale);
    const get = (k: "day" | "month" | "year") => Number(nums[order.indexOf(k)]);
    [y, m, d] = [get("year"), get("month"), get("day")];
    if (y < 100) y += 2000;
  }
  const out = new Date(y, m - 1, d);
  return out.getFullYear() === y && out.getMonth() === m - 1 && out.getDate() === d ? out : null;
}

/* ---------------------------------------------------------------- Calendar */

export interface CalendarProps {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date) => void;
  locale?: string;
  /** 0 for Sunday, 1 for Monday. */
  weekStartsOn?: number;
  /** Lets tests and stories pin "today". */
  today?: Date;
  isDisabled?: (date: Date) => boolean;
  className?: string;
}

/** A month grid: arrows move days, Page Up/Down months, Home/End the week, Enter picks. Today is ringed, the picked day filled. */
export function Calendar({
  value,
  defaultValue = null,
  onValueChange,
  locale,
  weekStartsOn = 1,
  today = new Date(),
  isDisabled,
  className,
}: CalendarProps) {
  const [selected, setSelected] = useControllable<Date | null>(value, defaultValue, (d) => d && onValueChange?.(d));
  const [focus, setFocus] = useState<Date>(selected ?? today);
  const gridRef = useRef<HTMLTableElement>(null);
  const headingId = useId();
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    gridRef.current?.querySelector<HTMLElement>('[data-focus="true"]')?.focus();
  }, [focus]);

  const weeks = monthGrid(focus.getFullYear(), focus.getMonth(), weekStartsOn);
  const dayNames = weeks[0].map((d) => ({
    short: new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(d),
    long: new Intl.DateTimeFormat(locale, { weekday: "long" }).format(d),
  }));
  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(focus);
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function move(next: Date) {
    moved.current = true;
    setFocus(next);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTableElement>) {
    const dow = (focus.getDay() - weekStartsOn + 7) % 7;
    const map: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      PageUp: () => addMonths(focus, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, e.shiftKey ? 12 : 1),
      Home: () => addDays(focus, -dow),
      End: () => addDays(focus, 6 - dow),
    };
    if (map[e.key]) {
      e.preventDefault();
      move(map[e.key]());
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!isDisabled?.(focus)) setSelected(focus);
    }
  }

  return (
    <div className={cx("hd-calendar", className)}>
      <div className="hd-calendar-head">
        <IconButton label="Previous month" size="sm" onClick={() => move(addMonths(focus, -1))}>
          <Icon name="chevron-left" />
        </IconButton>
        <p id={headingId} className="hd-calendar-title" aria-live="polite">
          {title}
        </p>
        <IconButton label="Next month" size="sm" onClick={() => move(addMonths(focus, 1))}>
          <Icon name="chevron-right" />
        </IconButton>
      </div>
      <table ref={gridRef} role="grid" aria-labelledby={headingId} className="hd-calendar-grid" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {dayNames.map((n) => (
              <th key={n.long} scope="col" abbr={n.long}>
                {n.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((d) => {
                const outside = d.getMonth() !== focus.getMonth();
                const isFocus = sameDay(d, focus);
                const isSel = sameDay(d, selected);
                const disabled = isDisabled?.(d) ?? false;
                return (
                  <td key={d.toISOString()} role="gridcell" aria-selected={isSel}>
                    <button
                      type="button"
                      tabIndex={isFocus ? 0 : -1}
                      data-focus={isFocus}
                      aria-label={full.format(d)}
                      aria-current={sameDay(d, today) ? "date" : undefined}
                      aria-disabled={disabled || undefined}
                      className={cx("hd-day", outside && "is-outside", isSel && "is-selected")}
                      onClick={() => {
                        setFocus(d);
                        if (!disabled) setSelected(d);
                      }}
                    >
                      {d.getDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------- Date picker */

export interface DatePickerProps {
  label: ReactNode;
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
  locale?: string;
  hint?: ReactNode;
  today?: Date;
  className?: string;
}

/** A text field that takes typed dates in the person's own format, plus a calendar in a popover. */
export function DatePicker({ label, value, defaultValue = null, onValueChange, locale, hint, today, className }: DatePickerProps) {
  const id = useId();
  const [date, setDate] = useControllable<Date | null>(value, defaultValue, onValueChange);
  const [text, setText] = useState(date ? formatDate(date, locale) : "");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const example = formatDate(new Date(2026, 11, 16), locale);

  useEffect(() => {
    setText(date ? formatDate(date, locale) : "");
  }, [date, locale]);

  function commit() {
    if (!text.trim()) {
      setError(null);
      setDate(null);
      return;
    }
    const parsed = parseDate(text, locale);
    if (!parsed) {
      setError(`Type a date like ${example}.`);
      return;
    }
    setError(null);
    setDate(parsed);
  }

  const describedBy = error ? `${id}-error` : `${id}-hint`;
  return (
    <div className={cx("hd-field", className)}>
      <label className="hd-label" htmlFor={id}>
        {label}
      </label>
      <div className="hd-date-row">
        <input
          id={id}
          className="hd-input"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          placeholder={example}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
        />
        <Popover
          open={open}
          onOpenChange={setOpen}
          title={label}
          trigger={
            <IconButton label="Choose a date" variant="secondary">
              <Icon name="calendar" />
            </IconButton>
          }
        >
          <Calendar
            value={date}
            locale={locale}
            today={today}
            onValueChange={(d) => {
              setDate(d);
              setError(null);
              setOpen(false);
            }}
          />
        </Popover>
      </div>
      {error ? (
        <p className="hd-error" id={`${id}-error`}>
          {error}
        </p>
      ) : (
        <p className="hd-hint" id={`${id}-hint`}>
          {hint ?? `For example ${example}`}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------- Date-range picker */

export interface DateRange {
  start: Date;
  end: Date;
}

export interface RangePreset {
  label: string;
  /** Works the range out from today. */
  range: (today: Date) => DateRange;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayCount = (r: DateRange) => Math.round((startOfDay(r.end).getTime() - startOfDay(r.start).getTime()) / 86400000) + 1;

export const DEFAULT_RANGE_PRESETS: RangePreset[] = [
  { label: "Last 7 days", range: (t) => ({ start: addDays(t, -6), end: t }) },
  { label: "Last 30 days", range: (t) => ({ start: addDays(t, -29), end: t }) },
  { label: "This month", range: (t) => ({ start: new Date(t.getFullYear(), t.getMonth(), 1), end: t }) },
  { label: "Last month", range: (t) => ({ start: new Date(t.getFullYear(), t.getMonth() - 1, 1), end: new Date(t.getFullYear(), t.getMonth(), 0) }) },
  { label: "This year", range: (t) => ({ start: new Date(t.getFullYear(), 0, 1), end: t }) },
];

/** The period to compare against: the same number of days just before, or the same dates a year earlier. */
export function comparePeriod(r: DateRange, mode: "previous" | "year" = "previous"): DateRange {
  if (mode === "year") return { start: addMonths(r.start, -12), end: addMonths(r.end, -12) };
  const n = dayCount(r);
  return { start: addDays(r.start, -n), end: addDays(r.start, -1) };
}

/** "3 – 14 Dec 2026", in the person's own format. */
export function formatRange(r: DateRange, locale?: string): string {
  const f = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const fr = (f as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string }).formatRange;
  return sameDay(r.start, r.end) ? f.format(r.start) : fr ? fr.call(f, r.start, r.end) : `${f.format(r.start)} – ${f.format(r.end)}`;
}

const inside = (d: Date, r: { start: Date; end: Date } | null) => !!r && d >= startOfDay(r.start) && d <= startOfDay(r.end);

export interface DateRangePickerProps {
  label: ReactNode;
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?: (range: DateRange | null) => void;
  /** Offer "Compare to" with a second period drawn as a ghost outline on the calendar. */
  compare?: boolean;
  /** The comparison chosen, or null when it's off. Reported with the range on Apply. */
  onCompareChange?: (range: DateRange | null) => void;
  /** Start with comparing on. */
  defaultCompare?: boolean;
  /** Ranges offered first, worked out from today. Pass [] for none. */
  presets?: RangePreset[];
  locale?: string;
  weekStartsOn?: number;
  /** Lets tests and stories pin "today". */
  today?: Date;
  /** Days after today can't be picked. Default true, as for reports. */
  noFuture?: boolean;
  hint?: ReactNode;
  className?: string;
}

/**
 * A button that opens presets and two months side by side (one on phones). Pick a start and an end;
 * the days between fill as you point. "Compare to" draws the previous period, or the same dates
 * last year, as a dashed outline so the two can be seen together. Nothing changes until Apply.
 */
export function DateRangePicker({
  label,
  value,
  defaultValue = null,
  onValueChange,
  compare = false,
  onCompareChange,
  defaultCompare = false,
  presets = DEFAULT_RANGE_PRESETS,
  locale,
  weekStartsOn = 1,
  today: todayProp,
  noFuture = true,
  hint,
  className,
}: DateRangePickerProps) {
  const today = startOfDay(todayProp ?? new Date());
  const id = useId();
  const [range, setRange] = useControllable<DateRange | null>(value, defaultValue, onValueChange);
  const [open, setOpen] = useState(false);
  const [comparing, setComparing] = useState(defaultCompare);
  const [mode, setMode] = useState<"previous" | "year">("previous");
  const [start, setStart] = useState<Date | null>(range?.start ?? null);
  const [end, setEnd] = useState<Date | null>(range?.end ?? null);
  const [hover, setHover] = useState<Date | null>(null);
  const [focus, setFocus] = useState<Date>(range?.end ?? today);
  const [view, setView] = useState<Date>(() => {
    const e = range?.end ?? today;
    return new Date(e.getFullYear(), e.getMonth() - 1, 1);
  });
  const [said, setSaid] = useState("");
  const moved = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setStart(range?.start ?? null);
    setEnd(range?.end ?? null);
    const e = range?.end ?? today;
    setFocus(e);
    setView(new Date(e.getFullYear(), e.getMonth() - 1, 1));
    moved.current = false;
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (moved.current) bodyRef.current?.querySelector<HTMLElement>('[data-focus="true"]')?.focus();
  }, [focus, view]);

  const draft: DateRange | null = start && end ? { start, end } : null;
  const preview: DateRange | null = start && !end && hover ? (hover < start ? { start: hover, end: start } : { start, end: hover }) : draft;
  const ghost = comparing && preview ? comparePeriod(preview, mode) : null;
  const disabled = (d: Date) => noFuture && d > today;
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function pick(d: Date) {
    if (disabled(d)) return;
    if (!start || end) {
      setStart(d);
      setEnd(null);
      setSaid(`Start ${full.format(d)}. Now pick the last day.`);
    } else {
      const r = d < start ? { start: d, end: start } : { start, end: d };
      setStart(r.start);
      setEnd(r.end);
      setSaid(`${formatRange(r, locale)}, ${dayCount(r)} days.`);
    }
  }

  function moveFocus(d: Date) {
    moved.current = true;
    setFocus(d);
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const last = new Date(view.getFullYear(), view.getMonth() + 2, 0);
    if (d < first) setView(new Date(d.getFullYear(), d.getMonth(), 1));
    else if (d > last) setView(new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!(e.target as HTMLElement).classList?.contains("hd-day")) return;
    const dow = (focus.getDay() - weekStartsOn + 7) % 7;
    const map: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      PageUp: () => addMonths(focus, -1),
      PageDown: () => addMonths(focus, 1),
      Home: () => addDays(focus, -dow),
      End: () => addDays(focus, 6 - dow),
    };
    if (map[e.key]) {
      e.preventDefault();
      const next = map[e.key]();
      moveFocus(next);
      if (start && !end) setHover(next);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(focus);
    }
  }

  function apply() {
    if (!draft) return;
    setRange(draft);
    onCompareChange?.(compare && comparing ? comparePeriod(draft, mode) : null);
    setOpen(false);
  }

  const shownCompare = compare && comparing && range ? comparePeriod(range, mode) : null;
  const months = [view, addMonths(view, 1)];
  return (
    <div className={cx("hd-field", "hd-range", className)}>
      <span className="hd-label" id={`${id}-label`}>
        {label}
      </span>
      <Popover
        open={open}
        onOpenChange={setOpen}
        title={label}
        keepOpenOnOutsideClick
        className="hd-range-pop"
        trigger={
          <button type="button" className="hd-input hd-range-trigger" aria-labelledby={`${id}-label ${id}-value`} aria-describedby={hint ? `${id}-hint` : undefined}>
            <Icon name="calendar-range" />
            <span id={`${id}-value`} className="hd-range-value">
              {range ? formatRange(range, locale) : "Pick dates"}
              {shownCompare && <small> vs {formatRange(shownCompare, locale)}</small>}
            </span>
          </button>
        }
      >
        <div className="hd-range-body">
          {presets.length > 0 && (
            <ul className="hd-range-presets" aria-label="Quick ranges">
              {presets.map((p) => {
                const r = p.range(today);
                const on = !!draft && sameDay(draft.start, r.start) && sameDay(draft.end, r.end);
                return (
                  <li key={p.label}>
                    <button
                      type="button"
                      className={cx("hd-range-preset", on && "is-on")}
                      aria-pressed={on}
                      onClick={() => {
                        setStart(r.start);
                        setEnd(r.end);
                        setFocus(r.end);
                        setView(new Date(r.end.getFullYear(), r.end.getMonth() - 1, 1));
                        setSaid(`${p.label}: ${formatRange(r, locale)}.`);
                      }}
                    >
                      {p.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="hd-range-main">
            <div className="hd-range-months" ref={bodyRef} onKeyDown={onKeyDown} onPointerLeave={() => setHover(null)}>
              {months.map((m, mi) => {
                const weeks = monthGrid(m.getFullYear(), m.getMonth(), weekStartsOn);
                const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(m);
                const headId = `${id}-m${mi}`;
                return (
                  <div key={mi} className={cx("hd-calendar", "hd-range-month", mi === 1 && "is-second")}>
                    <div className="hd-calendar-head">
                      {mi === 0 ? (
                        <IconButton label="Previous month" size="sm" onClick={() => setView(addMonths(view, -1))}>
                          <Icon name="chevron-left" />
                        </IconButton>
                      ) : (
                        <span className="hd-range-spacer" />
                      )}
                      <p id={headId} className="hd-calendar-title">
                        {title}
                      </p>
                      <IconButton label="Next month" size="sm" className={cx(mi === 0 && "hd-range-next-1")} onClick={() => setView(addMonths(view, 1))}>
                        <Icon name="chevron-right" />
                      </IconButton>
                    </div>
                    <table role="grid" aria-labelledby={headId} className="hd-calendar-grid">
                      <thead>
                        <tr>
                          {weeks[0].map((d) => (
                            <th key={d.getDay()} scope="col" abbr={new Intl.DateTimeFormat(locale, { weekday: "long" }).format(d)}>
                              {new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(d)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {weeks.map((week, wi) => (
                          <tr key={wi}>
                            {week.map((d) => {
                              if (d.getMonth() !== m.getMonth()) return <td key={d.toISOString()} role="gridcell" />;
                              const isFocus = sameDay(d, focus);
                              const isStart = !!preview && sameDay(d, preview.start);
                              const isEnd = !!preview && sameDay(d, preview.end);
                              const isIn = inside(d, preview);
                              const off = disabled(d);
                              return (
                                <td
                                  key={d.toISOString()}
                                  role="gridcell"
                                  aria-selected={isIn}
                                  className={cx("hd-range-cell", isIn && "is-in", isStart && "is-start", isEnd && "is-end", inside(d, ghost) && "is-ghost")}
                                >
                                  <button
                                    type="button"
                                    tabIndex={isFocus ? 0 : -1}
                                    data-focus={isFocus}
                                    aria-label={full.format(d)}
                                    aria-current={sameDay(d, today) ? "date" : undefined}
                                    aria-disabled={off || undefined}
                                    className={cx("hd-day", (isStart || isEnd) && "is-selected")}
                                    onPointerEnter={() => start && !end && !off && setHover(d)}
                                    onClick={() => {
                                      moved.current = true;
                                      setFocus(d);
                                      pick(d);
                                    }}
                                  >
                                    {d.getDate()}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
            <div className="hd-range-foot">
              {compare && (
                <div className="hd-range-compare">
                  <label className="hd-switch-label">
                    <input type="checkbox" role="switch" className="hd-switch" checked={comparing} onChange={(e) => setComparing(e.target.checked)} />
                    <span>Compare to</span>
                  </label>
                  <select className="hd-input hd-select hd-range-mode" aria-label="Compare to which period" value={mode} disabled={!comparing} onChange={(e) => setMode(e.target.value as "previous" | "year")}>
                    <option value="previous">Previous period</option>
                    <option value="year">Same dates last year</option>
                  </select>
                </div>
              )}
              <p className="hd-range-summary">
                {preview ? `${formatRange(preview, locale)} · ${dayCount(preview)} days` : start ? "Pick the last day" : "Pick the first day"}
                {ghost && <span className="hd-range-ghost-key">vs {formatRange(ghost, locale)}</span>}
              </p>
              <div className="hd-range-actions">
                <button type="button" className="hd-btn hd-btn-ghost hd-btn-sm" onClick={() => setOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="hd-btn hd-btn-primary hd-btn-sm" disabled={!draft} onClick={apply}>
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
        <p className="hd-visually-hidden" aria-live="polite">
          {said}
        </p>
      </Popover>
      {hint && (
        <p className="hd-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
