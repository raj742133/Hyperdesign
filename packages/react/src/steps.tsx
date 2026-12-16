import type { ReactNode } from "react";
import { cx } from "./utils.js";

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
  className?: string;
}

/** Connected progress: steps joined by a line that fills as each one completes. */
export function Steps({ steps, current, orientation = "horizontal", label = "Progress", className }: StepsProps) {
  return (
    <ol aria-label={label} className={cx("hd-steps", `hd-steps-${orientation}`, className)}>
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "upcoming";
        return (
          <li key={i} className={`is-${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="hd-step-dot" aria-hidden="true">
              {state === "done" ? (
                <svg className="hd-icon" viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <span className="hd-step-text">
              <span className="hd-step-label">{s.label}</span>
              {state === "done" && <span className="hd-visually-hidden"> (done)</span>}
              {s.description && <span className="hd-step-desc">{s.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
