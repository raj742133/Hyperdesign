import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { IconButton } from "./controls.js";
import { DotField, FlowLines, LightRays, MeshGradient } from "./shaders.js";
import { cx, prefersReducedMotion, useIsoLayoutEffect } from "./utils.js";

/*
 * Effects: the showy layer for landing pages and heroes. Every colour is a token role ("primary",
 * "chart-3", "accent"), every timing a motion token, and every effect has a calm version under
 * reduced motion. Nothing here loads a library: CSS does the moving, a canvas draws the particles.
 */

const role = (r: string) => `var(--color-${r})`;
type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ------------------------------------------------------------------ hooks */

/** True once the person has asked the system for less motion; follows the setting live. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

export interface InViewOptions {
  /** Stop watching after the first time it shows. Default true. */
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}

/** True while (or once) the element is on screen. Without IntersectionObserver it is always true. */
export function useInView(ref: RefObject<Element | null>, { once = true, rootMargin = "0px 0px -8% 0px", threshold = 0 }: InViewOptions = {}): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const node = ref.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (hit && once) {
          io.disconnect();
          setInView(true);
        } else if (!once) setInView(hit);
      },
      { rootMargin, threshold },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [ref, once, rootMargin, threshold]);
  return inView;
}

export type Play = "idle" | "armed" | "in";

/**
 * Play-in on first view. Starts "idle" (visible, so the server's HTML reads), arms before the first
 * paint on the client, and plays when the element scrolls in. Reduced motion, or no observer, stays idle.
 */
export function usePlayIn(ref: RefObject<Element | null>, once = true): Play {
  const [state, setState] = useState<Play>("idle");
  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    setState("armed");
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        cancelAnimationFrame(raf);
        if (hit) {
          // A frame later, so the armed state has been painted and the transition has a start.
          raf = requestAnimationFrame(() => setState("in"));
          if (once) io.disconnect();
        } else if (!once) setState("armed");
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(node);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [once]);
  return state;
}

/** Marks a looping effect paused while it is off screen or the tab is hidden, so it costs nothing there. */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    let visible = true;
    const set = () => node.setAttribute("data-offscreen", String(!visible || document.hidden));
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      set();
    });
    io.observe(node);
    document.addEventListener("visibilitychange", set);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", set);
    };
  }, [ref]);
}

interface Track {
  /** "parent": listen on the parent element (for backgrounds, which take no pointer events). */
  on?: "self" | "parent";
  /** Called each frame the pointer moves, with its place as 0 to 1 across and down. */
  move?: (el: HTMLElement, px: number, py: number, e: PointerEvent) => void;
  leave?: (el: HTMLElement) => void;
  enabled?: boolean;
}

/**
 * Follows a mouse or pen over an element: sets --hd-x and --hd-y (px) and data-hover on it, once per
 * frame. Touch is ignored, since there is no hover to follow.
 */
