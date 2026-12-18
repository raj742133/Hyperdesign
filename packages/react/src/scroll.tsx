import {
  Children,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { usePlayIn, useReducedMotion } from "./effects.js";
import { cx, prefersReducedMotion } from "./utils.js";

/*
 * Scroll: effects tied to scrolling, for landing pages and long stories. The scroll-linked ones
 * (zoom, stacking, shrinking header) follow the scroll position every frame through one CSS
 * variable, so React never renders while you scroll; they move nothing with less motion asked.
 * They follow the nearest scrolling box around them, or the page when there is none.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** The nearest ancestor that scrolls up and down, or null for the page. */
export function scrollParent(el: Element | null): HTMLElement | null {
  if (typeof window === "undefined") return null;
  for (let p = el?.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if (oy === "auto" || oy === "scroll" || oy === "overlay") return p;
  }
  return null;
}

interface Frame {
  /** The scrolling box's top edge and height on screen, in px. */
  rootTop: number;
  rootHeight: number;
}

/**
 * Calls `fn` once per frame while the scroll position or size changes, and once at the start, with
 * the scrolling box around `ref` (or the page). Returns nothing; `fn` writes straight to the DOM.
 */
function useScrollFrame(ref: RefObject<HTMLElement | null>, fn: (el: HTMLElement, f: Frame) => void, enabled = true) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const root = scrollParent(el);
    const src: HTMLElement | Window = root ?? window;
    let raf = 0;
    const frame = () => {
      raf = 0;
      const r = root?.getBoundingClientRect();
      latest.current(el, { rootTop: r ? r.top : 0, rootHeight: root ? root.clientHeight : window.innerHeight });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    src.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll);
    ro?.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      src.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro?.disconnect();
    };
  }, [ref, enabled]);
}

/* -------------------------------------------------------------- Scroll zoom */

export interface ScrollZoomProps {
  /** The picture, video or component that starts full-bleed and settles into a framed card. */
  children: ReactNode;
  /** Copy that rises in over the picture once it has settled: a title and an action. */
  caption?: ReactNode;
  /** The size it settles at, as a share of the box. Default 0.82. */
  to?: number;
  /** How long the zoom lasts, in screen heights of scrolling. Default 1. */
  length?: number;
  className?: string;
}

/**
 * A zoom-out hero: the picture fills the screen, then shrinks into a rounded card as you scroll,
 * held in place while it does. With less motion asked it is the settled card from the start.
 */
