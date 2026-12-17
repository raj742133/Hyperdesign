import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { IconButton } from "./controls.js";
import { useInView, useReducedMotion } from "./effects.js";
import { Icon } from "./icon.js";
import { cx, prefersReducedMotion, useIsoLayoutEffect } from "./utils.js";

/*
 * Showcase: the larger pieces a landing page is built from: a dock, a bento grid, a carousel, a stack of
 * cards, a list that fills itself in, a terminal that types, and frames for product pictures. Every one
 * works with a keyboard and a screen reader, takes its colours from the tokens, and has a still version
 * under reduced motion.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ------------------------------------------------------------------ Dock */

export interface DockItem {
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
  /** The page or app that's open; it gets a dot under it. */
  active?: boolean;
}

export interface DockProps {
  items: DockItem[];
  /** The dock's name for screen readers. */
  label?: string;
  /** How big the item under the pointer grows: 1.6 is 60% bigger. 1 turns it off. */
  magnify?: number;
  /** Item size at rest, in pixels. */
  size?: number;
  className?: string;
}

/**
 * A row of app icons that swell as the pointer passes over them, the nearest most, and push their
 * neighbours aside. Each shows its name above it on hover or focus. Mouse and pen only; touch, keyboard
 * and reduced motion get a plain row.
 */