function usePointer(ref: RefObject<HTMLElement | null>, { on = "self", move, leave, enabled = true }: Track = {}) {
  const fns = useRef({ move, leave });
  fns.current = { move, leave };
  useEffect(() => {
    const el = ref.current;
    const host = on === "parent" ? el?.parentElement : el;
    if (!el || !host || !enabled) return;
    let raf = 0;
    let last: PointerEvent | null = null;
    const frame = () => {
      raf = 0;
      if (!last) return;
      const r = el.getBoundingClientRect();
      const x = last.clientX - r.left;
      const y = last.clientY - r.top;
      el.style.setProperty("--hd-x", `${x.toFixed(1)}px`);
      el.style.setProperty("--hd-y", `${y.toFixed(1)}px`);
      el.setAttribute("data-hover", "true");
      fns.current.move?.(el, r.width ? x / r.width : 0.5, r.height ? y / r.height : 0.5, last);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      last = e;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      last = null;
      cancelAnimationFrame(raf);
      raf = 0;
      el.setAttribute("data-hover", "false");
      fns.current.leave?.(el);
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, on, enabled]);
}

/* ------------------------------------------------------------------ Text */

export interface TextRevealProps {
  /** The text. It is read out whole; the moving pieces are hidden from screen readers. */
  text: string;
  /** The element to render: "h1", "h2", "p", "span". */
  as?: ElementType;
  /** Split into words, or into letters for a short headline. */
  by?: "word" | "char";
  /** rise: up from below; blur: up and out of focus; fade: opacity only. */
  variant?: "rise" | "blur" | "fade";
  /** Milliseconds between pieces. Defaults to 45 for words, 22 for letters. */
  stagger?: number;
  /** Milliseconds before the first piece. */
  delay?: number;
  /** Words in the text to paint with the gradient, such as "the day it comes in". */
  highlight?: string;
  /** Gradient roles for the highlight. */
  colors?: string[];
  /** Play again each time it scrolls back in. Default false. */
  repeat?: boolean;
  className?: string;
}

/** A headline that rises in piece by piece the first time it scrolls into view. */
export function TextReveal({ text, as: Tag = "p", by = "word", variant = "rise", stagger, delay = 0, highlight, colors, repeat = false, className }: TextRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const state = usePlayIn(ref, !repeat);
  const step = stagger ?? (by === "char" ? 22 : 45);
  const words = text.split(/\s+/).filter(Boolean);
  const hl = new Set<number>();
  if (highlight) {
    const h = highlight.split(/\s+/).filter(Boolean);
    for (let i = 0; i + h.length <= words.length; i++) {
      if (h.every((w, k) => words[i + k] === w)) h.forEach((_, k) => hl.add(i + k));
    }
  }
  let n = 0;
  const piece = (content: string, key: string, painted: boolean) => (
    <span key={key} className={cx("hd-fx-piece", painted && "hd-fx-gradient-text")} style={{ "--hd-i": Math.min(n++, 40), ...(painted ? gradientVars(colors) : {}) } as Vars}>
      {content}
    </span>
  );
  const pieces: ReactNode[] = [];
  words.forEach((w, i) => {
    if (i) pieces.push(" ");
    if (by === "word") pieces.push(piece(w, `w${i}`, hl.has(i)));
    else
      pieces.push(
        <span key={`w${i}`} className="hd-fx-word">
          {Array.from(w).map((ch, k) => piece(ch, `c${i}-${k}`, hl.has(i)))}
        </span>,
      );
  });
  return (
    <Tag
      ref={ref}
      className={cx("hd-fx-split", `hd-fx-${variant}`, className)}
      data-fx={state}
      style={{ "--hd-stagger": `${step}ms`, "--hd-delay": `${delay}ms` } as Vars}
    >
      <span className="hd-visually-hidden">{text}</span>
      <span aria-hidden="true">{pieces}</span>
    </Tag>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?";

export interface ScrambleTextProps {
  text: string;
  as?: ElementType;
  /** How long the letters take to settle, in ms. */
  duration?: number;
  /** The letters it cycles through before settling. */
  characters?: string;
  /** view: once, when it scrolls in; hover: each time the pointer comes over it; both. */
  trigger?: "view" | "hover" | "both";
  className?: string;
}

/** Letters cycle through random characters and settle left to right, like a departures board. */
export function ScrambleText({ text, as: Tag = "span", duration = 900, characters = GLYPHS, trigger = "view", className }: ScrambleTextProps) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(text);
  const raf = useRef(0);
  const inView = useInView(ref);

  const run = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (prefersReducedMotion() || typeof requestAnimationFrame === "undefined") return setShown(text);
    let start = -1;
    const len = Math.max(1, text.length);
    const tick = (now: number) => {
      if (start < 0) start = now; // the frame's own clock, so it never runs backwards
      const t = (now - start) / duration;
      const beat = Math.floor((now - start) / 45);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const settle = 0.2 + (0.8 * (i + 1)) / len;
        out += ch === " " || t >= settle ? ch : characters[(i * 7 + beat * 13 + i * beat) % characters.length];
      }
      setShown(out);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [text, duration, characters]);

  useEffect(() => {
    if (inView && trigger !== "hover") run();
  }, [inView, trigger, run]);
  useEffect(() => {
    setShown(text);
    return () => cancelAnimationFrame(raf.current);
  }, [text]);

  const hover = trigger !== "view" ? run : undefined;
  return (
    <Tag ref={ref} className={cx("hd-fx-scramble", className)} onPointerEnter={hover}>
      <span className="hd-visually-hidden">{text}</span>
      <span className="hd-fx-scramble-size" aria-hidden="true">{text}</span>
      <span className="hd-fx-scramble-live" aria-hidden="true">{shown}</span>
    </Tag>
  );
}

function gradientVars(colors: string[] = ["primary", "chart-4", "chart-2"]): Vars {
  const stops = [...colors, colors[0]].map(role).join(", ");
  return { "--hd-fx-grad": `linear-gradient(90deg, ${stops})` };
}

export interface GradientTextProps {
  children: ReactNode;
  /** Colour roles the gradient runs through, in order. Pick ones that pass 3:1 on the background. */
  colors?: string[];
  /** Let the colours drift slowly along the text. Stops under reduced motion and off screen. */
  animate?: boolean;
  /** Seconds for one sweep. */
  duration?: number;
  as?: ElementType;
  className?: string;
}

/** Text filled with a gradient of brand roles that drifts slowly. For a few words of a large headline. */
export function GradientText({ children, colors, animate = true, duration = 8, as: Tag = "span", className }: GradientTextProps) {
  const ref = useRef<HTMLElement>(null);
  usePauseOffscreen(ref);
  return (
    <Tag ref={ref} className={cx("hd-fx-gradient-text", animate && "is-moving", className)} style={{ ...gradientVars(colors), "--hd-fx-dur": `${duration}s` } as Vars}>
      {children}
    </Tag>
  );
}

export interface RollingNumberProps {
  value: number;
  /** How the number is written: "12,480", "$4.2k". Digits roll; every other character stays put. */
  format?: (n: number) => string;
  /** Roll up from zero the first time it scrolls into view. */
  playIn?: boolean;
  className?: string;
}

/** A number whose digits roll to the new value like an odometer, with the spring. */
export function RollingNumber({ value, format = (n) => Math.round(n).toLocaleString("en-US"), playIn = true, className }: RollingNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const target = format(value);
  const [zeroed, setZeroed] = useState(false);
  const inView = useInView(ref);
  useIsoLayoutEffect(() => {
    if (playIn && !prefersReducedMotion() && typeof IntersectionObserver !== "undefined") setZeroed(true);
  }, []);
  useEffect(() => {
    if (!inView || !zeroed) return;
    const raf = requestAnimationFrame(() => setZeroed(false));
    return () => cancelAnimationFrame(raf);
  }, [inView, zeroed]);
  const text = zeroed ? target.replace(/\d/g, "0") : target;
  const chars = Array.from(text);
  return (
    <span ref={ref} className={cx("hd-fx-roll", className)}>
      <span className="hd-visually-hidden">{target}</span>
      <span className="hd-fx-roll-digits" aria-hidden="true">
        {chars.map((ch, i) => {
          const fromRight = chars.length - i;
          if (!/\d/.test(ch))
            return (
              <span key={`s${fromRight}`} className="hd-fx-roll-sym">
                {ch}
              </span>
            );
          return (
            <span key={`d${fromRight}`} className="hd-fx-roll-digit">
              <span className="hd-fx-roll-col" style={{ "--hd-d": Number(ch), "--hd-i": i } as Vars}>
                {"0123456789".split("").map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

export interface WordCycleProps {
  /** The words to cycle through; the first one is where it rests. */
  words: string[];
  /** Milliseconds each word stays. */
  interval?: number;
  /** Rounds before it stops on the first word, so nothing moves forever. */
  loops?: number;
  /** What screen readers hear in place of the moving word. Defaults to the words joined with "or". */
  label?: string;
  className?: string;
}

/** One word in a headline that swaps for the next with the spring. Pauses on hover and off screen. */
export function WordCycle({ words, interval = 2400, loops = 3, label, className }: WordCycleProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState({ i: 0, prev: -1, steps: 0 });
  const [hover, setHover] = useState(false);
  const inView = useInView(ref, { once: false });
  const total = words.length * loops;
  useEffect(() => {
    if (hover || !inView || words.length < 2 || pos.steps >= total) return;
    const t = setTimeout(() => setPos((p) => ({ i: (p.i + 1) % words.length, prev: p.i, steps: p.steps + 1 })), interval);
    return () => clearTimeout(t);
  }, [hover, inView, pos, words.length, interval, total]);
  return (
    <span ref={ref} className={cx("hd-fx-cycle", className)} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <span className="hd-visually-hidden">{label ?? words.join(" or ")}</span>
      <span className="hd-fx-cycle-stage" aria-hidden="true">
        {words.map((w, k) => (
          <span key={w + k} className={cx("hd-fx-cycle-word", k === pos.i && "is-current", k === pos.prev && "is-leaving")}>
            {w}
          </span>
        ))}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------ Backgrounds */

export interface AuroraProps {
  /** Two to four colour roles for the light. */
  colors?: string[];
  /** soft for behind text, bold for an empty hero band. */
  intensity?: "soft" | "bold";
  /** Seconds for one slow drift. */
  duration?: number;
  className?: string;
}

/** Soft coloured light that drifts behind a section. Place it first inside a positioned parent. */
export function Aurora({ colors = ["primary", "chart-3", "accent"], intensity = "soft", duration = 22, className }: AuroraProps) {
  const ref = useRef<HTMLDivElement>(null);
  usePauseOffscreen(ref);
  return (
    <div ref={ref} aria-hidden="true" className={cx("hd-fx-bg", "hd-fx-aurora", intensity === "bold" && "is-bold", className)} style={{ "--hd-fx-dur": `${duration}s` } as Vars}>
      {colors.slice(0, 4).map((c, i) => (
        <span key={c + i} className="hd-fx-aurora-blob" style={{ "--hd-fx-c": role(c) } as Vars} />
      ))}
    </div>
  );
}

export interface GridPatternProps {
  variant?: "lines" | "dots";
  /** Cell size in px. */
  size?: number;
  /** Where the pattern fades out: from the middle outwards, towards the bottom, or not at all. */
  fade?: "radial" | "bottom" | "none";
  /** The pattern lights up in the brand colour around the pointer. */
  spotlight?: boolean;
  className?: string;
}

/** A quiet line grid or dot grid behind a section, fading out at the edges. */
export function GridPattern({ variant = "lines", size = 32, fade = "radial", spotlight = false, className }: GridPatternProps) {
  const ref = useRef<HTMLDivElement>(null);
  usePointer(ref, { on: "parent", enabled: spotlight });
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cx("hd-fx-bg", "hd-fx-grid", `hd-fx-grid-${variant}`, fade !== "none" && `hd-fx-fade-${fade}`, className)}
      style={{ "--hd-fx-size": `${size}px` } as Vars}
    >
      {spotlight && <span className={cx("hd-fx-grid-glow", `hd-fx-grid-${variant}`)} />}
    </div>
  );
}

export interface SpotlightProps {
  /** The colour role of the light. */
  color?: string;
  /** Diameter of the light in px. */
  size?: number;
  className?: string;
}

/** A soft light that follows the pointer across a section, and rests at the top centre. */
export function Spotlight({ color = "primary", size = 640, className }: SpotlightProps) {
  const ref = useRef<HTMLDivElement>(null);
  usePointer(ref, { on: "parent" });
  return <div ref={ref} aria-hidden="true" className={cx("hd-fx-bg", "hd-fx-spot", className)} style={{ "--hd-fx-c": role(color), "--hd-fx-size": `${size}px` } as Vars} />;
}

export interface GrainProps {
  /** 0 to 1. Keep it under 0.12 so text stays crisp. */
  opacity?: number;
  className?: string;
}

/** A still film grain over a gradient or an aurora, so large fills don't band. Never moves. */
export function Grain({ opacity = 0.07, className }: GrainProps) {
  return <div aria-hidden="true" className={cx("hd-fx-bg", "hd-fx-grain", className)} style={{ "--hd-fx-o": opacity } as Vars} />;
}

export interface ParticlesProps {
  /** The colour role the dots and links are drawn in. */
  color?: string;
  /** 1 is about one dot per 90×90px; capped at 140 dots. */
  density?: number;
  /** Join nearby dots with faint lines. */
  links?: boolean;
  /** 1 is a slow drift. */
  speed?: number;
  /** Dots move out of the pointer's way. */
  interactive?: boolean;
  className?: string;
}

interface Dot { x: number; y: number; vx: number; vy: number; r: number }

/**
 * Dots that drift and join with faint lines, drawn on a canvas. It draws only while on screen and the
 * tab is visible; under reduced motion it draws one still frame.
 */
export function Particles({ color = "primary", density = 1, links = true, speed = 1, interactive = true, className }: ParticlesProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof IntersectionObserver === "undefined") return;
    let ctx: CanvasRenderingContext2D | null = null;
    let dots: Dot[] = [];
    let w = 0, h = 0, raf = 0, frame = 0, ink = "", onScreen = false;
    const still = prefersReducedMotion();
    const mouse = { x: -1e4, y: -1e4 };
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    const readInk = () => {
      ink = getComputedStyle(canvas).getPropertyValue(`--color-${color}`).trim() || "gray";
    };
    const resize = () => {
      if (!ctx) return;
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(140, Math.round(((w * h) / 8100) * density));
      while (dots.length < n) dots.push({ x: rand() * w, y: rand() * h, vx: (rand() - 0.5) * 0.3, vy: (rand() - 0.5) * 0.3, r: 1 + rand() * 1.3 });
      dots.length = n;
    };
    const draw = () => {
      if (!ctx) return;
      if (frame++ % 60 === 0) readInk();
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.strokeStyle = ink;
      for (const d of dots) {
        if (!still) {
          if (interactive) {
            const dx = d.x - mouse.x, dy = d.y - mouse.y, dist = Math.hypot(dx, dy);
            if (dist < 110 && dist > 0.1) {
              d.x += (dx / dist) * (110 - dist) * 0.04;
              d.y += (dy / dist) * (110 - dist) * 0.04;
            }
          }
          d.x += d.vx * speed;
          d.y += d.vy * speed;
          if (d.x < -5) d.x = w + 5; else if (d.x > w + 5) d.x = -5;
          if (d.y < -5) d.y = h + 5; else if (d.y > h + 5) d.y = -5;
        }
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (links) {
        ctx.lineWidth = 1;
        for (let i = 0; i < dots.length; i++)
          for (let j = i + 1; j < dots.length; j++) {
            const a = dots[i], b = dots[j];
            const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
            if (d2 < 12100) {
              ctx.globalAlpha = (1 - Math.sqrt(d2) / 110) * 0.3;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
      }
      ctx.globalAlpha = 1;
    };
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!onScreen || document.hidden) return;
      if (!ctx) {
        ctx = canvas.getContext("2d");
        if (!ctx) return;
        readInk();
        resize();
      }
      if (still) draw();
      else loop();
    };
    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      sync();
    });
    io.observe(canvas);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { resize(); if (still) draw(); }) : null;
    ro?.observe(canvas);
    const host = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => { mouse.x = mouse.y = -1e4; };
    if (interactive && !still) {
      host?.addEventListener("pointermove", onMove);
      host?.addEventListener("pointerleave", onLeave);
    }
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro?.disconnect();
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [color, density, links, speed, interactive]);
  return <canvas ref={ref} aria-hidden="true" className={cx("hd-fx-bg", "hd-fx-particles", className)} />;
}

/* --------------------------------------------------------------- Surfaces */

export interface TiltCardProps extends HTMLAttributes<HTMLDivElement> {
  /** The most it leans, in degrees. */
  max?: number;
  /** A soft highlight that follows the pointer across the surface. */
  glare?: boolean;
  /** How much it grows while the pointer is over it. */
  scale?: number;
}

/** Leans towards the pointer in 3D and springs back flat when it leaves. Mouse and pen only. */
export function TiltCard({ max = 8, glare = true, scale = 1.02, className, children, style, ...rest }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  usePointer(ref, {
    move: (el, px, py) => {
      el.style.setProperty("--hd-rx", ((0.5 - py) * 2 * max).toFixed(2));
      el.style.setProperty("--hd-ry", ((px - 0.5) * 2 * max).toFixed(2));
      el.style.setProperty("--hd-s", String(scale));
    },
    leave: (el) => {
      el.style.setProperty("--hd-rx", "0");
      el.style.setProperty("--hd-ry", "0");
      el.style.setProperty("--hd-s", "1");
    },
  });
  return (
    <div ref={ref} className={cx("hd-fx-tilt", className)} style={style} {...rest}>
      {children}
      {glare && <span className="hd-fx-tilt-glare" aria-hidden="true" />}
    </div>
  );
}

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  /** The colour role of the glow and the lit border. */
  color?: string;
}

/** A card whose surface and border light up where the pointer is. */
export function SpotlightCard({ color = "primary", className, children, style, ...rest }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [inGroup, setInGroup] = useState(false);
  useIsoLayoutEffect(() => setInGroup(!!ref.current?.closest(".hd-fx-spotlight-group")), []);
  usePointer(ref, { enabled: !inGroup });
  return (
    <div ref={ref} className={cx("hd-fx-spotlight", className)} style={{ "--hd-fx-c": role(color), ...style } as Vars} {...rest}>
      <span className="hd-fx-spotlight-glow" aria-hidden="true" />
      {children}
    </div>
  );
}

/** Lays out spotlight cards so the light carries across them: cards near the pointer glow at their edge too. */
export function SpotlightGroup({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  usePointer(ref, {
    move: (el, _px, _py, e) => {
      el.querySelectorAll<HTMLElement>(".hd-fx-spotlight").forEach((card) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--hd-x", `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty("--hd-y", `${(e.clientY - r.top).toFixed(1)}px`);
        card.setAttribute("data-hover", "true");
      });
    },
    leave: (el) => el.querySelectorAll(".hd-fx-spotlight").forEach((card) => card.setAttribute("data-hover", "false")),
  });
  return (
    <div ref={ref} className={cx("hd-fx-spotlight-group", className)} {...rest}>
      {children}
    </div>
  );
}

export interface MagneticProps {
  /** One element, usually a button or link. */
  children: ReactNode;
  /** 0 to 1: how far it follows the pointer. */
  strength?: number;
  className?: string;
}

/** Pulls a button a little towards the pointer as it comes near, and springs it back when it leaves. */
export function Magnetic({ children, strength = 0.3, className }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null);
  usePointer(ref, {
    move: (el, px, py) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--hd-mx", ((px - 0.5) * r.width * strength).toFixed(1));
      el.style.setProperty("--hd-my", ((py - 0.5) * r.height * strength).toFixed(1));
    },
    leave: (el) => {
      el.style.setProperty("--hd-mx", "0");
      el.style.setProperty("--hd-my", "0");
    },
  });
  return (
    <span ref={ref} className={cx("hd-fx-magnetic", className)}>
      <span className="hd-fx-magnetic-inner">{children}</span>
    </span>
  );
}

export interface GlowBorderProps extends HTMLAttributes<HTMLDivElement> {
  /** Two colour roles for the light that travels round the edge. */
  colors?: [string, string];
  /** Seconds for one lap. */
  duration?: number;
  /** Border width in px. */
  width?: number;
}

/** A thin light that travels round the border. For the one thing on a page that should be looked at. */
export function GlowBorder({ colors = ["primary", "accent"], duration = 6, width = 1, className, children, style, ...rest }: GlowBorderProps) {
  const ref = useRef<HTMLDivElement>(null);
  usePauseOffscreen(ref);
  return (
    <div
      ref={ref}
      className={cx("hd-fx-glowborder", className)}
      style={{ "--hd-fx-c1": role(colors[0]), "--hd-fx-c2": role(colors[1]), "--hd-fx-dur": `${duration}s`, "--hd-fx-w": `${width}px`, ...style } as Vars}
      {...rest}
    >
      {children}
    </div>
  );
}

/* --------------------------------------------------------- Scroll, cursor */

export interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  /** tilt: leans up from 14 degrees back, like a card standing up; good for galleries. */
  variant?: "rise" | "fade" | "scale" | "blur" | "tilt";
  /** Milliseconds between children; leave out to move as one block. */
  stagger?: number;
  /** Milliseconds before it starts. */
  delay?: number;
  /** Play again each time it scrolls back in. Default false. */
  repeat?: boolean;
}

