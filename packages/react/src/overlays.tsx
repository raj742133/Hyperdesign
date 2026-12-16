import { cloneElement, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./controls.js";
import { cx, rovingIndex, useOverlay, useScrollLock } from "./utils.js";

function Portal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

function CloseIcon() {
  return (
    <svg className="hd-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/* ------------------------------------------------------------------- Modal */

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  /** Buttons at the bottom; the main action last. */
  footer?: ReactNode;
  id?: string;
  className?: string;
}

/** Focus moves in and stays in, Esc closes, focus goes back to the trigger, the page behind does not scroll. On phones it becomes a sheet. */
export function Modal({ open, onClose, title, children, footer, id, className }: ModalProps) {
  const titleId = useId();
  const ref = useOverlay(open, onClose, { trap: true });
  useScrollLock(open);
  if (!open) return null;
  return (
    <Portal>
      <div className="hd-overlay" onMouseDown={onClose} />
      <div ref={ref} id={id} role="dialog" aria-modal="true" aria-labelledby={titleId} className={cx("hd-modal", className)} tabIndex={-1}>
        <div className="hd-overlay-head">
          <h2 id={titleId} className="hd-overlay-title">
            {title}
          </h2>
          <IconButton label="Close" size="sm" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
        <div className="hd-overlay-body">{children}</div>
        {footer && <div className="hd-overlay-foot">{footer}</div>}
      </div>
    </Portal>
  );
}

/* ------------------------------------------------------------------ Drawer */

export interface DrawerProps extends ModalProps {
  side?: "right" | "bottom";
  /** A non-modal drawer leaves the list behind it usable on desktop. */
  modal?: boolean;
}

export function Drawer({ open, onClose, title, children, footer, side = "right", modal = true, id, className }: DrawerProps) {
  const titleId = useId();
  const ref = useOverlay(open, onClose, { trap: modal });
  useScrollLock(open && modal);
  if (!open) return null;
  return (
    <Portal>
      {modal && <div className="hd-overlay" onMouseDown={onClose} />}
      <div
        ref={ref}
        id={id}
        role="dialog"
        aria-modal={modal || undefined}
        aria-labelledby={titleId}
        className={cx("hd-drawer", `hd-drawer-${side}`, className)}
        tabIndex={-1}
      >
        <div className="hd-overlay-head">
          <h2 id={titleId} className="hd-overlay-title">
            {title}
          </h2>
          <IconButton label="Close" size="sm" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
        <div className="hd-overlay-body">{children}</div>
        {footer && <div className="hd-overlay-foot">{footer}</div>}
      </div>
    </Portal>
  );
}

/* --------------------------------------------------------- Dropdown menu */

export interface MenuItem {
  label: ReactNode;
  /** Plain text for type-ahead when the label isn't a string. */
  textValue?: string;
  onSelect: () => void;
  icon?: ReactNode;
  shortcut?: string;
  /** A destructive item sits last, in danger colour, behind a divider. */
  danger?: boolean;
  disabled?: boolean;
}

export interface MenuProps {
  /** The button that opens the menu. It gets aria-haspopup, aria-expanded and the click handler. */
  trigger: ReactElement<any>;
  items: MenuItem[];
  label?: string;
  className?: string;
}

export function Menu({ trigger, items, label, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [above, setAbove] = useState(false);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const ordered = useMemo(() => [...items.filter((i) => !i.danger), ...items.filter((i) => i.danger)], [items]);
  const text = (i: MenuItem) => (i.textValue ?? (typeof i.label === "string" ? i.label : "")).toLowerCase();

  function close(refocus = true) {
    setOpen(false);
    if (refocus) wrapRef.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (rect && typeof window !== "undefined") setAbove(window.innerHeight - rect.bottom < 240 && rect.top > 240);
    listRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')[active]?.focus();
    function outside(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open, active]);

  function pick(item: MenuItem) {
    if (item.disabled) return;
    close();
    item.onSelect();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      close();
      return;
    }
    const next = rovingIndex(e.key, active, ordered.length, "vertical");
    if (next !== null) {
      e.preventDefault();
      setActive(next);
      return;
    }
    if (e.key.length === 1 && /\S/.test(e.key)) {
      const now = Date.now();
      typed.current.text = (now - typed.current.at > 600 ? "" : typed.current.text) + e.key.toLowerCase();
      typed.current.at = now;
      const hit = ordered.findIndex((i) => text(i).startsWith(typed.current.text));
      if (hit >= 0) setActive(hit);
    }
  }

  const triggerEl = cloneElement(trigger, {
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": open ? menuId : undefined,
    onClick: () => {
      setActive(0);
      setOpen((o) => !o);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive(e.key === "ArrowUp" ? ordered.length - 1 : 0);
        setOpen(true);
      }
    },
  });

  const firstDanger = ordered.findIndex((i) => i.danger);
  return (
    <div ref={wrapRef} className={cx("hd-menu-wrap", className)}>
      {triggerEl}
      {open && (
        <div ref={listRef} id={menuId} role="menu" aria-label={label} className={cx("hd-menu", above && "is-above")} onKeyDown={onKeyDown}>
          {ordered.map((item, i) => (
            <div key={i} role="none">
              {i === firstDanger && i > 0 && <hr className="hd-menu-sep" />}
              <button
                type="button"
                role="menuitem"
                tabIndex={i === active ? 0 : -1}
                aria-disabled={item.disabled || undefined}
                className={cx("hd-menu-item", item.danger && "is-danger")}
                onClick={() => pick(item)}
                onMouseEnter={() => setActive(i)}
              >
                {item.icon && <span aria-hidden="true">{item.icon}</span>}
                <span className="hd-menu-label">{item.label}</span>
                {item.shortcut && <kbd className="hd-kbd">{item.shortcut}</kbd>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Tooltip */

export interface TooltipProps {
  /** An icon's name or a shortcut. Never something the person must read to go on. */
  content: ReactNode;
  children: ReactElement<any>;
  /** Hover delay in milliseconds; keyboard focus shows it at once. */
  delay?: number;
}

export function Tooltip({ content, children, delay = 500 }: TooltipProps) {
  const [shown, setShown] = useState(false);
  const id = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clear, []);
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setShown(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shown]);

  const child = cloneElement(children, {
    "aria-describedby": id,
    onMouseEnter: () => {
      clear();
      timer.current = setTimeout(() => setShown(true), delay);
    },
    onMouseLeave: () => {
      clear();
      setShown(false);
    },
    onFocus: () => setShown(true),
    onBlur: () => setShown(false),
  });

  return (
    <span className="hd-tooltip-wrap">
      {child}
      <span role="tooltip" id={id} className={cx("hd-tooltip", shown && "is-shown")} hidden={!shown}>
        {content}
      </span>
    </span>
  );
}

/* ----------------------------------------------------------------- Popover */

export interface PopoverProps {
  trigger: ReactElement<any>;
  title: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keep it open on an outside click, for example while it holds unsaved input. */
  keepOpenOnOutsideClick?: boolean;
  className?: string;
}

export function Popover({ trigger, title, children, open: openProp, onOpenChange, keepOpenOnOutsideClick, className }: PopoverProps) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setInner(v);
    onOpenChange?.(v);
  };
  const titleId = useId();
  const popId = useId();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const ref = useOverlay(open, () => setOpen(false));

  useEffect(() => {
    if (!open || keepOpenOnOutsideClick) return;
    function outside(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  });

  const triggerEl = cloneElement(trigger, {
    "aria-expanded": open,
    "aria-controls": open ? popId : undefined,
    "aria-haspopup": "dialog",
    onClick: () => setOpen(!open),
  });

  return (
    <span ref={wrapRef} className="hd-popover-wrap">
      {triggerEl}
      {open && (
        <div ref={ref} id={popId} role="dialog" aria-labelledby={titleId} className={cx("hd-popover", className)} tabIndex={-1}>
          <p id={titleId} className="hd-popover-title">
            {title}
          </p>
          {children}
        </div>
      )}
    </span>
  );
}

/* --------------------------------------------------------- Command palette */

export interface Command {
  id: string;
  label: string;
  group: string;
  keywords?: string[];
  shortcut?: string;
  run: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: Command[];
  /** Shown when the query is empty. */
  recent?: Command[];
  placeholder?: string;
  /** Offered when nothing matches, for example a full search. */
  onSearchEverywhere?: (query: string) => void;
}

/** Filters by every word of the query against the label and keywords. */
export function matchCommands(commands: Command[], query: string): Command[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return commands;
  return commands.filter((c) => {
    const hay = [c.label, ...(c.keywords ?? [])].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export function CommandPalette({
  open,
  onClose,
  commands,
  recent,
  placeholder = "Type a command or search",
  onSearchEverywhere,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const ref = useOverlay(open, onClose, { trap: true, initialFocus: () => inputRef.current });
  useScrollLock(open);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const results = query.trim() ? matchCommands(commands, query) : recent && recent.length ? recent : commands;
  const groups: Array<[string, Command[]]> = [];
  for (const c of results) {
    const g = groups.find(([name]) => name === (query.trim() ? c.group : recent?.length ? "Recent" : c.group));
    if (g) g[1].push(c);
    else groups.push([query.trim() ? c.group : recent?.length ? "Recent" : c.group, [c]]);
  }
  const flat = groups.flatMap(([, list]) => list);

  function run(c: Command) {
    onClose();
    c.run();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setActive((a) => rovingIndex(e.key, a, flat.length, "vertical") ?? a);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) run(flat[active]);
      else if (onSearchEverywhere && query.trim()) {
        onClose();
        onSearchEverywhere(query);
      }
    }
  }

  if (!open) return null;
  let index = -1;
  return (
    <Portal>
      <div className="hd-overlay" onMouseDown={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Command palette" className="hd-palette">
        <input
          ref={inputRef}
          className="hd-palette-input"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={flat[active] ? `${listId}-${flat[active].id}` : undefined}
          aria-autocomplete="list"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <div id={listId} role="listbox" aria-label="Results" className="hd-palette-list">
          {flat.length === 0 ? (
            <div className="hd-palette-empty">
              <p>Nothing matches “{query}”.</p>
              {onSearchEverywhere && (
                <button
                  type="button"
                  className="hd-btn hd-btn-secondary hd-btn-sm"
                  onClick={() => {
                    onClose();
                    onSearchEverywhere(query);
                  }}
                >
                  Search everywhere
                </button>
              )}
            </div>
          ) : (
            groups.map(([name, list]) => (
              <div key={name} role="group" aria-label={name} className="hd-palette-group">
                <p className="hd-palette-heading" aria-hidden="true">
                  {name}
                </p>
                {list.map((c) => {
                  index += 1;
                  const i = index;
                  return (
                    <div
                      key={c.id}
                      id={`${listId}-${c.id}`}
                      role="option"
                      aria-selected={i === active}
                      className={cx("hd-palette-row", i === active && "is-active")}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => run(c)}
                    >
                      <span>{c.label}</span>
                      {c.shortcut && <kbd className="hd-kbd">{c.shortcut}</kbd>}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </Portal>
  );
}
