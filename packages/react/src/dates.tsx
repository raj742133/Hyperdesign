import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconButton } from "./controls.js";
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
          <span aria-hidden="true">‹</span>
        </IconButton>
        <p id={headingId} className="hd-calendar-title" aria-live="polite">
          {title}
        </p>
        <IconButton label="Next month" size="sm" onClick={() => move(addMonths(focus, 1))}>
          <span aria-hidden="true">›</span>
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
              <svg className="hd-icon" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="4" y="5" width="16" height="15" rx="2" />
                <path d="M4 10h16M9 3v4M15 3v4" />
              </svg>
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
