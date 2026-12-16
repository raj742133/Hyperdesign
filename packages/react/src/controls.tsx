import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Icon } from "./icon.js";
import { cx, rovingIndex, useControllable, useIsoLayoutEffect } from "./utils.js";

/* ------------------------------------------------------------------ Button */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner in place of the icon and keeps the label, so the width stays put. */
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, icon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx("hd-btn", `hd-btn-${variant}`, `hd-btn-${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
});

export function Spinner({ label }: { label?: string }) {
  return <span className="hd-spinner" role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export interface IconButtonProps extends Omit<ButtonProps, "icon" | "children"> {
  /** The button's name for screen readers. Required, because the button has no text. */
  label: string;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = "ghost", className, children, ...rest },
  ref,
) {
  return (
    <Button ref={ref} variant={variant} aria-label={label} className={cx("hd-icon-btn", className)} {...rest}>
      {children}
    </Button>
  );
});

/* -------------------------------------------------------- Hold to confirm */

export interface HoldButtonProps extends Omit<ButtonProps, "onClick"> {
  /** Runs once the button has been held for the full time. */
  onConfirm: () => void;
  /** How long to hold, in milliseconds. */
  duration?: number;
  /** Read to screen readers, for example "Hold to delete". */
  hint?: string;
}

export function HoldButton({
  onConfirm,
  duration = 1200,
  hint = "Hold to confirm",
  className,
  children,
  variant = "danger",
  style,
  ...rest
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintId = useId();

  function start() {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, duration);
  }
  function stop() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }
  useEffect(() => stop, []);

  return (
    <>
      <Button
        variant={variant}
        className={cx("hd-hold", holding && "is-holding", className)}
        style={{ ...style, ["--hd-hold-duration" as string]: `${duration}ms` }}
        aria-describedby={hintId}
        onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
          if (e.button === 0) start();
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e: KeyboardEvent<HTMLButtonElement>) => {
          if (e.key === " " || e.key === "Enter") stop();
        }}
        {...rest}
      >
        <span>{children}</span>
      </Button>
      <span id={hintId} className="hd-visually-hidden">
        {hint}
      </span>
    </>
  );
}

/* ------------------------------------------------------------------ Fields */

interface FieldFrameProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  ok?: ReactNode;
  className?: string;
  children: ReactNode;
}

function FieldFrame({ id, label, hint, error, ok, className, children }: FieldFrameProps) {
  return (
    <div className={cx("hd-field", className)}>
      <label className="hd-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="hd-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error ? (
        <p className="hd-error" id={`${id}-error`}>
          {error}
        </p>
      ) : ok ? (
        <p className="hd-ok" id={`${id}-ok`}>
          {ok}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint: unknown, error: unknown) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

type InputLike = InputHTMLAttributes<HTMLInputElement> & TextareaHTMLAttributes<HTMLTextAreaElement>;

export interface TextFieldProps extends Omit<InputLike, "size"> {
  label: ReactNode;
  hint?: ReactNode;
  /** An error from the caller, for example after the server said no. */
  error?: ReactNode;
  /** Live feedback: return a message when the value is wrong, nothing when it's right. Checked on blur, then on every change once it has been wrong. */
  validate?: (value: string) => ReactNode | undefined;
  /** Shown once a value that was wrong becomes right. */
  okMessage?: ReactNode;
  multiline?: boolean;
}

export const TextField = forwardRef<HTMLInputElement | HTMLTextAreaElement, TextFieldProps>(function TextField(
  { label, hint, error, validate, okMessage, multiline, id: idProp, className, onBlur, onChange, ...rest },
  ref,
) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const [ownError, setOwnError] = useState<ReactNode>(undefined);
  const [wasWrong, setWasWrong] = useState(false);
  const shown = error ?? ownError;
  const ok = wasWrong && !shown ? okMessage : undefined;

  function check(value: string) {
    if (!validate) return;
    const msg = validate(value);
    setOwnError(msg || undefined);
    if (msg) setWasWrong(true);
  }

  const shared = {
    id,
    className: cx("hd-input", multiline && "hd-textarea"),
    "aria-invalid": shown ? true : undefined,
    "aria-describedby": describedBy(id, hint, shown) ?? (ok ? `${id}-ok` : undefined),
    onBlur: (e: any) => {
      check(e.target.value);
      onBlur?.(e);
    },
    onChange: (e: any) => {
      if (wasWrong) check(e.target.value);
      onChange?.(e);
    },
  };

  return (
    <FieldFrame id={id} label={label} hint={hint} error={shown} ok={ok} className={className}>
      {multiline ? (
        <textarea ref={ref as any} {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
      ) : (
        <input ref={ref as any} {...(rest as InputHTMLAttributes<HTMLInputElement>)} {...shared} />
      )}
    </FieldFrame>
  );
});

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  options: SelectOption[];
}

/** A native select, which brings arrow keys, type-ahead and announcements for free. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, options, id: idProp, className, ...rest },
  ref,
) {
  const autoId = useId();
  const id = idProp ?? autoId;
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} className={className}>
      <select
        ref={ref}
        id={id}
        className="hd-input hd-select"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label as any}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
});

/* ------------------------------------------------ Switch, checkbox, radio */

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  /** Says what it turns on, not "On/Off". */
  label: ReactNode;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: InputHTMLAttributes<HTMLInputElement>["onChange"];
}

export function Switch({ label, className, onCheckedChange, onChange, ...rest }: SwitchProps) {
  return (
    <label className={cx("hd-switch-label", className)}>
      <input
        type="checkbox"
        role="switch"
        className="hd-switch"
        onChange={(e) => {
          onCheckedChange?.(e.target.checked);
          onChange?.(e);
        }}
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cx("hd-check", className)}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}

export function Radio({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cx("hd-check", className)}>
      <input type="radio" {...rest} />
      <span>{label}</span>
    </label>
  );
}

export interface RadioGroupProps {
  legend: ReactNode;
  name?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

export function RadioGroup({ legend, name, options, value, defaultValue = "", onValueChange, className }: RadioGroupProps) {
  const autoName = useId();
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange);
  return (
    <fieldset className={cx("hd-fieldset", className)}>
      <legend className="hd-label">{legend}</legend>
      {options.map((o) => (
        <Radio
          key={o.value}
          name={name ?? autoName}
          value={o.value}
          label={o.label}
          disabled={o.disabled}
          checked={current === o.value}
          onChange={() => setCurrent(o.value)}
        />
      ))}
    </fieldset>
  );
}

/* ---------------------------------------- Tabs and segmented control */

function useGlide(listRef: React.RefObject<HTMLElement | null>, selector: string, dep: unknown) {
  const [box, setBox] = useState<{ left: number; width: number } | null>(null);
  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>(selector);
    if (!list || !active) return;
    setBox({ left: active.offsetLeft, width: active.offsetWidth });
  }, [dep]);
  return box ? { transform: `translateX(${box.left}px)`, width: `${box.width}px` } : { opacity: 0 };
}

export interface TabItem {
  id: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  /** Names the tab list for screen readers. */
  label: string;
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  className?: string;
}

/** Tabs with one highlight that slides between them. */
export function Tabs({ label, items, value, defaultValue, onValueChange, className }: TabsProps) {
  const base = useId();
  const [current, setCurrent] = useControllable(value, defaultValue ?? items[0]?.id ?? "", onValueChange);
  const listRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(listRef, '[aria-selected="true"]', current);
  const enabled = items.filter((i) => !i.disabled);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const index = enabled.findIndex((i) => i.id === current);
    const next = rovingIndex(e.key, index, enabled.length, "horizontal");
    if (next === null) return;
    e.preventDefault();
    const id = enabled[next].id;
    setCurrent(id);
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${base}-tab-${id}`)}`)?.focus();
  }

  return (
    <div className={cx("hd-tabs", className)}>
      <div ref={listRef} role="tablist" aria-label={label} className="hd-tablist" onKeyDown={onKeyDown}>
        <span className="hd-glide" aria-hidden="true" style={glide} />
        {items.map((item) => {
          const selected = item.id === current;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${base}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => setCurrent(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${base}-panel-${item.id}`}
          aria-labelledby={`${base}-tab-${item.id}`}
          hidden={item.id !== current}
          tabIndex={0}
          className="hd-tabpanel"
        >
          {item.id === current ? item.content : null}
        </div>
      ))}
    </div>
  );
}

