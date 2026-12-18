import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./controls.js";
import { useInView, usePauseOffscreen, usePlayIn, useReducedMotion } from "./effects.js";
import { Icon } from "./icon.js";
import { cx, prefersReducedMotion, rovingIndex, useControllable, useIsoLayoutEffect, useOverlay, useScrollLock } from "./utils.js";

/*
 * Interactions: pieces that explain something by how they move. Beams show what connects to what,
 * a compare slider shows before and after, an expandable card grows into its own page, a wallet
 * stack lets you pull one card out, and a receipt prints out of a slot when a payment is done.
 * Each is usable from the keyboard and holds still with less motion asked.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/* ------------------------------------------------------------ Beam diagram */

export interface Beam {
  /** The `id` of the BeamNode it starts from. */
  from: string;
  /** The `id` of the BeamNode it goes to. */
  to: string;
  /** Run the light from `to` back to `from`, for a reply. */
  reverse?: boolean;
}

export interface BeamDiagramProps {
  /** What the picture shows, in one sentence, for screen readers: "Orders from Shopify and Etsy reach Waybill, which books UPS." */
  summary: string;
  beams: Beam[];
  /** How much each line bows, from 0 (straight) to 1. Default 0.25. */
  curvature?: number;
  /** Seconds for the light to travel one line. Default 3. */
  duration?: number;
  /** Lay out BeamNodes (and any rows or columns of them) inside. */
  children: ReactNode;
  className?: string;
}

interface Path {
  key: string;
  d: string;
  reverse: boolean;
}

/**
 * Lines between BeamNodes with a light that travels along each, for "how it works" pictures: apps
 * feeding a hub, an agent calling its tools. You lay the nodes out with any CSS; the lines follow
 * them when the box resizes. The light pauses off screen; with less motion asked only the lines show.
 */