export function Dock({ items, label = "Apps", magnify = 1.6, size = 48, className }: DockProps) {
  const list = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const raf = useRef(0);
  const reset = () => {
    cancelAnimationFrame(raf.current);
    list.current?.querySelectorAll<HTMLElement>(".hd-dock-item").forEach((li) => li.style.setProperty("--hd-dock-s", "1"));
    list.current?.removeAttribute("data-hover");
  };
  const onMove = (e: ReactPointerEvent) => {
    if (e.pointerType === "touch" || reduced || magnify <= 1) return;
    const x = e.clientX;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const ul = list.current;
      if (!ul) return;
      ul.setAttribute("data-hover", "true");
      ul.querySelectorAll<HTMLElement>(".hd-dock-item").forEach((li) => {
        const r = li.getBoundingClientRect();
        const d = Math.abs(x - (r.left + r.width / 2)) / (size * 2.6);
        const s = 1 + (magnify - 1) * Math.max(0, 1 - d * d);
        li.style.setProperty("--hd-dock-s", s.toFixed(3));
      });
    });
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return (
    <nav aria-label={label} className={cx("hd-dock", className)} style={{ "--hd-dock-size": `${size}px` } as Vars}>
      <ul ref={list} className="hd-dock-list" onPointerMove={onMove} onPointerLeave={reset}>
        {items.map((it) => {
          const inner = (
            <>
              <span className="hd-dock-icon" aria-hidden="true">{it.icon}</span>
              <span className="hd-dock-label" aria-hidden="true">{it.label}</span>
            </>
          );
          return (
            <li key={it.label} className={cx("hd-dock-item", it.active && "is-active")}>
              {it.href ? (
                <a className="hd-dock-target" href={it.href} aria-label={it.label} aria-current={it.active ? "page" : undefined}>{inner}</a>
              ) : (
                <button type="button" className="hd-dock-target" aria-label={it.label} aria-pressed={it.active || undefined} onClick={it.onClick}>{inner}</button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* -------------------------------------------------------------- Bento grid */

export interface BentoGridProps {
  children: ReactNode;
  /** Columns on wide screens; tablets get two and phones one. */
  columns?: 3 | 4;
  className?: string;
}

/** A grid of feature cards of mixed sizes, for the "what it does" section of a landing page. */
export function BentoGrid({ children, columns = 3, className }: BentoGridProps) {
  return <div className={cx("hd-bento", columns === 4 && "is-4", className)}>{children}</div>;
}

export interface BentoCardProps {
  title: string;
  description?: ReactNode;
  /** sm is one cell, wide two across, tall two down, lg two by two. */
  size?: "sm" | "wide" | "tall" | "lg";
  /** A picture, a chart or a live component that fills the top of the card. */
  visual?: ReactNode;
  icon?: ReactNode;
  /** Makes the whole card one link. */
  href?: string;
  /** The link's words, shown at the foot. */
  cta?: string;
  className?: string;
}

/**
 * One cell of a bento grid: a visual on top, then a title and a line. With a link the whole card is one
 * link; on hover it lifts, the visual leans in and the arrow moves on.
 */
export function BentoCard({ title, description, size = "sm", visual, icon, href, cta = "Learn more", className }: BentoCardProps) {
  const body = (
    <>
      {visual && <div className="hd-bento-visual" aria-hidden="true">{visual}</div>}
      <div className="hd-bento-copy">
        {icon && <span className="hd-bento-icon" aria-hidden="true">{icon}</span>}
        <h3 className="hd-bento-title">{title}</h3>
        {description && <p className="hd-bento-text">{description}</p>}
        {href && (
          <span className="hd-bento-cta" aria-hidden="true">
            {cta} <Icon name="arrow-right" size="sm" />
          </span>
        )}
      </div>
    </>
  );
  const cls = cx("hd-bento-card", `is-${size}`, !!visual && "has-visual", !!href && "is-link", className);
  return href ? (
    <a className={cls} href={href}>{body}</a>
  ) : (
    <article className={cls}>{body}</article>
  );
}

/* ---------------------------------------------------------------- Carousel */

export interface CarouselProps {
  /** One child per slide. */
  children: ReactNode;
  /** The carousel's name, such as "Customer stories". */
  label: string;
  /** Slides in view on wide screens; tablets show at most two and phones one. */
  perView?: number;
  /** Milliseconds between slides when it moves on by itself; it then has a Pause button. Off by default. */
  autoplay?: number;
  /** Show a dot for each slide. */
  dots?: boolean;
  className?: string;
}

/**
 * Slides that snap into place as you swipe or scroll, with Previous and Next buttons and a dot for each
 * slide. When it plays by itself it pauses on hover, on focus, off screen and for good with its Pause
 * button, and never under reduced motion.
 */
export function Carousel({ children, label, perView = 1, autoplay = 0, dots = true, className }: CarouselProps) {
  const slides = Children.toArray(children);
  const n = slides.length;
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const inView = useInView(root, { once: false, rootMargin: "0px" });
  const visible = useRef(1);

  const go = useCallback(
    (i: number) => {
      const t = track.current;
      if (!t) return;
      const max = Math.max(0, n - visible.current);
      const next = i > max ? 0 : i < 0 ? max : i;
      const slide = t.children[next] as HTMLElement | undefined;
      const left = slide ? slide.offsetLeft - t.offsetLeft : 0;
      if (typeof t.scrollTo === "function") t.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      else t.scrollLeft = left;
      setIndex(next);
    },
    [n],
  );

  // Follow the scroll position, so a swipe or a scroll moves the dots too.
  useEffect(() => {
    const t = track.current;
    if (!t) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const first = t.children[0] as HTMLElement | undefined;
      const w = first?.offsetWidth || t.clientWidth || 1;
      const gap = parseFloat(getComputedStyle(t).columnGap) || 0;
      visible.current = Math.max(1, Math.round((t.clientWidth + gap) / (w + gap)));
      setIndex(Math.max(0, Math.min(n - 1, Math.round(t.scrollLeft / (w + gap)))));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    t.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      t.removeEventListener("scroll", onScroll);
    };
  }, [n]);

  const playing = autoplay > 0 && !reduced && !paused && !held && inView;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => go(index + 1), autoplay);
    return () => window.clearInterval(id);
  }, [playing, autoplay, index, go]);

  const onKey = (e: ReactKeyboardEvent) => {
    if (e.target !== track.current) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
  };
  const pages = Math.max(1, n - visible.current + 1);

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      className={cx("hd-carousel", className)}
      style={{ "--hd-per-view": Math.max(1, perView) } as Vars}
      onPointerEnter={(e) => e.pointerType !== "touch" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHeld(false)}
    >
      <div ref={track} className="hd-carousel-track" tabIndex={0} aria-label={`${label}, slides`} onKeyDown={onKey} aria-live={playing ? "off" : "polite"}>
        {slides.map((s, i) => (
          <div key={i} className="hd-carousel-slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}>
            {s}
          </div>
        ))}
      </div>
      <div className="hd-carousel-controls">
        {autoplay > 0 && !reduced && (
          <IconButton size="sm" variant="secondary" label={paused ? "Play slides" : "Pause slides"} aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            <svg className="hd-icon hd-icon-sm" viewBox="0 0 24 24" aria-hidden="true">
              {paused ? <path d="M7 5v14l11-7z" fill="currentColor" stroke="none" /> : <path d="M8 5v14M16 5v14" strokeWidth="2.5" />}
            </svg>
          </IconButton>
        )}
        {dots && pages > 1 && (
          <div className="hd-carousel-dots">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                type="button"
                className="hd-carousel-dot"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === Math.min(index, pages - 1) ? "true" : undefined}
                onClick={() => go(i)}
              />
            ))}
          </div>
        )}
        <div className="hd-carousel-arrows">
          <IconButton size="sm" variant="secondary" label="Previous slide" onClick={() => go(index - 1)}>
            <Icon name="chevron-left" size="sm" />
          </IconButton>
          <IconButton size="sm" variant="secondary" label="Next slide" onClick={() => go(index + 1)}>
            <Icon name="chevron-right" size="sm" />
          </IconButton>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Card stack */

