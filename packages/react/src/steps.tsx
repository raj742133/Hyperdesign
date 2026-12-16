import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx, prefersReducedMotion } from "./utils.js";

export interface Step {
  label: ReactNode;
  description?: ReactNode;
}

export interface StepsProps {
  steps: Step[];
  /** Index of the step in progress; steps before it show a check. Use steps.length when all are done. */
  current: number;
  orientation?: "horizontal" | "vertical";
  label?: string;
  /** Fill the steps one after another the first time the list scrolls into view. */
  playIn?: boolean;
  /** Lets people go back to a finished step (used by StepFlow). */
  onStepClick?: (index: number) => void;
  className?: string;
}

const STAGGER = 120;
const PLAY_IN_MAX = 5;

function text(node: ReactNode): string {
  return typeof node === "string" || typeof node === "number" ? String(node) : "";
}

/**
 * Connected progress that moves: when a step finishes, the line to the next one fills with the spring,
 * the check draws in and the next step's ring grows. Nothing moves on first paint unless `playIn` is set.
 */
export function Steps({ steps, current, orientation = "horizontal", label = "Progress", playIn = false, onStepClick, className }: StepsProps) {
  const [shown, setShown] = useState(() => (playIn ? 0 : current));
  const [delays, setDelays] = useState<Record<number, number>>({});
  const [said, setSaid] = useState("");
  const prev = useRef(current);
  const played = useRef(!playIn);
  const listRef = useRef<HTMLOListElement>(null);

  // Play in once, as the list comes into view.
  useEffect(() => {
    if (played.current) return;
    const finish = () => {
      played.current = true;
      const d: Record<number, number> = {};
      for (let i = 0; i < Math.min(current, PLAY_IN_MAX); i++) d[i] = i * STAGGER;
      setDelays(d);
      setShown(current);
    };
    const node = listRef.current;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined" || !node) {
      finish();
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        requestAnimationFrame(finish);
      }
    });
    io.observe(node);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Later changes: stagger the steps finished together, and say where they are now.
  useEffect(() => {
    if (prev.current === current) return;
    const from = prev.current;
    prev.current = current;
    if (!played.current) return;
    const d: Record<number, number> = {};
    for (let i = from; i < current; i++) d[i] = (i - from) * STAGGER;
    setDelays(d);
    setShown(current);
    const name = text(steps[current]?.label);
    setSaid(current >= steps.length ? "All steps done" : `Step ${current + 1} of ${steps.length}${name ? ", " + name : ""}`);
  }, [current, steps]);

  return (
    <>
      <ol ref={listRef} aria-label={label} className={cx("hd-steps", `hd-steps-${orientation}`, className)}>
        {steps.map((s, i) => {
          const state = i < shown ? "done" : i === shown ? "current" : "upcoming";
          const dot = (
            <span className="hd-step-dot" aria-hidden="true">
              <span className="hd-step-num">{i + 1}</span>
              <svg className="hd-icon hd-step-check" viewBox="0 0 24 24">
                <path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          );
          const body = (
            <span className="hd-step-text">
              <span className="hd-step-label">{s.label}</span>
              {state === "done" && <span className="hd-visually-hidden"> (done)</span>}
              {s.description && <span className="hd-step-desc">{s.description}</span>}
            </span>
          );
          return (
            <li
              key={i}
              className={`is-${state}`}
              aria-current={state === "current" ? "step" : undefined}
              style={delays[i] ? ({ "--hd-delay": `${delays[i]}ms` } as CSSProperties) : undefined}
            >
              {onStepClick && state === "done" ? (
                <button type="button" className="hd-step-button" onClick={() => onStepClick(i)}>
                  {dot}
                  {body}
                </button>
              ) : (
                <>
                  {dot}
                  {body}
                </>
              )}
            </li>
          );
        })}
      </ol>
      <span className="hd-visually-hidden" aria-live="polite">
        {said}
      </span>
    </>
  );
}
