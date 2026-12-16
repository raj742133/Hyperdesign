import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { render, click, act, $, $$, h, React } from "./setup.mjs";
import * as hd from "../dist/index.js";

const wait = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));
const four = [{ label: "Orders come in" }, { label: "Rates are picked" }, { label: "Labels print" }, { label: "Customers follow along" }];

describe("animated steps", () => {
  test("first paint shows the state with no stagger; later changes stagger and are read out", async () => {
    const { container, rerender, unmount } = render(h(hd.Steps, { steps: four, current: 1, orientation: "vertical" }));
    let items = $$("li", container);
    assert.deepEqual(items.map((li) => li.className), ["is-done", "is-current", "is-upcoming", "is-upcoming"]);
    assert.equal(items[0].getAttribute("style"), null);
    rerender(h(hd.Steps, { steps: four, current: 3, orientation: "vertical" }));
    await wait(0);
    items = $$("li", container);
    assert.deepEqual(items.map((li) => li.className), ["is-done", "is-done", "is-done", "is-current"]);
    assert.equal(items[2].style.getPropertyValue("--hd-delay"), "120ms");
    assert.match($("[aria-live]", container).textContent, /Step 4 of 4, Customers follow along/);
    unmount();
  });

  test("every step carries a check that draws in and a number that fades", () => {
    const { container, unmount } = render(h(hd.Steps, { steps: four, current: 2 }));
    assert.equal($$(".hd-step-check path", container).length, 4);
    assert.equal($(".hd-step-check path", container).getAttribute("pathLength"), "1");
    unmount();
  });

  test("finished steps become buttons when going back is allowed", () => {
    let went = -1;
    const { container, unmount } = render(h(hd.Steps, { steps: four, current: 2, onStepClick: (i) => (went = i) }));
    const buttons = $$(".hd-step-button", container);
    assert.equal(buttons.length, 2);
    click(buttons[1]);
    assert.equal(went, 1);
    unmount();
  });

  test("play-in starts from nothing and fills on view, or at once with no observer", async () => {
    const { container, unmount } = render(h(hd.Steps, { steps: four, current: 2, playIn: true }));
    await wait(0);
    assert.equal($$("li.is-done", container).length, 2);
    unmount();
  });
});

describe("progress ring", () => {
  test("is a progress bar with its value in words and the arc set from the value", () => {
    const { container, unmount } = render(h(hd.ProgressRing, { value: 2, max: 5, valueText: "2 of 5 tasks done" }, "2 of 5"));
    const ring = $('[role="progressbar"]', container);
    assert.equal(ring.getAttribute("aria-valuenow"), "2");
    assert.equal(ring.getAttribute("aria-valuemax"), "5");
    assert.equal(ring.getAttribute("aria-valuetext"), "2 of 5 tasks done");
    assert.equal(ring.style.getPropertyValue("--hd-value"), "40");
    assert.match(ring.textContent, /2 of 5/);
    unmount();
  });

  test("clamps, defaults to a percentage and takes the danger tone", () => {
    const { container, unmount } = render(h(hd.ProgressRing, { value: 130, tone: "danger", size: "lg" }));
    const ring = $('[role="progressbar"]', container);
    assert.equal(ring.getAttribute("aria-valuenow"), "100");
    assert.equal(ring.getAttribute("aria-valuetext"), "100%");
    assert.ok(ring.classList.contains("hd-ring-danger") && ring.classList.contains("hd-ring-lg"));
    unmount();
  });
});