export interface SegmentedControlProps {
  label: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

/** Two to five options in a sunken track, with the same sliding highlight as the tabs. */
export function SegmentedControl({ label, options, value, defaultValue, onValueChange, className }: SegmentedControlProps) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? options[0]?.value ?? "", onValueChange);
  const listRef = useRef<HTMLDivElement>(null);
  const glide = useGlide(listRef, '[aria-checked="true"]', current);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const index = options.findIndex((o) => o.value === current);
    const next = rovingIndex(e.key, index, options.length);
    if (next === null) return;
    e.preventDefault();
    setCurrent(options[next].value);
    listRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div ref={listRef} role="radiogroup" aria-label={label} className={cx("hd-segmented", className)} onKeyDown={onKeyDown}>
      <span className="hd-glide" aria-hidden="true" style={glide} />
      {options.map((o) => {
        const on = o.value === current;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={o.disabled}
            onClick={() => setCurrent(o.value)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------- Bottom tab bar */

export interface NavItem {
  label: ReactNode;
  href: string;
  icon?: ReactNode;
  current?: boolean;
  /** A count shown at the end, for example unread items. */
  count?: number;
}

/** Phone navigation: three to five items, icon and short label always shown. */
export function BottomTabBar({ items, label = "Main", className }: { items: NavItem[]; label?: string; className?: string }) {
  return (
    <nav aria-label={label} className={cx("hd-bottom-tabs", className)}>
      {items.slice(0, 5).map((item, i) => (
        <a key={i} href={item.href} aria-current={item.current ? "page" : undefined}>
          <span className="hd-bottom-tabs-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ Slider */

export interface SliderProps {
  label: ReactNode;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** How the value reads in words, for example (v) => `${v} minutes`. */
  formatValue?: (value: number) => string;
  disabled?: boolean;
  className?: string;
}

export function Slider({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onValueChange,
  formatValue = String,
  disabled,
  className,
}: SliderProps) {
  const labelId = useId();
  const [current, setCurrent] = useControllable(value, defaultValue ?? min, onValueChange);
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
  const pct = max === min ? 0 : ((current - min) / (max - min)) * 100;

  function fromPointer(clientX: number) {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setCurrent(clamp(min + ((clientX - rect.left) / rect.width) * (max - min)));
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const big = step * 10;
    const map: Record<string, number> = {
      ArrowRight: current + step,
      ArrowUp: current + step,
      ArrowLeft: current - step,
      ArrowDown: current - step,
      PageUp: current + big,
      PageDown: current - big,
      Home: min,
      End: max,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    setCurrent(clamp(map[e.key]));
  }

  return (
    <div className={cx("hd-field", className)}>
      <div className="hd-slider-head">
        <span className="hd-label" id={labelId}>
          {label}
        </span>
        <output className="hd-slider-value">{formatValue(current)}</output>
      </div>
      <div
        ref={trackRef}
        className={cx("hd-slider", dragging && "is-dragging")}
        onPointerDown={(e) => {
          if (disabled) return;
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          setDragging(true);
          fromPointer(e.clientX);
        }}
        onPointerMove={(e) => dragging && fromPointer(e.clientX)}
        onPointerUp={() => setDragging(false)}
      >
        <span className="hd-slider-track" />
        <span className="hd-slider-fill" style={{ width: `${pct}%` }} />
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={labelId}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={formatValue(current)}
          aria-disabled={disabled || undefined}
          className="hd-slider-thumb"
          style={{ left: `${pct}%` }}
          onKeyDown={disabled ? undefined : onKeyDown}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- File upload */

export interface UploadItem {
  id: string;
  file: File;
  /** 0 to 100 while uploading; leave it out when the caller doesn't upload. */
  progress?: number;
  error?: string;
}

export interface FileUploadProps {
  label: ReactNode;
  /** Says what it takes before anything is dropped, for example "PDF or PNG, up to 10 MB". */
  description: ReactNode;
  accept?: string;
  multiple?: boolean;
  /** Largest file allowed, in bytes. */
  maxSize?: number;
  /** Called with the files that passed the checks. */
  onFilesAdded?: (files: File[]) => void;
  onRemove?: (item: UploadItem) => void;
  /** Progress per file id, for callers that upload. */
  progress?: Record<string, number>;
  className?: string;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
}

let uploadCounter = 0;

export function FileUpload({
  label,
  description,
  accept,
  multiple = true,
  maxSize,
  onFilesAdded,
  onRemove,
  progress,
  className,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const descId = useId();

  function add(list: FileList | File[] | null) {
    if (!list) return;
    const files = Array.from(list);
    const next = files.map<UploadItem>((file) => ({
      id: `hd-file-${++uploadCounter}`,
      file,
      error:
        maxSize !== undefined && file.size > maxSize
          ? `This file is ${formatBytes(file.size)}; the limit is ${formatBytes(maxSize)}.`
          : undefined,
    }));
    setItems((prev) => (multiple ? [...prev, ...next] : next.slice(0, 1)));
    const good = next.filter((i) => !i.error).map((i) => i.file);
    if (good.length) onFilesAdded?.(good);
  }

  return (
    <div className={cx("hd-field", className)}>
      <span className="hd-label">{label}</span>
      <button
        type="button"
        className={cx("hd-drop", over && "is-over")}
        aria-describedby={descId}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer?.files ?? null);
        }}
      >
        <strong>Choose files or drop them here</strong>
        <span id={descId} className="hd-hint">
          {description}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      {items.length > 0 && (
        <ul className="hd-files">
          {items.map((item) => {
            const p = progress?.[item.id] ?? item.progress;
            return (
              <li key={item.id} className="hd-file">
                <span>
                  {item.file.name} <span className="hd-hint">{formatBytes(item.file.size)}</span>
                </span>
                <IconButton
                  label={`Remove ${item.file.name}`}
                  size="sm"
                  onClick={() => {
                    setItems((prev) => prev.filter((i) => i.id !== item.id));
                    onRemove?.(item);
                  }}
                >
                  <Icon name="x" size="sm" />
                </IconButton>
                {item.error ? (
                  <p className="hd-error">{item.error}</p>
                ) : p !== undefined ? (
                  <ProgressBarInline value={p} label={`Uploading ${item.file.name}`} />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ProgressBarInline({ value, label }: { value: number; label: string }) {
  return (
    <div className="hd-bar hd-bar-thin" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span style={{ width: `${value}%` }} />
    </div>
  );
}
