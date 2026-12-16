import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, IconButton, SegmentedControl } from "./controls.js";
import { TONE_ICON } from "./content.js";
import { Icon } from "./icon.js";
import { cx } from "./utils.js";

/* ------------------------------------------------------------------- Toast */

export interface ToastOptions {
  message: ReactNode;
  tone?: "info" | "success" | "danger";
  action?: { label: string; onClick: () => void };
  /** Milliseconds; pauses while hovered or focused. */
  duration?: number;
}

interface ToastEntry extends ToastOptions {
  id: number;
}

const ToastContext = createContext<((t: ToastOptions) => void) | null>(null);

/** Wrap the app once; then call `useToast()(…)` anywhere. A toast is never the only place an error is shown. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const counter = useRef(0);
  const show = useCallback((t: ToastOptions) => {
    counter.current += 1;
    setToasts((list) => [...list, { ...t, id: counter.current }]);
  }, []);
  const remove = (id: number) => setToasts((list) => list.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={show}>
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <div className="hd-toasts">
            {toasts.map((t) => (
              <Toast key={t.id} toast={t} onDone={() => remove(t.id)} />
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast needs a ToastProvider above it.");
  return show;
}

function Toast({ toast, onDone }: { toast: ToastEntry; onDone: () => void }) {
  const [paused, setPaused] = useState(false);
  const left = useRef(toast.duration ?? 5000);
  const started = useRef(Date.now());

  useEffect(() => {
    if (paused) return;
    started.current = Date.now();
    const id = setTimeout(onDone, left.current);
    return () => {
      clearTimeout(id);
      left.current -= Date.now() - started.current;
    };
  }, [paused, onDone]);

  return (
    <div
      role={toast.tone === "danger" ? "alert" : "status"}
      className={cx("hd-toast", toast.tone && `hd-toast-${toast.tone}`)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {toast.tone && <Icon name={TONE_ICON[toast.tone]} className="hd-toast-icon" />}
      <span>{toast.message}</span>
      {toast.action && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            toast.action!.onClick();
            onDone();
          }}
        >
          {toast.action.label}
        </Button>
      )}
      <IconButton label="Dismiss" size="sm" onClick={onDone}>
        <Icon name="x" size="sm" />
      </IconButton>
    </div>
  );
}

/* ---------------------------------------------------------------- Skeleton */

export interface SkeletonProps {
  /** Number of text lines. */
  lines?: number;
  /** Adds a title bar above the lines. */
  title?: boolean;
  /** Read to screen readers while loading. */
  label?: string;
  className?: string;
}

/** Match the real layout; content cross-fades in. Shimmer starts only past 300ms. */
export function Skeleton({ lines = 3, title, label = "Loading", className }: SkeletonProps) {
  return (
    <div className={cx("hd-skeleton-block", className)} role="status" aria-label={label}>
      {title && <span className="hd-skeleton hd-skeleton-title" />}
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="hd-skeleton hd-skeleton-line" style={i === lines - 1 ? { width: "70%" } : undefined} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------ Empty and error */

export interface EmptyStateProps {
  /** What will appear here. */
  title: ReactNode;
  /** Why it is empty. */
  children?: ReactNode;
  /** The first action, usually a primary button. */
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({ title, children, action, icon, className }: EmptyStateProps) {
  return (
    <div className={cx("hd-empty", className)}>
      {icon && <div aria-hidden="true">{icon}</div>}
      <h3 className="hd-empty-title">{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export interface ErrorStateProps {
  /** What happened, in plain words. */
  title: ReactNode;
  /** What to do about it. */
  children?: ReactNode;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ title, children, onRetry, className }: ErrorStateProps) {
  return (
    <div className={cx("hd-empty", "hd-error-state", className)} role="alert">
      <h3 className="hd-empty-title">{title}</h3>
      {children && <p>{children}</p>}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------- Selection toolbar */

export interface SelectionToolbarProps {
  count: number;
  /** What is selected, for the count: "3 orders selected". */
  noun?: string;
  /** Two to four actions. */
  children: ReactNode;
  onClear: () => void;
  className?: string;
}

/** Rises in when something is selected; Esc clears. */
export function SelectionToolbar({ count, noun = "items", children, onClear, className }: SelectionToolbarProps) {
  useEffect(() => {
    if (count === 0) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClear();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count, onClear]);
  if (count === 0) return null;
  return (
    <div role="toolbar" aria-label="Selection" className={cx("hd-selection", className)}>
      <span className="hd-selection-count" aria-live="polite">
        {count} {noun} selected
      </span>
      {children}
      <Button variant="ghost" size="sm" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------ Theme switch */

export type ThemeSetting = "light" | "dark" | "system";

/** Reads and sets data-theme on the root element, keeping the choice in localStorage. "system" removes the attribute. */
export function useTheme(storageKey = "hd-theme"): [ThemeSetting, (t: ThemeSetting) => void] {
  const [theme, setThemeState] = useState<ThemeSetting>(() => {
    try {
      const saved = typeof localStorage === "undefined" ? null : localStorage.getItem(storageKey);
      return saved === "light" || saved === "dark" ? saved : "system";
    } catch {
      /* a sandboxed frame or blocked storage throws on read; follow the system */
      return "system";
    }
  });
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("hd-theme-changing");
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    const id = setTimeout(() => root.classList.remove("hd-theme-changing"), 300);
    try {
      if (theme === "system") localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, theme);
    } catch {
      /* storage can be off; the setting still applies for this visit */
    }
    return () => clearTimeout(id);
  }, [theme, storageKey]);
  return [theme, setThemeState];
}

export function ThemeSwitch({ className }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  return (
    <SegmentedControl
      label="Theme"
      className={className}
      value={theme}
      onValueChange={(v) => setTheme(v as ThemeSetting)}
      options={[
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
        { value: "system", label: "System" },
      ]}
    />
  );
}
