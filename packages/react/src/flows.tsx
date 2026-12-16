import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "./controls.js";
import { Steps } from "./steps.js";
import { cx, prefersReducedMotion, useIsoLayoutEffect } from "./utils.js";

const Check = ({ className }: { className?: string }) => (
  <svg className={cx("hd-icon hd-flow-check", className)} viewBox="0 0 24 24" aria-hidden="true">
    <path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

function plain(node: ReactNode): string {
  return typeof node === "string" || typeof node === "number" ? String(node) : "";
}

/* ------------------------------------------------------------------ Progress ring */

export interface ProgressRingProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  tone?: "primary" | "danger";
  /** Read out by screen readers, in words: "2 of 5 tasks done". Defaults to the percentage. */
  valueText?: string;
  /** Shown in the middle. Defaults to the percentage. */
  children?: ReactNode;
  className?: string;
}

/** Determinate progress in a small space. The arc moves to a new value with the spring. Never spins. */
export function ProgressRing({ value, max = 100, size = "md", tone = "primary", valueText, children, className }: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(max, value));
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;
  return (
    <span
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={valueText ?? `${pct}%`}
      className={cx("hd-ring", `hd-ring-${size}`, tone === "danger" && "hd-ring-danger", className)}
      style={{ "--hd-value": pct } as CSSProperties}
    >
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle className="hd-ring-track" cx="18" cy="18" r="16" pathLength={100} />
        <circle className="hd-ring-arc" cx="18" cy="18" r="16" pathLength={100} />
      </svg>
      <span className="hd-ring-label" aria-hidden="true">
        {children ?? `${pct}%`}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ Timeline */

export interface TimelineEvent {
  /** Stable id, so an event that arrives later can be told apart and animated in. */
  id: string;
  title: ReactNode;
  /** ISO date or date-time, for the time element. */
  time: string;
  /** How the time reads: "Today, 14:32", "16 Dec". */
  timeLabel: ReactNode;
  detail?: ReactNode;
  /** An event that hasn't happened yet: drawn hollow, with its expected time. */
  expected?: boolean;
}

export interface TimelineProps {
  /** In the order they should show: newest first or oldest first, never mixed. */
  events: TimelineEvent[];
  order?: "newest-first" | "oldest-first";
  /** How many show before "Show N earlier events". */
  limit?: number;
  label?: string;
  /** Events rise in one after another the first time the list is seen. */
  playIn?: boolean;
  className?: string;
}

/** An order's or a record's history. New events slide in and their dot pulses once. */
export function Timeline({ events, order = "newest-first", limit = 5, label = "History", playIn = true, className }: TimelineProps) {
  const [all, setAll] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [said, setSaid] = useState("");
  const seen = useRef<Set<string> | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  if (seen.current === null) seen.current = new Set(events.map((e) => e.id));
  const fresh = events.filter((e) => !seen.current!.has(e.id)).map((e) => e.id);

  useEffect(() => {
    if (!playIn || prefersReducedMotion() || typeof IntersectionObserver === "undefined" || !listRef.current) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        setPlaying(true);
      }
    });
    io.observe(listRef.current);
    return () => io.disconnect();
  }, [playIn]);

  useEffect(() => {
    if (!fresh.length) return;
    const titles = events.filter((e) => fresh.includes(e.id)).map((e) => plain(e.title)).filter(Boolean);
    if (titles.length) setSaid(titles.join(". "));
    // Remember them after this paint, so the arrival animation runs once.
    const t = setTimeout(() => fresh.forEach((id) => seen.current!.add(id)), 1000);
    return () => clearTimeout(t);
  }, [fresh.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const happened = events.filter((e) => !e.expected);
  const latest = order === "newest-first" ? happened[0] : happened[happened.length - 1];
  let visible = events;
  let hidden = 0;
  if (!all && events.length > limit) {
    hidden = events.length - limit;
    visible = order === "newest-first" ? events.slice(0, limit) : events.slice(events.length - limit);
  }
  const more = hidden > 0 && (
    <li className="hd-timeline-more">
      <button type="button" className="hd-link-button" onClick={() => setAll(true)}>
        Show {hidden} earlier {hidden === 1 ? "event" : "events"}
      </button>
    </li>
  );

  return (
    <>
      <ol ref={listRef} aria-label={label} className={cx("hd-timeline", playing && "is-playing", className)}>
        {order === "oldest-first" && more}
        {visible.map((e, i) => (
          <li
            key={e.id}
            className={cx(e.expected && "is-expected", e === latest && "is-latest", fresh.includes(e.id) && "is-new")}
            style={{ "--hd-i": Math.min(i, 7) } as CSSProperties}
          >
            <span className="hd-timeline-dot" aria-hidden="true" />
            <span className="hd-timeline-body">
              <span className="hd-timeline-title">
                {e.title}
                {e.expected && <span className="hd-visually-hidden"> (expected)</span>}
              </span>
              <time dateTime={e.time} className="hd-timeline-time">
                {e.timeLabel}
              </time>
              {e.detail && <span className="hd-timeline-detail">{e.detail}</span>}
            </span>
          </li>
        ))}
        {order === "newest-first" && more}
      </ol>
      <span className="hd-visually-hidden" aria-live="polite">
        {said}
      </span>
    </>
  );
}

/* ------------------------------------------------------------------ Step flow */

export interface FlowStep {
  /** Short name in the steps on top and on the Next button: "Payment". */
  label: string;
  /** The panel's heading: "How do you want to pay?". */
  title: ReactNode;
  content: ReactNode;
  /** Runs on Next. Return false to stay; the panel's invalid fields should already show their errors. */
  validate?: () => boolean;
}

export interface StepFlowProps {
  steps: FlowStep[];
  /** What the last button does: "Place order". */
  finishLabel: string;
  onFinish: () => void;
  defaultStep?: number;
  onStepChange?: (index: number) => void;
  label?: string;
  className?: string;
}

/** A task split into 3 to 5 screens: steps on top, panels that slide the way you're going, Back and Next. */
export function StepFlow({ steps, finishLabel, onFinish, defaultStep = 0, onStepChange, label = "Steps", className }: StepFlowProps) {
  const [at, setAt] = useState(defaultStep);
  const [dir, setDir] = useState<"next" | "back" | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const lastHeight = useRef<number | null>(null);

  // The panel shows its errors on the next render, so look for the first wrong field after it.
  const focusInvalid = () => setTimeout(() => panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);

  const go = (to: number) => {
    if (to < 0 || to >= steps.length || to === at) return;
    if (to > at) {
      const ok = steps[at].validate?.() ?? true;
      if (!ok) {
        focusInvalid();
        return;
      }
    }
    setDir(to > at ? "next" : "back");
    setAt(to);
    onStepChange?.(to);
  };

  // The frame's height follows the panel with the spring; focus goes to the new heading.
  useIsoLayoutEffect(() => {
    const frame = frameRef.current;
    const panel = panelRef.current;
    if (!frame || !panel) return;
    const h = panel.offsetHeight;
    if (dir && lastHeight.current !== null && lastHeight.current !== h && !prefersReducedMotion()) {
      frame.style.height = `${lastHeight.current}px`;
      void frame.offsetHeight;
      frame.style.height = `${h}px`;
      const clear = () => {
        frame.style.height = "";
        frame.removeEventListener("transitionend", clear);
      };
      frame.addEventListener("transitionend", clear);
    }
    lastHeight.current = h;
    if (dir) panel.querySelector<HTMLElement>(".hd-flow-title")?.focus();
  }, [at]);

  const last = at === steps.length - 1;
  const step = steps[at];
  return (
    <section aria-label={label} className={cx("hd-stepflow", className)}>
      <Steps steps={steps.map((s) => ({ label: s.label }))} current={at} label={label} onStepClick={(i) => go(i)} />
      <div className="hd-stepflow-frame" ref={frameRef}>
        <div key={at} ref={panelRef} className={cx("hd-stepflow-panel", dir === "next" && "hd-from-next", dir === "back" && "hd-from-back")}>
          <h2 className="hd-flow-title" tabIndex={-1}>
            {step.title}
          </h2>
          {step.content}
        </div>
      </div>
      <div className="hd-stepflow-actions">
        <Button variant="secondary" onClick={() => go(at - 1)} disabled={at === 0}>
          Back
        </Button>
        <Button
          onClick={() => {
            if (!last) return go(at + 1);
            if (step.validate?.() ?? true) onFinish();
            else focusInvalid();
          }}
        >
          {last ? finishLabel : `Next: ${steps[at + 1].label}`}
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Onboarding checklist */

export interface ChecklistTask {
  id: string;
  title: ReactNode;
  /** One line on why it matters. */
  why?: ReactNode;
  /** The button or link that does it; the check itself is never the action. */
  action?: ReactNode;
  done: boolean;
}

export interface OnboardingChecklistProps {
  /** What finishing gets them: "Get your first parcel out". */
  title: ReactNode;
  tasks: ChecklistTask[];
  /** Under the title while tasks remain: "About 5 minutes left". */
  summary?: ReactNode;
  doneTitle?: ReactNode;
  doneSummary?: ReactNode;
  onDismiss?: () => void;
  /** Milliseconds after the last task before the card folds to its header. */
  collapseAfter?: number;
  className?: string;
}

/** Getting set up, on the home screen. Each task's own action does it; the check draws and the ring advances. */
export function OnboardingChecklist({
  title,
  tasks,
  summary,
  doneTitle = "You're set up",
  doneSummary,
  onDismiss,
  collapseAfter = 4000,
  className,
}: OnboardingChecklistProps) {
  const done = tasks.filter((t) => t.done).length;
  const complete = tasks.length > 0 && done === tasks.length;
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    if (!complete) {
      setFolded(false);
      return;
    }
    const t = setTimeout(() => setFolded(true), collapseAfter);
    return () => clearTimeout(t);
  }, [complete, collapseAfter]);

  return (
    <section className={cx("hd-checklist", complete && "is-complete", folded && "is-folded", className)} aria-label={plain(title) || "Setup"}>
      <header className="hd-checklist-head">
        <ProgressRing value={done} max={tasks.length || 1} valueText={`${done} of ${tasks.length} tasks done`}>
          {done} of {tasks.length}
        </ProgressRing>
        <span className="hd-checklist-heading">
          <strong>{complete ? doneTitle : title}</strong>
          {(complete ? doneSummary : summary) && <span className="hd-checklist-summary">{complete ? doneSummary : summary}</span>}
        </span>
        {onDismiss && (
          <button type="button" className="hd-link-button" onClick={onDismiss}>
            {complete ? "Done" : "Hide"}
          </button>
        )}
      </header>
      <div className="hd-checklist-fold" hidden={folded}>
        <ul className="hd-checklist-list">
          {tasks.map((t) => (
            <li key={t.id} className={cx(t.done && "is-done")}>
              <span className="hd-checklist-tick" aria-hidden="true">
                <Check />
              </span>
              <span className="hd-checklist-text">
                <span className="hd-checklist-title">
                  {t.title}
                  <span className="hd-visually-hidden">{t.done ? " (done)" : " (to do)"}</span>
                </span>
                {t.why && <span className="hd-checklist-why">{t.why}</span>}
              </span>
              {t.done ? <span className="hd-checklist-state">Done</span> : t.action}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Task flow */

export type StageStatus = "waiting" | "running" | "done" | "failed";

export interface Stage {
  id: string;
  title: string;
  status: StageStatus;
  /** Live detail while running ("Checking 120 of 312 rows"), or how long it took once done ("Took 4 s"). */
  detail?: ReactNode;
  /** For a failed stage: what went wrong, in words. */
  error?: string;
}

export interface TaskFlowProps {
  stages: Stage[];
  onRetry?: (id: string) => void;
  /** Shown while a stage runs, when cancelling is safe. */
  onCancel?: () => void;
  label?: string;
  className?: string;
}

/** A process the product runs by itself, shown live. Each change is read out politely. */
export function TaskFlow({ stages, onRetry, onCancel, label = "Progress", className }: TaskFlowProps) {
  const [said, setSaid] = useState("");
  const prev = useRef(stages.map((s) => s.status).join());
  useEffect(() => {
    const key = stages.map((s) => s.status).join();
    if (key === prev.current) return;
    const before = prev.current.split(",");
    prev.current = key;
    const parts: string[] = [];
    stages.forEach((s, i) => {
      if (before[i] === s.status) return;
      if (s.status === "done") parts.push(`${s.title} finished.`);
      if (s.status === "running") parts.push(`${s.title}.`);
      if (s.status === "failed") parts.push(`${s.title} failed${s.error ? ": " + s.error : "."}`);
    });
    if (stages.length && stages.every((s) => s.status === "done")) parts.push("All done.");
    if (parts.length) setSaid(parts.join(" "));
  }, [stages]);

  const running = stages.some((s) => s.status === "running");
  return (
    <div className={cx("hd-taskflow", className)}>
      <ol aria-label={label} className="hd-taskflow-list">
        {stages.map((s) => (
          <li key={s.id} className={`is-${s.status}`} aria-current={s.status === "running" ? "step" : undefined}>
            <span className="hd-taskflow-dot" aria-hidden="true">
              <span className="hd-spinner" />
              <Check />
              <span className="hd-taskflow-bang">!</span>
            </span>
            <span className="hd-taskflow-text">
              <span className="hd-taskflow-title">
                {s.title}
                <span className="hd-visually-hidden">
                  {s.status === "waiting" ? " (waiting)" : s.status === "running" ? " (in progress)" : s.status === "done" ? " (done)" : " (failed)"}
                </span>
              </span>
              {s.status === "failed" && s.error ? (
                <span className="hd-taskflow-error">{s.error}</span>
              ) : (
                s.detail && <span className="hd-taskflow-detail">{s.detail}</span>
              )}
            </span>
            {s.status === "failed" && onRetry && (
              <Button variant="secondary" size="sm" onClick={() => onRetry(s.id)}>
                Retry
              </Button>
            )}
          </li>
        ))}
      </ol>
      {running && onCancel && (
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <span className="hd-visually-hidden" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