export interface CardStackProps {
  /** One child per card; the first is on top. */
  children: ReactNode;
  /** The stack's name, such as "What customers say". */
  label: string;
  /** Milliseconds between cards when it moves on by itself. Off by default. */
  autoplay?: number;
  className?: string;
}

/**
 * Cards stacked with the next two peeking out behind. Next sends the top card off to the side and round
 * to the back; it can also be flicked away with a mouse, pen or finger. Only the top card is read out.
 */
export function CardStack({ children, label, autoplay = 0, className }: CardStackProps) {
  const cards = Children.toArray(children);
  const n = cards.length;
  const root = useRef<HTMLElement>(null);
  const [top, setTop] = useState(0);
  const [leaving, setLeaving] = useState<null | 1 | -1>(null);
  const [drag, setDrag] = useState(0);
  const [held, setHeld] = useState(false);
  const start = useRef<number | null>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root, { once: false, rootMargin: "0px" });

  const next = useCallback(
    (dir: 1 | -1 = 1) => {
      if (n < 2 || leaving) return;
      if (prefersReducedMotion() || dir === -1) {
        setTop((t) => (t + dir + n) % n);
        return;
      }
      setLeaving(dir);
      window.setTimeout(() => {
        setTop((t) => (t + 1) % n);
        setLeaving(null);
        setDrag(0);
      }, 280);
    },
    [n, leaving],
  );

  useEffect(() => {
    if (!autoplay || reduced || held || !inView || n < 2) return;
    const id = window.setInterval(() => next(1), autoplay);
    return () => window.clearInterval(id);
  }, [autoplay, reduced, held, inView, next, n]);

  const onDown = (e: ReactPointerEvent) => {
    if (reduced || (e.target as HTMLElement).closest("a, button, input, select, textarea")) return;
    start.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    if (start.current !== null) setDrag(e.clientX - start.current);
  };
  const onUp = () => {
    if (start.current === null) return;
    start.current = null;
    if (Math.abs(drag) > 80) next(1);
    else setDrag(0);
  };

  return (
    <section
      ref={root}
      aria-roledescription="card stack"
      aria-label={label}
      className={cx("hd-stack", className)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <div className="hd-stack-deck">
        {cards.map((c, i) => {
          const pos = (i - top + n) % n;
          const front = pos === 0;
          const style: Vars = { "--hd-pos": pos, zIndex: n - pos };
          if (front && drag) style["--hd-drag"] = `${drag}px`;
          return (
            <div
              key={i}
              className={cx("hd-stack-card", front && "is-front", front && leaving && "is-leaving", front && !!drag && "is-dragging", pos > 2 && "is-hidden")}
              style={style}
              aria-hidden={!front || undefined}
              inert={!front || undefined}
              onPointerDown={front ? onDown : undefined}
              onPointerMove={front ? onMove : undefined}
              onPointerUp={front ? onUp : undefined}
              onPointerCancel={front ? onUp : undefined}
            >
              {c}
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <div className="hd-stack-controls">
          <IconButton size="sm" variant="secondary" label="Previous card" onClick={() => next(-1)}>
            <Icon name="chevron-left" size="sm" />
          </IconButton>
          <span className="hd-stack-count" aria-live="polite">{top + 1} of {n}</span>
          <IconButton size="sm" variant="secondary" label="Next card" onClick={() => next(1)}>
            <Icon name="chevron-right" size="sm" />
          </IconButton>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ Animated list */

export interface AnimatedListProps {
  /** The rows. New ones added to the end slide in at the top (or the bottom with newestFirst false). */
  items: ReactNode[];
  /** Milliseconds between rows as the list first fills in. */
  interval?: number;
  /** Show the latest row at the top, like a feed of notifications. */
  newestFirst?: boolean;
  /** The list's name for screen readers. */
  label?: string;
  className?: string;
}

/**
 * A list that fills itself in one row at a time when it first scrolls into view, and slides each new row
 * in after that, pushing the others along. For a feed of events beside a hero. Under reduced motion,
 * and before the script runs, every row is there at once.
 */
export function AnimatedList({ items, interval = 900, newestFirst = true, label, className }: AnimatedListProps) {
  const ref = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState(items.length);
  const [armed, setArmed] = useState(false);
  const inView = useInView(ref);
  useIsoLayoutEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    setArmed(true);
    setShown(0);
  }, []);
  useEffect(() => {
    if (!armed || !inView || shown >= items.length) return;
    const id = window.setTimeout(() => setShown((s) => s + 1), shown === 0 ? 120 : interval);
    return () => window.clearTimeout(id);
  }, [armed, inView, shown, items.length, interval]);
  const rows = items.slice(0, armed ? shown : items.length).map((node, i) => ({ node, i }));
  if (newestFirst) rows.reverse();
  return (
    <ul ref={ref} aria-label={label} className={cx("hd-alist", armed && "is-armed", className)}>
      {rows.map(({ node, i }) => (
        <li key={i} className="hd-alist-row">
          <div className="hd-alist-inner">{node}</div>
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------- Terminal */

export type TerminalLine = string | { text: string; kind?: "command" | "output" | "success" | "muted" };

export interface TerminalProps {
  /** The lines. A string that starts with "$ " is a command, typed; the rest are output, printed. */
  lines: TerminalLine[];
  /** The window's title, such as "zsh" or "~/waybill". */
  title?: string;
  /** Milliseconds per letter typed. */
  typeSpeed?: number;
  /** Milliseconds between lines. */
  lineDelay?: number;
  className?: string;
}

interface Line { text: string; kind: "command" | "output" | "success" | "muted" }

const toLine = (l: TerminalLine): Line =>
  typeof l === "string" ? (l.startsWith("$ ") ? { text: l.slice(2), kind: "command" } : { text: l, kind: "output" }) : { text: l.text, kind: l.kind ?? "output" };

/**
 * A terminal window that types its commands and prints their output, once, when it scrolls into view;
 * Replay runs it again. Screen readers get the whole session as text. Under reduced motion it is all
 * there at once.
 */
export function Terminal({ lines, title = "Terminal", typeSpeed = 34, lineDelay = 420, className }: TerminalProps) {
  const all = lines.map(toLine);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [run, setRun] = useState(0);
  const [pos, setPos] = useState({ line: all.length, chars: 0 });
  const [armed, setArmed] = useState(false);
  useIsoLayoutEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    setArmed(true);
    setPos({ line: 0, chars: 0 });
  }, []);
  useEffect(() => {
    if (!armed || !inView) return;
    if (pos.line >= all.length) return;
    const cur = all[pos.line];
    let id = 0;
    if (cur.kind === "command" && pos.chars < cur.text.length) {
      id = window.setTimeout(() => setPos((p) => ({ ...p, chars: p.chars + 1 })), typeSpeed * (0.6 + Math.random() * 0.8));
    } else {
      id = window.setTimeout(() => setPos((p) => ({ line: p.line + 1, chars: 0 })), cur.kind === "command" ? lineDelay * 1.4 : lineDelay);
    }
    return () => window.clearTimeout(id);
  }, [armed, inView, pos, run, all.length, typeSpeed, lineDelay]);
  const done = pos.line >= all.length;
  const transcript = all.map((l) => (l.kind === "command" ? `$ ${l.text}` : l.text)).join("\n");
  return (
    <div ref={ref} className={cx("hd-term", className)} data-theme="dark">
      <div className="hd-term-bar">
        <span className="hd-term-lights" aria-hidden="true"><i /><i /><i /></span>
        <span className="hd-term-title">{title}</span>
        {armed && (
          <button type="button" className="hd-term-replay" disabled={!done} onClick={() => { setPos({ line: 0, chars: 0 }); setRun((r) => r + 1); }}>
            <Icon name="rotate-ccw" size="sm" /> Replay
          </button>
        )}
      </div>
      <pre className="hd-visually-hidden">{transcript}</pre>
      <div className="hd-term-body" aria-hidden="true">
        {all.map((l, i) => {
          if (i > pos.line || (i === pos.line && l.kind !== "command")) return null;
          const typing = i === pos.line;
          return (
            <div key={i} className={cx("hd-term-line", `is-${l.kind}`)}>
              {l.kind === "command" && <span className="hd-term-prompt">$</span>}
              <span>{typing ? l.text.slice(0, pos.chars) : l.text}</span>
              {typing && <span className="hd-term-caret" />}
            </div>
          );
        })}
        {done && armed && (
          <div className="hd-term-line is-command">
            <span className="hd-term-prompt">$</span>
            <span className="hd-term-caret" />
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Device frame */

export interface DeviceFrameProps {
  children: ReactNode;
  /** browser: a window with an address bar. phone: a rounded handset. */
  variant?: "browser" | "phone";
  /** The address shown in the browser's bar. */
  url?: string;
  className?: string;
}

/** A frame for a product picture or a live component: a browser window or a phone. It is decoration around what's inside. */
export function DeviceFrame({ children, variant = "browser", url = "waybill.app", className }: DeviceFrameProps) {
  if (variant === "phone")
    return (
      <div className={cx("hd-device", "is-phone", className)}>
        <span className="hd-device-island" aria-hidden="true" />
        <div className="hd-device-screen">{children}</div>
      </div>
    );
  return (
    <div className={cx("hd-device", "is-browser", className)}>
      <div className="hd-device-bar" aria-hidden="true">
        <span className="hd-term-lights"><i /><i /><i /></span>
        <span className="hd-device-url">
          <Icon name="lock" size="sm" />
          {url}
        </span>
      </div>
      <div className="hd-device-screen">{children}</div>
    </div>
  );
}