/** Content rises and fades in the first time it scrolls into view; with stagger, its children one by one. */
export function Reveal({ as: Tag = "div", variant = "rise", stagger, delay = 0, repeat = false, className, style, children, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const state = usePlayIn(ref, !repeat);
  return (
    <Tag
      ref={ref}
      className={cx("hd-fx-reveal", `hd-fx-${variant}`, stagger !== undefined && "is-stagger", className)}
      data-fx={state}
      style={{ "--hd-stagger": `${stagger ?? 0}ms`, "--hd-delay": `${delay}ms`, ...style } as Vars}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const PauseGlyph = () => (
  <svg className="hd-icon hd-icon-sm" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 5v14M15 5v14" />
  </svg>
);
const PlayGlyph = () => (
  <svg className="hd-icon hd-icon-sm" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l10-6.5z" />
  </svg>
);

export interface MarqueeProps {
  /** The row: logos, quotes or chips. It is shown twice to loop; the copy is hidden from screen readers. */
  children: ReactNode;
  /** Pixels per second. */
  speed?: number;
  direction?: "left" | "right";
  /** Stops while the pointer is over it or focus is inside. */
  pauseOnHover?: boolean;
  /** Fades the row out at both ends. */
  fade?: boolean;
  /** Shows a Pause button, so the motion can be stopped for good. */
  controls?: boolean;
  /** Names the region for screen readers: "Shops that use Waybill". */
  label: string;
  className?: string;
}

/** A row that scrolls sideways without end. Pauses on hover and off screen, and has a Pause button. */
export function Marquee({ children, speed = 40, direction = "left", pauseOnHover = true, fade = true, controls = true, label, className }: MarqueeProps) {
  const ref = useRef<HTMLElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(30);
  usePauseOffscreen(ref);
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    const measure = () => g.offsetWidth > 0 && setSeconds(Math.max(4, g.offsetWidth / Math.max(1, speed)));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(g);
    return () => ro.disconnect();
  }, [speed]);
  return (
    <section
      ref={ref}
      aria-label={label}
      className={cx("hd-fx-marquee", fade && "is-faded", pauseOnHover && "is-hover-pause", direction === "right" && "is-reverse", className)}
      data-paused={String(paused)}
    >
      <div className="hd-fx-marquee-viewport">
        <div className="hd-fx-marquee-track" style={{ "--hd-fx-dur": `${seconds.toFixed(1)}s` } as Vars}>
          <div ref={group} className="hd-fx-marquee-group">
            {children}
          </div>
          <div className="hd-fx-marquee-group" aria-hidden="true" inert>
            {children}
          </div>
        </div>
      </div>
      {controls && (
        <IconButton className="hd-fx-marquee-toggle" size="sm" variant="ghost" label={paused ? "Play" : "Pause"} aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          {paused ? <PlayGlyph /> : <PauseGlyph />}
        </IconButton>
      )}
    </section>
  );
}

export interface ScrollProgressProps {
  /** A scrolling element to follow. Leave out to follow the page, and the bar sits fixed at the top. */
  target?: RefObject<HTMLElement | null>;
  /** The colour role of the bar. */
  color?: string;
  className?: string;
}

/** A thin bar that fills as the page, or one scrolling panel, is read. */
export function ScrollProgress({ target, color = "primary", className }: ScrollProgressProps) {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = target?.current ?? null;
    const src: HTMLElement | Window = el ?? window;
    let raf = 0;
    const update = () => {
      raf = 0;
      const top = el ? el.scrollTop : window.scrollY;
      const max = el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
      bar.current?.style.setProperty("--hd-p", String(max > 0 ? Math.min(1, Math.max(0, top / max)) : 0));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    src.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      src.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [target]);
  return (
    <div aria-hidden="true" className={cx("hd-fx-progress", target && "is-local", className)} style={{ "--hd-fx-c": role(color) } as Vars}>
      <span ref={bar} className="hd-fx-progress-bar" />
    </div>
  );
}

/* ------------------------------------------------------------------- Hero */

export interface HeroProps {
  /** The headline, one sentence. It rises in word by word. */
  title: string;
  /** Words of the title painted with the gradient. */
  highlight?: string;
  /** A short line above the title, often a badge. */
  eyebrow?: ReactNode;
  description?: ReactNode;
  /** One primary action and at most one more. */
  actions?: ReactNode;
  /** A product picture or a working component, shown beside the copy (below it on phones). */
  visual?: ReactNode;
  /** aurora, grid, particles and spotlight are CSS or a small canvas; mesh, rays and flow draw on the GPU; dots ripple on click. */
  background?: "aurora" | "mesh" | "rays" | "flow" | "dots" | "grid" | "particles" | "spotlight" | "none";
  align?: "center" | "start";
  /** Film grain over the background. */
  grain?: boolean;
  className?: string;
}

/** A landing-page hero built from the effects: a background, a headline that rises in, and the actions. */
export function Hero({ title, highlight, eyebrow, description, actions, visual, background = "aurora", align = "center", grain = true, className }: HeroProps) {
  const bg =
    background === "aurora" ? <Aurora /> :
    background === "mesh" ? <MeshGradient softness={0.55} /> :
    background === "rays" ? <LightRays /> :
    background === "flow" ? <FlowLines /> :
    background === "dots" ? <DotField /> :
    background === "grid" ? <GridPattern spotlight /> :
    background === "particles" ? <Particles density={0.8} /> :
    background === "spotlight" ? <Spotlight /> : null;
  return (
    <section className={cx("hd-fx-hero", `is-${visual ? "start" : align}`, !!visual && "has-visual", className)}>
      {bg}
      {grain && background !== "none" && <Grain />}
      <div className="hd-fx-hero-inner">
        <div className="hd-fx-hero-copy">
          {eyebrow && <Reveal variant="fade" className="hd-fx-hero-eyebrow">{eyebrow}</Reveal>}
          <TextReveal as="h1" text={title} highlight={highlight} variant="blur" className="hd-fx-hero-title" />
          {description && <Reveal as="p" delay={240} className="hd-fx-hero-lead">{description}</Reveal>}
          {actions && <Reveal delay={360} className="hd-fx-hero-actions">{actions}</Reveal>}
        </div>
        {visual && <Reveal variant="scale" delay={300} className="hd-fx-hero-visual">{visual}</Reveal>}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- More text */

export interface ShinyTextProps {
  children: ReactNode;
  /** The colour role of the light that sweeps across; the text keeps its own colour underneath. */
  color?: string;
  /** Seconds for one sweep, including the rest between sweeps. */
  duration?: number;
  as?: ElementType;
  className?: string;
}

/**
 * A band of light that sweeps across a short line now and then, like a sheen on metal. The words keep
 * their colour, so they read the same with the sheen or without it. For a badge or an eyebrow.
 */
export function ShinyText({ children, color = "primary", duration = 3.2, as: Tag = "span", className }: ShinyTextProps) {
  const ref = useRef<HTMLElement>(null);
  usePauseOffscreen(ref);
  return (
    <Tag ref={ref} className={cx("hd-fx-shiny", className)} style={{ "--hd-fx-c": role(color), "--hd-fx-dur": `${duration}s` } as Vars}>
      {children}
    </Tag>
  );
}

export interface TypewriterProps {
  /** The phrases, typed one after another. */
  phrases: string[];
  /** Milliseconds per letter typed. */
  typeSpeed?: number;
  /** Milliseconds per letter deleted. */
  deleteSpeed?: number;
  /** Milliseconds a finished phrase stays before it is deleted. */
  hold?: number;
  /** Rounds through all the phrases before it stops on the last one. 0 types the first and stops. */
  loops?: number;
  /** What screen readers hear instead of the typing. Defaults to the phrases joined with "or". */
  label?: string;
  className?: string;
}

/**
 * Types a phrase letter by letter behind a blinking caret, deletes it and types the next. It stops after a
 * few rounds, pauses off screen, and under reduced motion shows the first phrase with no caret.
 */
export function Typewriter({ phrases, typeSpeed = 55, deleteSpeed = 28, hold = 1600, loops = 2, label, className }: TypewriterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const first = phrases[0] ?? "";
  const [text, setText] = useState(first);
  const [live, setLive] = useState(false);
  const inView = useInView(ref, { once: false });
  const reduced = useReducedMotion();
  const state = useRef({ phrase: 0, len: first.length, deleting: false, rounds: 0, done: false, started: false });
  useEffect(() => {
    if (reduced || !inView || document.hidden || state.current.done || phrases.length === 0) return;
    const st = state.current;
    if (!st.started) {
      st.started = true;
      st.len = 0;
      setText("");
    }
    setLive(true);
    let timer = 0;
    const tick = () => {
      const target = phrases[st.phrase] ?? "";
      let wait = typeSpeed;
      if (!st.deleting) {
        if (st.len < target.length) {
          st.len++;
          wait = typeSpeed * (0.7 + Math.random() * 0.6);
        } else {
          const last = st.phrase === phrases.length - 1;
          if (last) st.rounds++;
          if ((last && st.rounds >= Math.max(1, loops)) || (loops === 0 && st.phrase === 0) || phrases.length === 1) {
            st.done = true;
            setLive(false);
            return;
          }
          st.deleting = true;
          wait = hold;
        }
      } else if (st.len > 0) {
        st.len--;
        wait = deleteSpeed;
      } else {
        st.deleting = false;
        st.phrase = (st.phrase + 1) % phrases.length;
        wait = typeSpeed * 4;
      }
      setText((phrases[st.phrase] ?? "").slice(0, st.len));
      timer = window.setTimeout(tick, wait);
    };
    timer = window.setTimeout(tick, typeSpeed * 4);
    return () => window.clearTimeout(timer);
  }, [inView, reduced, phrases.join("\u0000"), typeSpeed, deleteSpeed, hold, loops]);
  return (
    <span ref={ref} className={cx("hd-fx-type", live && "is-live", className)}>
      <span className="hd-visually-hidden">{label ?? phrases.join(" or ")}</span>
      <span aria-hidden="true">
        {/* The longest phrase holds the width, so nothing after the caret jumps about. */}
        <span className="hd-fx-type-stage">
          <span className="hd-fx-type-size">{phrases.reduce((a, b) => (b.length > a.length ? b : a), "")}</span>
          <span className="hd-fx-type-live">
            {reduced ? first : text}
            {!reduced && <span className="hd-fx-type-caret" />}
          </span>
        </span>
      </span>
    </span>
  );
}

/* -------------------------------------------------------------- Click spark */

export interface ClickSparkProps {
  children: ReactNode;
  /** The colour role of the sparks. */
  color?: string;
  /** How many sparks fly out. */
  count?: number;
  /** How far they fly, in pixels. */
  size?: number;
  className?: string;
}

/**
 * Short sparks that burst from where a click lands inside it (from the middle of the focused control for
 * a key press). A small reward for a click that matters, such as a first label printed. Nothing under
 * reduced motion.
 */
export function ClickSpark({ children, color = "primary", count = 8, size = 18, className }: ClickSparkProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const onClick = useCallback(
    (e: ReactMouseEvent) => {
      const host = ref.current;
      if (!host || prefersReducedMotion()) return;
      const r = host.getBoundingClientRect();
      let x = e.clientX - r.left, y = e.clientY - r.top;
      if (e.detail === 0) {
        const t = (e.target as HTMLElement).getBoundingClientRect();
        x = t.left + t.width / 2 - r.left;
        y = t.top + t.height / 2 - r.top;
      }
      const burst = document.createElement("span");
      burst.className = "hd-fx-spark";
      burst.setAttribute("aria-hidden", "true");
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      for (let i = 0; i < count; i++) {
        const s = document.createElement("i");
        s.style.setProperty("--hd-a", `${(360 / count) * i}deg`);
        s.style.setProperty("--hd-d", `${size}px`);
        burst.appendChild(s);
      }
      host.appendChild(burst);
      window.setTimeout(() => burst.remove(), 600);
    },
    [count, size],
  );
  return (
    <span ref={ref} className={cx("hd-fx-sparkhost", className)} style={{ "--hd-fx-c": role(color) } as Vars} onClick={onClick}>
      {children}
    </span>
  );
}
