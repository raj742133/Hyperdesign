import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { render, click, act, $, $$, h } from "./setup.mjs";
import * as hd from "../dist/index.js";

/** A stand-in IntersectionObserver that the test can make report "on screen". */
function fakeObserver() {
  const live = new Set();
  globalThis.IntersectionObserver = class {
    constructor(cb, opts) {
      this.cb = cb;
      this.opts = opts;
      this.nodes = [];
      live.add(this);
    }
    observe(n) {
      this.nodes.push(n);
    }
    unobserve() {}
    disconnect() {
      live.delete(this);
    }
  };
  return {
    show(pick = () => true) {
      act(() => {
        for (const o of [...live]) o.cb(o.nodes.map((target, i) => ({ target, isIntersecting: pick(i) })));
      });
    },
  };
}

function reducedMotion() {
  window.matchMedia = (q) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} });
}

afterEach(() => {
  delete globalThis.IntersectionObserver;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe("scroll", () => {
  test("scrollParent finds the nearest box that scrolls, or null for the page", () => {
    const { container } = render(h("div", { style: { overflowY: "auto" }, id: "box" }, h("div", null, h("span", { id: "leaf" }))));
    assert.equal(hd.scrollParent($("#leaf", container)).id, "box");
    const { container: c2 } = render(h("p", null, h("span", { id: "free" })));
    assert.equal(hd.scrollParent($("#free", c2)), null);
  });

  test("ScrollZoom pins its media and caption, and writes its progress as a variable", () => {
    const { container } = render(h(hd.ScrollZoom, { to: 0.7, caption: h("h2", null, "Ship today") }, h("img", { alt: "Dashboard", src: "x.png" })));
    const zoom = $(".hd-zoom", container);
    assert.equal(zoom.style.getPropertyValue("--hd-zoom-to"), "0.7");
    assert.ok($(".hd-zoom-sticky .hd-zoom-media img", zoom));
    assert.equal($(".hd-zoom-caption h2", zoom).textContent, "Ship today");
    assert.notEqual(zoom.style.getPropertyValue("--hd-p"), "", "the first frame runs on mount");
    assert.ok(!zoom.classList.contains("is-still"));
  });

  test("ScrollZoom is the settled card from the start with less motion asked", () => {
    reducedMotion();
    const { container } = render(h(hd.ScrollZoom, null, h("img", { alt: "", src: "x.png" })));
    assert.ok($(".hd-zoom", container).classList.contains("is-still"));
  });

  test("StackingCards is a named list whose cards pin one below the other", () => {
    const { container } = render(
      h(hd.StackingCards, { label: "How it works", top: 32, gap: 12 }, h("div", null, "Import"), h("div", null, "Rate"), h("div", null, "Print")),
    );
    const list = $("ol.hd-stacking", container);
    assert.equal(list.getAttribute("aria-label"), "How it works");
    assert.equal(list.style.getPropertyValue("--hd-stack-top"), "32px");
    const cards = $$("li.hd-stacking-card", list);
    assert.equal(cards.length, 3);
    assert.deepEqual(cards.map((c) => c.style.getPropertyValue("--hd-i")), ["0", "1", "2"]);
    assert.equal(cards[0].style.getPropertyValue("--hd-cover"), "0.0000");
  });

  test("ShrinkHeader keeps one heading, its actions, and says when it has shrunk", () => {
    const { container } = render(
      h(hd.ShrinkHeader, { title: "Orders", description: "Everything that came in today.", actions: h(hd.Button, null, "New order"), compact: 56 }),
    );
    const header = $("header.hd-shrink", container);
    assert.equal($$("h1", header).length, 1);
    assert.equal($("h1", header).textContent, "Orders");
    assert.equal($(".hd-shrink-actions button", header).textContent, "New order");
    assert.equal(header.getAttribute("data-stuck"), "false");
    assert.equal(header.style.getPropertyValue("--hd-compact"), "56px");
    const { container: c2 } = render(h(hd.ShrinkHeader, { title: "Settings", as: "h2" }));
    assert.ok($("h2.hd-shrink-title", c2));
  });

  test("SnapSections names its panels and moves with the dots", () => {
    const io = fakeObserver();
    const { container } = render(h(hd.SnapSections, { label: "Getting started", height: "320px" }, h("p", null, "One"), h("p", null, "Two"), h("p", null, "Three")));
    const region = $('[role="region"]', container);
    assert.equal(region.getAttribute("aria-label"), "Getting started");
    const panels = $$("section.hd-snap-panel", region);
    assert.deepEqual(panels.map((p) => p.getAttribute("aria-label")), ["1 of 3", "2 of 3", "3 of 3"]);
    const dots = $$(".hd-snap-dot", container);
    assert.equal(dots.length, 3);
    assert.equal(dots[0].getAttribute("aria-current"), "step");
    click(dots[2]);
    assert.equal(dots[2].getAttribute("aria-current"), "step");
    assert.equal(document.activeElement, panels[2], "focus moves to the panel");
    io.show((i) => i === 1);
    assert.equal(dots[1].getAttribute("aria-current"), "step", "scrolling updates the dots");
    assert.equal(panels[1].getAttribute("data-active"), "true");
  });

  test("SnapSections shows no dots for one panel or when asked not to", () => {
    const { container } = render(h(hd.SnapSections, { label: "One", dots: false }, h("p", null, "A"), h("p", null, "B")));
    assert.equal($$(".hd-snap-dot", container).length, 0);
  });

  test("MaskReveal reads on the server, arms on the client and opens on view", async () => {
    const html = renderToStaticMarkup(h(hd.MaskReveal, { from: "left" }, h("img", { alt: "Shot", src: "x.png" })));
    assert.match(html, /data-fx="idle"/);
    assert.match(html, /hd-mask-left/);
    const io = fakeObserver();
    const { container } = render(h(hd.MaskReveal, { delay: 120 }, h("img", { alt: "Shot", src: "x.png" })));
    const mask = $(".hd-mask", container);
    assert.equal(mask.getAttribute("data-fx"), "armed");
    assert.equal(mask.style.getPropertyValue("--hd-delay"), "120ms");
    io.show();
    await act(() => new Promise((r) => setTimeout(r, 40)));
    assert.equal(mask.getAttribute("data-fx"), "in");
  });

  test("MaskReveal never hides anything with less motion asked", () => {
    reducedMotion();
    fakeObserver();
    const { container } = render(h(hd.MaskReveal, null, h("img", { alt: "", src: "x.png" })));
    assert.equal($(".hd-mask", container).getAttribute("data-fx"), "idle");
  });

  test("Reveal has a tilt variant", () => {
    const { container } = render(h(hd.Reveal, { variant: "tilt" }, "Gallery"));
    assert.ok($(".hd-fx-reveal", container).classList.contains("hd-fx-tilt"));
  });
});