describe("timeline", () => {
  const events = [
    { id: "e5", title: "Delivered", time: "2026-12-16", timeLabel: "Expected today by 18:00", expected: true },
    { id: "e4", title: "Out for delivery", time: "2026-12-16T09:12", timeLabel: "Today, 09:12", detail: "6 stops away" },
    { id: "e3", title: "At the local depot", time: "2026-12-16T05:40", timeLabel: "Today, 05:40" },
    { id: "e2", title: "In transit", time: "2026-12-15T22:10", timeLabel: "15 Dec, 22:10" },
    { id: "e1", title: "Picked up", time: "2026-12-15T16:05", timeLabel: "15 Dec, 16:05" },
  ];

  test("marks the latest and the expected event, with real time elements", () => {
    const { container, unmount } = render(h(hd.Timeline, { events }));
    const items = $$("li", container);
    assert.ok(items[0].classList.contains("is-expected"));
    assert.match(items[0].textContent, /\(expected\)/);
    assert.ok(items[1].classList.contains("is-latest"));
    assert.equal($("time", items[1]).getAttribute("datetime"), "2026-12-16T09:12");
    unmount();
  });

  test("long histories show the latest few and offer the rest", () => {
    const { container, unmount } = render(h(hd.Timeline, { events, limit: 3 }));
    assert.equal($$("li time", container).length, 3);
    const more = $(".hd-timeline-more button", container);
    assert.equal(more.textContent, "Show 2 earlier events");
    click(more);
    assert.equal($$("li time", container).length, 5);
    unmount();
  });

  test("an event that arrives later slides in and is read out; first ones are not", async () => {
    const { container, rerender, unmount } = render(h(hd.Timeline, { events: events.slice(1) }));
    assert.equal($$("li.is-new", container).length, 0);
    rerender(h(hd.Timeline, { events: [{ id: "e6", title: "Delivered", time: "2026-12-16T13:48", timeLabel: "Today, 13:48" }, ...events.slice(1)] }));
    await wait(0);
    assert.ok($("li", container).classList.contains("is-new"));
    assert.ok($("li", container).classList.contains("is-latest"));
    assert.equal($("[aria-live]", container).textContent, "Delivered");
    unmount();
  });
});