export function ScrollZoom({ children, caption, to = 0.82, length = 1, className }: ScrollZoomProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useScrollFrame(
    ref,
    (el, { rootTop, rootHeight }) => {
      const r = el.getBoundingClientRect();
      const run = r.height - rootHeight;
      el.style.setProperty("--hd-root-h", `${rootHeight}px`);
      el.style.setProperty("--hd-p", clamp01(run > 0 ? (rootTop - r.top) / run : 0).toFixed(4));
    },
    !reduced,
  );
  return (
    <div
      ref={ref}
      className={cx("hd-zoom", reduced && "is-still", className)}
      style={{ "--hd-zoom-to": to, "--hd-zoom-len": length } as Vars}
    >
      <div className="hd-zoom-sticky">
        <div className="hd-zoom-media">{children}</div>
        {caption && <div className="hd-zoom-caption">{caption}</div>}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- Stacking cards */

export interface StackingCardsProps {
  /** One card per child: each pins below the last and the cards under it step back. */
  children: ReactNode;
  /** Names the list for screen readers: "How Waybill works". */
  label: string;
  /** Pixels from the top of the scrolling box where the first card pins. Default 24. */
  top?: number;
  /** Pixels between each pinned card's top edge, so the stack shows its edges. Default 16. */
  gap?: number;
  className?: string;
}

/**
 * Feature cards that pin as they reach the top and pile up, each covered card shrinking back a
 * little, so a list reads as a deck. A real list underneath; with less motion asked nothing shrinks.
 */
export function StackingCards({ children, label, top = 24, gap = 16, className }: StackingCardsProps) {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const items = Children.toArray(children);
  useScrollFrame(
    ref,
    (el) => {
      const cards = Array.from(el.children) as HTMLElement[];
      for (let i = 0; i < cards.length; i++) {
        const a = cards[i].getBoundingClientRect();
        const b = cards[i + 1]?.getBoundingClientRect();
        // How far the next card has slid over this one: 0 apart, 1 fully on top of it.
        const cover = b && a.height > 0 ? clamp01((a.bottom - b.top) / (a.height - gap)) : 0;
        cards[i].style.setProperty("--hd-cover", cover.toFixed(4));
      }
    },
    !reduced,
  );
  return (
    <ol ref={ref} aria-label={label} className={cx("hd-stacking", className)} style={{ "--hd-stack-top": `${top}px`, "--hd-stack-gap": `${gap}px` } as Vars}>
      {items.map((child, i) => (
        <li key={i} className="hd-stacking-card" style={{ "--hd-i": i, "--hd-depth": items.length - 1 - i } as Vars}>
          {child}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------ Shrink header */

export interface ShrinkHeaderProps {
  /** The big page title. It is an h1 unless `as` says otherwise. */
  title: ReactNode;
  as?: ElementType;
  /** A line under the title that folds away as the header shrinks. */
  description?: ReactNode;
  /** Buttons at the right; they stay, and stay the same size. */
  actions?: ReactNode;
  /** Something above the title, such as breadcrumbs; it scrolls away with the big header. */
  eyebrow?: ReactNode;
  /** Height of the header once shrunk, in px. Default 64. The title shrinks to fit it, to 55% at most. */
  compact?: number;
  className?: string;
}

/**
 * A header with a big title that shrinks into a slim bar as you scroll, pinned at the top, so long
 * pages keep a large title without giving up the space. Only transforms move; nothing reflows.
 */
export function ShrinkHeader({ title, as: Tag = "h1", description, actions, eyebrow, compact = 64, className }: ShrinkHeaderProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [stuck, setStuck] = useState(false);
  const stuckRef = useRef(false);
  useScrollFrame(ref, (el, { rootTop }) => {
    // Read everything first, then write, so the frame lays out once.
    const r = el.getBoundingClientRect();
    const titleEl = el.querySelector<HTMLElement>(".hd-shrink-title");
    const descEl = el.querySelector<HTMLElement>(".hd-shrink-desc");
    const titleH = titleEl?.offsetHeight ?? 0;
    const descH = descEl ? descEl.offsetHeight + parseFloat(getComputedStyle(descEl).marginTop || "0") : 0;
    const run = Math.max(0, r.height - compact);
    let p = run > 0 ? clamp01((r.height - (r.bottom - rootTop)) / run) : 0;
    // Less motion: no in-between frames, the header is either big or slim.
    if (reduced) p = p > 0.5 ? 1 : 0;
    // Shrunk, the title is centred in the slim bar, level with the actions (40px tall, centred too).
    const end = titleH > 0 ? Math.min(0.55, (compact - 24) / titleH) : 1;
    const scale = 1 - (1 - end) * p;
    const lift = 20 - (titleH * scale) / 2;
    el.style.setProperty("--hd-run", `${run}px`);
    el.style.setProperty("--hd-p", p.toFixed(4));
    el.style.setProperty("--hd-title-s", scale.toFixed(4));
    el.style.setProperty("--hd-title-y", `${(p * descH - p * lift).toFixed(2)}px`);
    const now = p >= 0.999;
    if (now !== stuckRef.current) {
      stuckRef.current = now;
      setStuck(now);
    }
  });
  return (
    <header ref={ref} className={cx("hd-shrink", className)} data-stuck={String(stuck)} style={{ "--hd-compact": `${compact}px` } as Vars}>
      <div className="hd-shrink-inner">
        <div className="hd-shrink-copy">
          {eyebrow && <div className="hd-shrink-eyebrow">{eyebrow}</div>}
          <Tag className="hd-shrink-title">{title}</Tag>
          {description && <p className="hd-shrink-desc">{description}</p>}
        </div>
        {actions && <div className="hd-shrink-actions">{actions}</div>}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------ Snap sections */

export interface SnapSectionsProps {
  /** One full-height panel per child, such as the steps of an onboarding story. */
  children: ReactNode;
  /** Names the region for screen readers: "Getting started". */
  label: string;
  /** Height of the box, any CSS length. Default "100svh"; give a smaller one inside a page. */
  height?: string;
  /** Dots at the side that show where you are and jump to a panel. Default true. */
  dots?: boolean;
  className?: string;
}

/**
 * Full-height panels that snap into place one at a time as you scroll, with dots that show where
 * you are. For onboarding or a story told in steps; Page Up and Down and the dots move between them.
 */
export function SnapSections({ children, label, height = "100svh", dots = true, className }: SnapSectionsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const panels = Array.from(root.querySelectorAll<HTMLElement>(":scope > .hd-snap-panel"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(panels.indexOf(e.target as HTMLElement));
      },
      { root, threshold: 0.6 },
    );
    panels.forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [items.length]);
  const go = (i: number) => {
    const panel = ref.current?.querySelectorAll<HTMLElement>(":scope > .hd-snap-panel")[i];
    if (!panel) return;
    panel.scrollIntoView?.({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    panel.focus({ preventScroll: true });
    setActive(i);
  };
  return (
    <div className={cx("hd-snap", className)} style={{ "--hd-snap-h": height } as Vars}>
      <div ref={ref} className="hd-snap-scroller" role="region" aria-label={label} tabIndex={0}>
        {items.map((child, i) => (
          <section key={i} className="hd-snap-panel" aria-label={`${i + 1} of ${items.length}`} tabIndex={-1} data-active={String(i === active)}>
            {child}
          </section>
        ))}
      </div>
      {dots && items.length > 1 && (
        <nav className="hd-snap-dots" aria-label={`${label}: sections`}>
          {items.map((_, i) => (
            <button key={i} type="button" className="hd-snap-dot" aria-label={`Go to ${i + 1} of ${items.length}`} aria-current={i === active ? "step" : undefined} onClick={() => go(i)} />
          ))}
        </nav>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- Mask reveal */

export interface MaskRevealProps extends HTMLAttributes<HTMLDivElement> {
  /** The side the picture is uncovered from. Default "bottom". */
  from?: "bottom" | "top" | "left" | "right" | "center";
  /** Milliseconds before it starts. */
  delay?: number;
  /** Play again each time it scrolls back in. Default false. */
  repeat?: boolean;
}

/**
 * A picture uncovered by a wipe the first time it scrolls into view, settling from a slight zoom as
 * it opens. For portfolio and product shots. With less motion asked it is simply there.
 */
export function MaskReveal({ from = "bottom", delay = 0, repeat = false, className, style, children, ...rest }: MaskRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const state = usePlayIn(ref, !repeat);
  return (
    <div
      ref={ref}
      className={cx("hd-mask", `hd-mask-${from}`, className)}
      data-fx={state}
      style={{ "--hd-delay": `${delay}ms`, ...style } as Vars}
      {...rest}
    >
      <div className="hd-mask-inner">{children}</div>
    </div>
  );
}