export function BeamDiagram({ summary, beams, curvature = 0.25, duration = 3, children, className }: BeamDiagramProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<Path[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  usePauseOffscreen(ref);
  const key = JSON.stringify(beams) + curvature;

  const measure = useCallback(() => {
    const root = ref.current;
    if (!root) return;
    const r = root.getBoundingClientRect();
    const centre = (id: string) => {
      const el = root.querySelector<HTMLElement>(`[data-beam="${CSS.escape(id)}"]`);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
    };
    const out: Path[] = [];
    beams.forEach((bm, i) => {
      const a = centre(bm.from);
      const b = centre(bm.to);
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      // Bow sideways from the straight line, by a share of its length.
      const cx_ = mx - dy * curvature * 0.5;
      const cy_ = my + dx * curvature * 0.5;
      out.push({ key: `${bm.from}-${bm.to}-${i}`, d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx_.toFixed(1)} ${cy_.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, reverse: !!bm.reverse });
    });
    setBox({ w: r.width, h: r.height });
    setPaths(out);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useIsoLayoutEffect(() => {
    measure();
    const root = ref.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(root);
    root.querySelectorAll("[data-beam]").forEach((n) => ro.observe(n));
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div ref={ref} className={cx("hd-beams", className)} style={{ "--hd-beam-dur": `${duration}s` } as Vars}>
      <svg className="hd-beams-svg" width={box.w} height={box.h} viewBox={`0 0 ${box.w || 1} ${box.h || 1}`} aria-hidden="true">
        {paths.map((p, i) => (
          <g key={p.key} className={cx("hd-beam", p.reverse && "is-reverse")} style={{ "--hd-i": i } as Vars}>
            <path d={p.d} className="hd-beam-line" />
            <path d={p.d} pathLength={1} className="hd-beam-glow" />
            <path d={p.d} pathLength={1} className="hd-beam-light" />
          </g>
        ))}
      </svg>
      <p className="hd-visually-hidden">{summary}</p>
      <div className="hd-beams-nodes" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

export interface BeamNodeProps {
  /** The name beams use to find it. */
  id: string;
  /** Shown under the node: the app, tool or step it stands for. */
  label?: ReactNode;
  /** An icon or logo in the circle. */
  children?: ReactNode;
  /** The hub in the middle is "lg". Default "md". */
  size?: "md" | "lg";
  className?: string;
}

/** A round node for a BeamDiagram: an icon or logo with an optional caption. */
export function BeamNode({ id, label, children, size = "md", className }: BeamNodeProps) {
  return (
    <div className={cx("hd-beam-node", `hd-beam-node-${size}`, className)}>
      <span className="hd-beam-dot" data-beam={id}>
        {children}
      </span>
      {label && <span className="hd-beam-label">{label}</span>}
    </div>
  );
}

/* ---------------------------------------------------------- Compare slider */

export interface CompareSliderProps {
  /** Shown on the left of the handle. */
  before: ReactNode;
  /** Shown on the right of the handle. */
  after: ReactNode;
  /** Names the handle for screen readers: "Compare the old and new dashboard". */
  label: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** Where the handle sits, 0 to 100. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Width over height of the frame, as CSS aspect-ratio. Default "16 / 10". */
  aspect?: string;
  className?: string;
}

/**
 * Two pictures in one frame with a handle between them: drag anywhere, or focus the handle and use
 * the arrow keys. On first view the handle nudges once to show it moves (not with less motion asked).
 */
export function CompareSlider({ before, after, label, beforeLabel = "Before", afterLabel = "After", value, defaultValue = 50, onValueChange, aspect = "16 / 10", className }: CompareSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useControllable(value, defaultValue, onValueChange);
  const touched = useRef(false);
  const play = usePlayIn(ref);
  const posRef = useRef(pos);
  posRef.current = pos;

  useEffect(() => {
    if (play !== "in" || touched.current) return;
    const from = posRef.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      if (touched.current) return;
      const k = Math.min(1, (t - t0) / 1100);
      setPos(from + Math.sin(k * Math.PI) * 8);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    setPos(Math.round(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)) * 10) / 10);
  };

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const map: Record<string, number> = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageDown: -10, PageUp: 10 };
    let next: number | null = null;
    if (e.key in map) next = pos + map[e.key];
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    if (next === null) return;
    e.preventDefault();
    touched.current = true;
    setPos(Math.max(0, Math.min(100, Math.round(next))));
  }

  return (
    <div
      ref={ref}
      className={cx("hd-compare", className)}
      style={{ "--hd-pos": `${pos}%`, aspectRatio: aspect } as Vars}
      data-play={play}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        touched.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        fromPointer(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture?.(e.pointerId) && fromPointer(e)}
    >
      <div className="hd-compare-after">{after}</div>
      <div className="hd-compare-before">{before}</div>
      <span className="hd-compare-tag is-before" aria-hidden="true">
        {beforeLabel}
      </span>
      <span className="hd-compare-tag is-after" aria-hidden="true">
        {afterLabel}
      </span>
      <div className="hd-compare-rule" aria-hidden="true" />
      <div
        className="hd-compare-knob"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        aria-valuetext={`${Math.round(pos)}% ${beforeLabel.toLowerCase()}, ${100 - Math.round(pos)}% ${afterLabel.toLowerCase()}`}
        onKeyDown={onKey}
      >
        <Icon name="chevrons-up-down" size="sm" />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- Expandable card */

export interface ExpandableCardProps {
  title: string;
  /** One line under the title on the closed card. */
  summary?: ReactNode;
  /** A picture on top of the card; it grows with it. */
  media?: ReactNode;
  /** What the open card holds beyond the title and picture. */
  children: ReactNode;
  /** Actions at the foot of the open card. */
  footer?: ReactNode;
  className?: string;
}

/**
 * A card that grows from where it sits into a dialog with the full story, and shrinks back into
 * its place on close (Esc, the close button or a click outside). Focus moves in and comes back to
 * the card. With less motion asked the dialog simply fades.
 */
export function ExpandableCard({ title, summary, media, children, footer, className }: ExpandableCardProps) {
  const titleId = useId();
  const cardRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"closed" | "opening" | "open" | "closing">("closed");
  const reduced = useReducedMotion();

  const fromCard = (panel: HTMLElement) => {
    const a = cardRef.current?.getBoundingClientRect();
    const b = panel.getBoundingClientRect();
    if (!a || !b.width || !b.height) return "none";
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  };

  const close = useCallback(() => {
    const panel = panelRef.current;
    if (!panel || reduced || prefersReducedMotion()) {
      setPhase("closed");
      setOpen(false);
      return;
    }
    setPhase("closing");
    panel.style.transform = fromCard(panel);
    const done = () => {
      setPhase("closed");
      setOpen(false);
    };
    const t = window.setTimeout(done, 520);
    panel.addEventListener(
      "transitionend",
      (e) => {
        if (e.propertyName !== "transform") return;
        window.clearTimeout(t);
        done();
      },
      { once: true },
    );
  }, [reduced]);

  const overlayRef = useOverlay(open, close, { trap: true });
  useScrollLock(open);
  const setPanel = (node: HTMLDivElement | null) => {
    panelRef.current = node;
    (overlayRef as { current: HTMLDivElement | null }).current = node;
  };

  useIsoLayoutEffect(() => {
    if (phase !== "opening") return;
    const panel = panelRef.current;
    if (!panel) return;
    if (reduced || prefersReducedMotion()) {
      setPhase("open");
      return;
    }
    panel.style.transition = "none";
    panel.style.transform = fromCard(panel);
    void panel.offsetWidth;
    panel.style.transition = "";
    panel.style.transform = "";
    const raf = requestAnimationFrame(() => setPhase("open"));
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const card = (
    <>
      {media && <div className="hd-xcard-media">{media}</div>}
      <div className="hd-xcard-text">
        <span className="hd-xcard-title">{title}</span>
        {summary && <span className="hd-xcard-summary">{summary}</span>}
      </div>
    </>
  );

  return (
    <>
      <button
        ref={cardRef}
        type="button"
        className={cx("hd-card", "hd-xcard", open && "is-hidden", className)}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
          setPhase("opening");
        }}
      >
        {card}
        <span className="hd-xcard-more" aria-hidden="true">
          <Icon name="plus" size="sm" />
        </span>
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div className={cx("hd-overlay", "hd-xcard-scrim", phase === "closing" && "is-closing")} onMouseDown={close} />
            <div
              ref={setPanel}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              className={cx("hd-xcard-panel", `is-${phase}`, reduced && "is-still")}
            >
              {media && <div className="hd-xcard-media">{media}</div>}
              <div className="hd-xcard-head">
                <h2 id={titleId} className="hd-overlay-title">
                  {title}
                </h2>
                <IconButton label="Close" size="sm" onClick={close}>
                  <Icon name="x" />
                </IconButton>
              </div>
              <div className="hd-xcard-body">
                {summary && <p className="hd-xcard-summary">{summary}</p>}
                {children}
              </div>
              {footer && <div className="hd-overlay-foot">{footer}</div>}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}

/* ------------------------------------------------------------ Wallet stack */

export interface WalletCard {
  id: string;
  /** The card's name: "Business Visa". */
  name: string;
  /** The last four digits, shown as •••• 4242. */
  last4?: string;
  /** A short line in the corner: the expiry, a balance, "Default". */
  detail?: ReactNode;
  /** Which chart colour paints it, 1 to 5. Defaults to its place in the list. */
  color?: 1 | 2 | 3 | 4 | 5;
}

export interface WalletStackProps {
  /** Names the group for screen readers: "Pay with". */
  label: string;
  cards: WalletCard[];
  /** The id of the card in front, the one chosen. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** How much of each card behind shows, in px. Default 44, enough for its name. */
  peek?: number;
  className?: string;
}

/**
 * Payment cards stacked like a wallet, each behind peeking out by its name. Pick one and it pulls
 * out and springs to the front while the rest close the gap. It is a radio group: arrow keys move
 * between cards and the one in front is the one chosen.
 */
export function WalletStack({ label, cards, value, defaultValue, onValueChange, peek = 44, className }: WalletStackProps) {
  const [front, setFront] = useControllable(value, defaultValue ?? cards[0]?.id ?? "", onValueChange);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const behind = cards.filter((c) => c.id !== front);
  const depthOf = (id: string) => (id === front ? 0 : behind.findIndex((c) => c.id === id) + 1);
  const n = cards.length;

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const next = rovingIndex(e.key, i, n);
    if (next === null) return;
    e.preventDefault();
    setFront(cards[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={label} className={cx("hd-wallet", className)} style={{ "--hd-peek": `${peek}px`, "--hd-n": n } as Vars}>
      {cards.map((c, i) => {
        const depth = depthOf(c.id);
        return (
          <button
            key={c.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={depth === 0}
            tabIndex={depth === 0 ? 0 : -1}
            data-theme="light"
            className={cx("hd-wallet-card", `hd-wallet-${c.color ?? (i % 5) + 1}`, depth === 0 && "is-front")}
            style={{ "--hd-depth": depth, zIndex: n - depth } as Vars}
            onClick={() => setFront(c.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="hd-wallet-top">
              <span className="hd-wallet-name">{c.name}</span>
              {c.detail && <span className="hd-wallet-detail">{c.detail}</span>}
            </span>
            <span className="hd-wallet-chip" aria-hidden="true" />
            {c.last4 && (
              <span className="hd-wallet-number">
                <span aria-hidden="true">•••• </span>
                <span className="hd-visually-hidden">ending in </span>
                {c.last4}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------- Success receipt */

export interface ReceiptLine {
  label: ReactNode;
  value: ReactNode;
}

export interface SuccessReceiptProps {
  /** What happened, in a few words: "Payment sent". */
  title: string;
  /** The amount, counted up as the receipt prints. */
  amount: number;
  /** How to show the amount. Default: two decimals in the person's format. */
  format?: (amount: number) => string;
  /** The facts on the slip: to, reference, date, method. */
  lines?: ReceiptLine[];
  /** The way out: Done, Download receipt. */
  actions?: ReactNode;
  className?: string;
}

/**
 * The moment after a payment or a finished job: a slip slides down out of a slot, the check draws
 * in and the amount counts up, then the actions. Screen readers hear the title and the amount once.
 * With less motion asked the slip is simply there with its final amount.
 */
export function SuccessReceipt({ title, amount, format = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), lines = [], actions, className }: SuccessReceiptProps) {
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "armed" | "in">("idle");
  const [shown, setShown] = useState(amount);
  const seen = useInView(ref);

  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    setState("armed");
    setShown(0);
  }, []);

  useEffect(() => {
    if (state !== "armed" || !seen) return;
    let raf = requestAnimationFrame(() => {
      setState("in");
      const t0 = performance.now() + 260;
      const tick = (t: number) => {
        const k = Math.max(0, Math.min(1, (t - t0) / 900));
        setShown(amount * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [state, seen, amount]);

  return (
    <section ref={ref} aria-labelledby={titleId} className={cx("hd-receipt", className)} data-play={state}>
      <div className="hd-receipt-slot" aria-hidden="true" />
      <div className="hd-receipt-clip">
        <div className="hd-receipt-paper">
          <svg className="hd-receipt-check" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx={24} cy={24} r={22} />
            <path d="M14 25 l7 7 l13 -15" pathLength={1} />
          </svg>
          <h2 id={titleId} className="hd-receipt-title">
            {title}
          </h2>
          <p className="hd-receipt-amount">
            <span aria-hidden="true">{format(state === "idle" ? amount : shown)}</span>
            <span className="hd-visually-hidden">{format(amount)}</span>
          </p>
          {lines.length > 0 && (
            <dl className="hd-receipt-lines">
              {lines.map((l, i) => (
                <div key={i}>
                  <dt>{l.label}</dt>
                  <dd>{l.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      {actions && <div className="hd-receipt-actions">{actions}</div>}
    </section>
  );
}
