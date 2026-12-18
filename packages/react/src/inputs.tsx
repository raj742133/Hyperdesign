import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Icon } from "./icon.js";
import { cx, useControllable } from "./utils.js";

/*
 * Inputs: the fields a plain text box does badly. Each is one real, labelled form control (or a
 * row of them) so autofill, paste and screen readers work, with the motion kept to the characters
 * and numbers that change.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

function FieldText({ id, hint, error }: { id: string; hint?: ReactNode; error?: ReactNode }) {
  if (error)
    return (
      <p className="hd-error" id={`${id}-error`}>
        {error}
      </p>
    );
  if (hint)
    return (
      <p className="hd-hint" id={`${id}-hint`}>
        {hint}
      </p>
    );
  return null;
}
const describe = (id: string, hint?: ReactNode, error?: ReactNode) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

/* ---------------------------------------------------------------- Code field */

export interface OtpFieldProps {
  label: ReactNode;
  /** How many characters the code has. Default 6. */
  length?: number;
  /** Digits only (the phone shows a number pad), or letters and digits. Default "numeric". */
  type?: "numeric" | "alphanumeric";
  value?: string;
  defaultValue?: string;
  onValueChange?: (code: string) => void;
  /** Runs once every box is filled: check the code here. */
  onComplete?: (code: string) => void;
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/**
 * A one-time code in separate boxes that is really one input: the phone offers the code from a
 * text message, a pasted code fills every box, and Backspace walks back. Each character pops into
 * its box as it's typed; the caret blinks in the next empty one.
 */
export function OtpField({ label, length = 6, type = "numeric", value, defaultValue = "", onValueChange, onComplete, hint, error, disabled, className }: OtpFieldProps) {
  const id = useId();
  const [code, setCode] = useControllable(value, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const clean = (s: string) => (type === "numeric" ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase()).slice(0, length);

  function change(raw: string) {
    const next = clean(raw);
    if (next === code) return;
    setCode(next);
    if (next.length === length) onComplete?.(next);
  }

  const active = Math.min(code.length, length - 1);
  return (
    <div className={cx("hd-field", "hd-otp", className)}>
      <label className="hd-label" htmlFor={id}>
        {label}
      </label>
      <div className={cx("hd-otp-row", focused && "is-focused", !!error && "is-invalid", disabled && "is-disabled")} style={{ "--hd-n": length } as Vars}>
        <input
          id={id}
          className="hd-otp-input"
          value={code}
          maxLength={length}
          inputMode={type === "numeric" ? "numeric" : "text"}
          pattern={type === "numeric" ? "[0-9]*" : undefined}
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describe(id, hint, error)}
          onChange={(e) => change(e.target.value)}
          onFocus={(e) => {
            setFocused(true);
            const end = e.target.value.length;
            e.target.setSelectionRange(end, end);
          }}
          onBlur={() => setFocused(false)}
        />
        {Array.from({ length }, (_, i) => {
          const ch = code[i] ?? "";
          return (
            <span key={i} className={cx("hd-otp-box", ch && "is-filled", focused && i === active && "is-active")} aria-hidden="true">
              {ch ? (
                <span key={ch + i} className="hd-otp-char">
                  {ch}
                </span>
              ) : focused && i === active ? (
                <span className="hd-otp-caret" />
              ) : null}
            </span>
          );
        })}
      </div>
      <FieldText id={id} hint={hint} error={error} />
    </div>
  );
}

/* ----------------------------------------------------------------- Tag field */

export interface TagFieldProps {
  label: ReactNode;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  /** Words offered as you type; any other word can still be added. */
  suggestions?: string[];
  /** The most tags it takes. */
  max?: number;
  placeholder?: string;
  hint?: ReactNode;
  className?: string;
}

/**
 * Free words as removable chips in one box: Enter or a comma adds what you typed, Backspace in an
 * empty box picks the last chip and a second press removes it. Pasting "a, b, c" adds three.
 * Each add and removal is said aloud, and a word already there is pointed out instead of doubled.
 */
export function TagField({ label, value, defaultValue = [], onValueChange, suggestions = [], max, placeholder = "Add a tag", hint, className }: TagFieldProps) {
  const id = useId();
  const listId = `${id}-suggestions`;
  const [tags, setTags] = useControllable(value, defaultValue, onValueChange);
  const [text, setText] = useState("");
  const [armed, setArmed] = useState(false);
  const [said, setSaid] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const full = max !== undefined && tags.length >= max;

  function add(raw: string) {
    const words = raw.split(/[,\n]/).map((w) => w.trim()).filter(Boolean);
    if (!words.length) return;
    const next = [...tags];
    const added: string[] = [];
    let dup: string | null = null;
    for (const w of words) {
      if (max !== undefined && next.length >= max) break;
      if (next.some((t) => t.toLowerCase() === w.toLowerCase())) dup = w;
      else {
        next.push(w);
        added.push(w);
      }
    }
    if (added.length) {
      setTags(next);
      setSaid(`Added ${added.join(", ")}. ${next.length} tag${next.length === 1 ? "" : "s"}.`);
    }
    setNote(dup && !added.length ? `"${dup}" is already added.` : null);
    setText("");
  }

  function remove(i: number) {
    const gone = tags[i];
    setTags(tags.filter((_, k) => k !== i));
    setSaid(`Removed ${gone}.`);
    setArmed(false);
    inputRef.current?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      if (text.trim()) {
        e.preventDefault();
        add(text);
      } else if (e.key === ",") e.preventDefault();
    } else if (e.key === "Backspace" && !text && tags.length) {
      e.preventDefault();
      if (armed) remove(tags.length - 1);
      else {
        setArmed(true);
        setSaid(`${tags[tags.length - 1]} selected. Press Backspace again to remove it.`);
      }
    } else if (armed) setArmed(false);
  }