describe("step flow", () => {
  const Flow = ({ onFinish = () => {} }) => {
    const [name, setName] = React.useState("");
    const [err, setErr] = React.useState(false);
    return h(hd.StepFlow, {
      finishLabel: "Set up",
      onFinish,
      steps: [
        {
          label: "Shop",
          title: "Connect your shop",
          content: h("input", { "aria-label": "Shop name", value: name, "aria-invalid": err ? "true" : undefined, onChange: (e) => setName(e.target.value) }),
          validate: () => {
            setErr(!name);
            return !!name;
          },
        },
        { label: "Carriers", title: "Pick your carriers", content: h("p", null, "UPS") },
        { label: "Labels", title: "Choose a label size", content: h("p", null, "4 by 6") },
      ],
    });
  };

  test("Next names the next step, checks the panel and stays when something is wrong", async () => {
    const { container, unmount } = render(h(Flow));
    const next = $$(".hd-stepflow-actions button", container)[1];
    assert.equal(next.textContent, "Next: Carriers");
    assert.equal($$(".hd-stepflow-actions button", container)[0].disabled, true);
    click(next);
    await wait(0);
    assert.equal($(".hd-flow-title", container).textContent, "Connect your shop");
    assert.ok(document.activeElement === $("input", container), "focus goes to the wrong field");
    unmount();
  });

  test("moving on slides the new panel in, moves focus to its heading and keeps answers on Back", async () => {
    let finished = false;
    const { container, unmount } = render(h(Flow, { onFinish: () => (finished = true) }));
    const input = $("input", container);
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    act(() => {
      setter.call(input, "Acme");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    click($$(".hd-stepflow-actions button", container)[1]);
    await wait(0);
    const panel = $(".hd-stepflow-panel", container);
    assert.ok(panel.classList.contains("hd-from-next"));
    assert.ok(document.activeElement === $(".hd-flow-title", container), "focus goes to the new heading");
    assert.equal(document.activeElement.textContent, "Pick your carriers");
    click($$(".hd-stepflow-actions button", container)[0]);
    await wait(0);
    assert.ok($(".hd-stepflow-panel", container).classList.contains("hd-from-back"));
    assert.equal($("input", container).value, "Acme");
    click($$(".hd-stepflow-actions button", container)[1]);
    click($$(".hd-stepflow-actions button", container)[1]);
    await wait(0);
    const last = $$(".hd-stepflow-actions button", container)[1];
    assert.equal(last.textContent, "Set up");
    click(last);
    assert.equal(finished, true);
    unmount();
  });
});

describe("onboarding checklist", () => {
  const tasks = (n) =>
    ["Connect your shop", "Add a pickup address", "Connect a carrier"].map((title, i) => ({
      id: String(i),
      title,
      why: "Because",
      done: i < n,
      action: h("button", null, "Do it"),
    }));

  test("the ring counts done tasks; done rows drop their action", () => {
    const { container, unmount } = render(h(hd.OnboardingChecklist, { title: "Get your first parcel out", tasks: tasks(1) }));
    assert.equal($('[role="progressbar"]', container).getAttribute("aria-valuetext"), "1 of 3 tasks done");
    const rows = $$("li", container);
    assert.ok(rows[0].classList.contains("is-done"));
    assert.ok(!$("button", rows[0]));
    assert.match(rows[0].textContent, /\(done\)/);
    assert.ok($("button", rows[1]));
    unmount();
  });

  test("when all are done it says so, then folds to its header", async () => {
    const { container, unmount } = render(h(hd.OnboardingChecklist, { title: "Get your first parcel out", tasks: tasks(3), collapseAfter: 20 }));
    assert.match($("strong", container).textContent, /You're set up/);
    assert.equal($(".hd-checklist-fold", container).hidden, false);
    await wait(40);
    assert.equal($(".hd-checklist-fold", container).hidden, true);
    unmount();
  });
});

describe("task flow", () => {
  const stages = (a, b, c, err) => [
    { id: "up", title: "Upload the file", status: a, detail: a === "done" ? "Took 2 s" : undefined },
    { id: "check", title: "Check the rows", status: b, error: err },
    { id: "make", title: "Create the orders", status: c },
  ];

  test("reads out each change, and a failure offers Retry with the reason", async () => {
    let retried = "";
    const props = (s) => ({ stages: s, onRetry: (id) => (retried = id), onCancel: () => {} });
    const { container, rerender, unmount } = render(h(hd.TaskFlow, props(stages("running", "waiting", "waiting"))));
    assert.equal($("li", container).getAttribute("aria-current"), "step");
    assert.ok($$("button", container).some((b) => b.textContent === "Cancel"));
    rerender(h(hd.TaskFlow, props(stages("done", "running", "waiting"))));
    await wait(0);
    assert.equal($("[aria-live]", container).textContent, "Upload the file finished. Check the rows.");
    rerender(h(hd.TaskFlow, props(stages("done", "failed", "waiting", "Row 41 has no postcode."))));
    await wait(0);
    assert.match($("[aria-live]", container).textContent, /Check the rows failed: Row 41 has no postcode\./);
    const rows = $$("li", container);
    assert.ok(rows[1].classList.contains("is-failed"));
    assert.equal($(".hd-taskflow-error", rows[1]).textContent, "Row 41 has no postcode.");
    assert.ok(!$$("button", container).some((b) => b.textContent === "Cancel"));
    click($("button", rows[1]));
    assert.equal(retried, "check");
    rerender(h(hd.TaskFlow, props(stages("done", "done", "done"))));
    await wait(0);
    assert.match($("[aria-live]", container).textContent, /All done\./);
    unmount();
  });
});

describe("flows on the server", () => {
  test("render without a browser", () => {
    const html = renderToStaticMarkup(
      h(
        "div",
        null,
        h(hd.Steps, { steps: four, current: 1, playIn: true }),
        h(hd.Timeline, { events: [{ id: "a", title: "Picked up", time: "2026-12-15", timeLabel: "15 Dec" }] }),
        h(hd.ProgressRing, { value: 40 }),
        h(hd.OnboardingChecklist, { title: "Set up", tasks: [{ id: "a", title: "One", done: false }] }),
        h(hd.TaskFlow, { stages: [{ id: "a", title: "Upload", status: "waiting" }] }),
        h(hd.StepFlow, { finishLabel: "Done", onFinish() {}, steps: [{ label: "A", title: "A", content: "a" }] }),
      ),
    );
    assert.match(html, /Picked up/);
    assert.match(html, /40%/);
  });
});
