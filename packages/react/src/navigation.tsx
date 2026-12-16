import { useEffect, useId, useState, type ReactNode } from "react";
import { IconButton, type NavItem } from "./controls.js";
import { Drawer } from "./overlays.js";
import { cx } from "./utils.js";

/* ------------------------------------------------------------------ Top bar */

export interface TopBarProps {
  /** The logo and name, usually a link home. */
  brand: ReactNode;
  links?: NavItem[];
  /** Buttons on the right; at most one primary. */
  actions?: ReactNode;
  /** What the phone menu holds besides the links, for example the theme switch and the main action. */
  menuExtras?: ReactNode;
  className?: string;
}

/**
 * Sticky, 64px tall. Below 860px the links fold into a menu button that stays at the
 * right edge and opens a sheet holding the links and `menuExtras`.
 */
export function TopBar({ brand, links = [], actions, menuExtras, className }: TopBarProps) {
  const [open, setOpen] = useState(false);
  const sheetId = useId();
  return (
    <header className={cx("hd-topbar", className)}>
      <div className="hd-topbar-inner">
        <div className="hd-topbar-brand">{brand}</div>
        {links.length > 0 && (
          <nav aria-label="Main" className="hd-topbar-links">
            {links.map((l, i) => (
              <a key={i} href={l.href} aria-current={l.current ? "page" : undefined}>
                {l.label}
              </a>
            ))}
          </nav>
        )}
        <div className="hd-topbar-actions">
          {actions && <div className="hd-topbar-wide">{actions}</div>}
          <IconButton
            label="Open menu"
            variant="secondary"
            className="hd-topbar-menu"
            aria-expanded={open}
            aria-controls={open ? sheetId : undefined}
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
          </IconButton>
        </div>
      </div>
      <Drawer id={sheetId} open={open} onClose={() => setOpen(false)} title="Menu" side="bottom">
        <nav aria-label="Main" className="hd-sheet-links">
          {links.map((l, i) => (
            <a key={i} href={l.href} aria-current={l.current ? "page" : undefined} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
        {menuExtras}
      </Drawer>
    </header>
  );
}

function MenuIcon() {
  return (
    <svg className="hd-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

/* ------------------------------------------------------------------ Sidebar */

export interface SidebarGroup {
  heading?: ReactNode;
  items: NavItem[];
}

export function Sidebar({ groups, label = "Sections", className }: { groups: SidebarGroup[]; label?: string; className?: string }) {
  return (
    <nav aria-label={label} className={cx("hd-sidebar", className)}>
      {groups.map((g, gi) => (
        <div key={gi} className="hd-sidebar-group">
          {g.heading && <p className="hd-sidebar-heading">{g.heading}</p>}
          <ul>
            {g.items.map((item, i) => (
              <li key={i}>
                <a href={item.href} aria-current={item.current ? "page" : undefined}>
                  {item.icon && (
                    <span className="hd-sidebar-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span className="hd-sidebar-label">{item.label}</span>
                  {item.count !== undefined && <span className="hd-badge hd-badge-neutral">{item.count}</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/* -------------------------------------------------------------- Breadcrumbs */

export interface Crumb {
  label: ReactNode;
  href?: string;
}

/** The last crumb is the current page. On phones only the parent shows, as a back link. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cx("hd-crumbs", className)}>
      <ol>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          const parent = i === items.length - 2;
          return (
            <li key={i} className={cx(parent && "is-parent")}>
              {last ? <span aria-current="page">{c.label}</span> : <a href={c.href}>{c.label}</a>}
              {!last && (
                <span className="hd-crumbs-sep" aria-hidden="true">
                  ›
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* --------------------------------------------------------------- Pagination */

/** The page numbers to show: first, last, the current page and its neighbours, with "…" for gaps. */
export function pageRange(current: number, total: number, siblings = 1): Array<number | "…"> {
  if (total <= 0) return [];
  const pages = new Set<number>([1, total]);
  for (let p = current - siblings; p <= current + siblings; p++) if (p >= 1 && p <= total) pages.add(p);
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  sorted.forEach((p, i) => {
    if (i > 0) {
      const gap = p - sorted[i - 1];
      if (gap === 2) out.push(p - 1);
      else if (gap > 2) out.push("…");
    }
    out.push(p);
  });
  return out;
}

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** What the items are called, for the summary line: "41 to 60 of 312 orders". */
  noun?: string;
  className?: string;
}

export function Pagination({ page, pageSize, total, onPageChange, noun = "", className }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className={cx("hd-pagination", className)}>
      <p className="hd-pagination-summary">
        {from} to {to} of {total}
        {noun ? ` ${noun}` : ""}
      </p>
      <div className="hd-pagination-pages">
        <button type="button" className="hd-btn hd-btn-secondary hd-btn-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        <span className="hd-pagination-short">
          Page {page} of {pages}
        </span>
        <ul className="hd-pagination-numbers">
          {pageRange(page, pages).map((p, i) =>
            p === "…" ? (
              <li key={`gap-${i}`} aria-hidden="true" className="hd-pagination-gap">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  aria-label={`Page ${p}`}
                  aria-current={p === page ? "page" : undefined}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            ),
          )}
        </ul>
        <button type="button" className="hd-btn hd-btn-secondary hd-btn-sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------- Footer */

export interface FooterColumn {
  heading: ReactNode;
  links: Array<{ label: ReactNode; href: string }>;
}

export function Footer({
  brand,
  blurb,
  columns,
  legal,
  className,
}: {
  brand: ReactNode;
  blurb?: ReactNode;
  columns: FooterColumn[];
  legal?: ReactNode;
  className?: string;
}) {
  return (
    <footer className={cx("hd-footer", className)}>
      <div className="hd-footer-inner">
        <div className="hd-footer-brand">
          {brand}
          {blurb && <p>{blurb}</p>}
        </div>
        {columns.map((c, i) => (
          <div key={i} className="hd-footer-col">
            <p className="hd-footer-heading">{c.heading}</p>
            <ul>
              {c.links.map((l, j) => (
                <li key={j}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {legal && <div className="hd-footer-legal">{legal}</div>}
    </footer>
  );
}

/* --------------------------------------------------- Command palette hotkey */

/** Calls `onOpen` when Cmd+K or Ctrl+K is pressed anywhere on the page. */
export function useCommandK(onOpen: () => void) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpen]);
}