  const offered = suggestions.filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()));
  return (
    <div className={cx("hd-field", "hd-tags", className)}>
      <label className="hd-label" htmlFor={id}>
        {label}
      </label>
      <div className="hd-tags-box" onClick={(e) => e.target === e.currentTarget && inputRef.current?.focus()}>
        <ul className="hd-tags-list" aria-label="Added">
          {tags.map((t, i) => (
            <li key={t} className={cx("hd-tag", armed && i === tags.length - 1 && "is-armed")}>
              <span>{t}</span>
              <button type="button" className="hd-tag-remove" aria-label={`Remove ${t}`} onClick={() => remove(i)}>
                <Icon name="x" size="sm" />
              </button>
            </li>
          ))}
        </ul>
        <input
          ref={inputRef}
          id={id}
          className="hd-tags-input"
          value={text}
          disabled={full}
          placeholder={full ? `Up to ${max}` : placeholder}
          list={offered.length ? listId : undefined}
          aria-describedby={note ? `${id}-note` : hint ? `${id}-hint` : undefined}
          onChange={(e) => {
            const v = e.target.value;
            if (/[,\n]/.test(v)) add(v);
            else {
              setText(v);
              setNote(null);
            }
          }}
          onKeyDown={onKey}
          onBlur={() => {
            setArmed(false);
            if (text.trim() && offered.some((s) => s === text)) add(text);
          }}
          onPaste={(e) => {
            const p = e.clipboardData.getData("text");
            if (/[,\n]/.test(p)) {
              e.preventDefault();
              add(text + p);
            }
          }}
        />
        {offered.length > 0 && (
          <datalist id={listId}>
            {offered.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        )}
      </div>
      {note ? (
        <p className="hd-hint" id={`${id}-note`}>
          {note}
        </p>
      ) : (
        <FieldText id={id} hint={hint ?? "Press Enter or a comma to add."} />
      )}
      <p className="hd-visually-hidden" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------- Number field */

export interface NumberFieldProps {
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  /** How much one press of a button or arrow key changes it. Default 1. */
  step?: number;
  /** How the value is shown, as Intl.NumberFormat options: currency, percent, a unit. */
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/**
 * A number with minus and plus buttons on either side. Hold a button to keep stepping; arrow keys
 * step, Page Up and Down step by ten, Home and End go to the limits. A new value rolls in from the
 * direction it moved; typed values are checked against the limits when you leave the field.
 */
export function NumberField({ label, value, defaultValue = 0, onValueChange, min = -Infinity, max = Infinity, step = 1, formatOptions, locale, hint, disabled, className }: NumberFieldProps) {
  const id = useId();
  const [num, setNum] = useControllable(value, defaultValue, onValueChange);
  const fmt = new Intl.NumberFormat(locale, formatOptions);
  const [text, setText] = useState(fmt.format(num));
  const [roll, setRoll] = useState<{ dir: "up" | "down"; n: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<{ t?: number; i?: number }>({});
  const numRef = useRef(num);
  numRef.current = num;

  useEffect(() => setText(fmt.format(num)), [num, locale, JSON.stringify(formatOptions)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopRepeat(), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Restarts the roll on every change without remounting the input, so focus and the caret stay.
  useEffect(() => {
    const el = inputRef.current;
    if (!el || !roll) return;
    el.classList.remove("is-roll-up", "is-roll-down");
    void el.offsetWidth;
    el.classList.add(`is-roll-${roll.dir}`);
  }, [roll]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const decimals = (String(step).split(".")[1] || "").length;
  const round = (n: number) => Number(n.toFixed(decimals));

  function set(next: number) {
    const v = clamp(round(next));
    if (v === numRef.current) return;
    setRoll({ dir: v > numRef.current ? "up" : "down", n: (roll?.n ?? 0) + 1 });
    numRef.current = v;
    setNum(v);
  }

  function parse(s: string): number | null {
    const group = fmt.formatToParts(11111).find((p) => p.type === "group")?.value ?? ",";
    const dec = fmt.formatToParts(1.1).find((p) => p.type === "decimal")?.value ?? ".";
    const cleaned = s.split(group).join("").replace(dec, ".").replace(/[^0-9.-]/g, "");
    if (!cleaned || cleaned === "-" || cleaned === ".") return null;
    const n = Number(cleaned);
    if (!Number.isFinite(n)) return null;
    return formatOptions?.style === "percent" ? n / 100 : n;
  }

  function commit() {
    const n = parse(text);
    if (n === null) setText(fmt.format(num));
    else {
      set(n);
      setText(fmt.format(clamp(round(n))));
    }
  }

  function startRepeat(delta: number) {
    if (disabled) return;
    set(numRef.current + delta);
    stopRepeat();
    timer.current.t = window.setTimeout(() => {
      timer.current.i = window.setInterval(() => set(numRef.current + delta), 80);
    }, 420);
  }
  function stopRepeat() {
    window.clearTimeout(timer.current.t);
    window.clearInterval(timer.current.i);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    const map: Record<string, number | undefined> = {
      ArrowUp: num + step,
      ArrowDown: num - step,
      PageUp: num + step * 10,
      PageDown: num - step * 10,
      Home: Number.isFinite(min) ? min : undefined,
      End: Number.isFinite(max) ? max : undefined,
    };
    if (e.key in map && map[e.key] !== undefined) {
      e.preventDefault();
      set(map[e.key]!);
    } else if (e.key === "Enter") commit();
  }

  const hold = (delta: number) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      startRepeat(delta);
    },
    onPointerUp: stopRepeat,
    onPointerLeave: stopRepeat,
    onPointerCancel: stopRepeat,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        set(numRef.current + delta);
      }
    },
  });

  return (
    <div className={cx("hd-field", "hd-number", className)}>
      <label className="hd-label" htmlFor={id}>
        {label}
      </label>
      <div className={cx("hd-number-row", disabled && "is-disabled")}>
        <button type="button" className="hd-number-btn" aria-label="Decrease" tabIndex={-1} disabled={disabled || num <= min} {...hold(-step)}>
          <Icon name="minus" />
        </button>
        <div className="hd-number-window">
          <input
            ref={inputRef}
            id={id}
            className="hd-number-input"
            role="spinbutton"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            disabled={disabled}
            aria-valuenow={num}
            aria-valuetext={fmt.format(num)}
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-describedby={hint ? `${id}-hint` : undefined}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={onKey}
          />
        </div>
        <button type="button" className="hd-number-btn" aria-label="Increase" tabIndex={-1} disabled={disabled || num >= max} {...hold(step)}>
          <Icon name="plus" />
        </button>
      </div>
      <FieldText id={id} hint={hint} />
    </div>
  );
}
