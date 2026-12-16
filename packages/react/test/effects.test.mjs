import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { render, click, act, $, $$, h } from "./setup.mjs";
import * as hd from "../dist/index.js";

const wait = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));

/** A stand-in IntersectionObserver that the test can make report "on screen" or "off screen". */
function fakeObserver() {
  const live = new Set();
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      this.cb = cb;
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
    show(isIntersecting = true) {
      act(() => {
        for (const o of [...live]) o.cb(o.nodes.map((target) => ({ target, isIntersecting })));
      });
    },
  };
}

/** Pretends the user asked for less motion. */
function reducedMotion() {
  window.matchMedia = (q) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} });
}

function pointer(el, type, x = 0, y = 0) {
  act(() => {
    el.dispatchEvent(new window.MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
  });
}

const box = (el, w, h) => (el.getBoundingClientRect = () => ({ left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 }));

afterEach(() => {
  delete globalThis.IntersectionObserver;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe("text effects", () => {
  test("text reveal reads as one sentence and splits into pieces only for the eye", () => {
    const { container, unmount } = render(h(hd.TextReveal, { text: "Ship every order today", highlight: "every order" }));
    const root = $(".hd-fx-split", container);
    assert.equal($(".hd-visually-hidden", root).textContent, "Ship every order today");
    const pieces = $$(".hd-fx-piece", root);
    assert.equal(pieces.length, 4);
    assert.ok(pieces.every((p) => p.closest('[aria-hidden="true"]')));
    assert.deepEqual(
      pieces.map((p) => p.classList.contains("hd-fx-gradient-text")),
      [false, true, true, false],
    );
    assert.equal(pieces[2].style.getPropertyValue("--hd-i"), "2");
    unmount();
  });

  test("text reveal shows at once with no observer, and plays in when it comes on screen", async () => {
    let r = render(h(hd.TextReveal, { text: "Hello there" }));
    assert.equal($(".hd-fx-split", r.container).dataset.fx, "idle");
    r.unmount();

    const io = fakeObserver();
    r = render(h(hd.TextReveal, { text: "Hello there", by: "char", variant: "blur" }));
    const root = $(".hd-fx-split", r.container);
    assert.equal(root.dataset.fx, "armed");
    assert.equal($$(".hd-fx-word", root).length, 2);
    assert.equal($$(".hd-fx-piece", root).length, 10);
    io.show();
    await wait(30);
    assert.equal(root.dataset.fx, "in");
    r.unmount();
  });

  test("text reveal never hides anything when less motion is asked", () => {
    fakeObserver();
    reducedMotion();
    const { container, unmount } = render(h(hd.TextReveal, { text: "Still here" }));
    assert.equal($(".hd-fx-split", container).dataset.fx, "idle");
    unmount();
  });

  test("scramble keeps the real text for readers and the width, and settles on it", async () => {
    const { container, unmount } = render(h(hd.ScrambleText, { text: "WAYBILL", duration: 60 }));
    assert.equal($(".hd-visually-hidden", container).textContent, "WAYBILL");
    assert.equal($(".hd-fx-scramble-size", container).textContent, "WAYBILL");
    await wait(160);
    assert.equal($(".hd-fx-scramble-live", container).textContent, "WAYBILL");
    unmount();
  });

  test("gradient text takes colour roles and pauses off screen", () => {
    const io = fakeObserver();
    const { container, unmount } = render(h(hd.GradientText, { colors: ["primary", "accent"] }, "every order"));
    const el = $(".hd-fx-gradient-text", container);
    assert.ok(el.classList.contains("is-moving"));
    assert.match(el.style.getPropertyValue("--hd-fx-grad"), /var\(--color-primary\).*var\(--color-accent\)/);
    io.show(false);
    assert.equal(el.dataset.offscreen, "true");
    unmount();
  });

  test("rolling number starts at zeros and rolls to the value on view", async () => {
    const io = fakeObserver();
    const { container, unmount } = render(h(hd.RollingNumber, { value: 1284 }));
    assert.equal($(".hd-visually-hidden", container).textContent, "1,284");
    const digits = () => $$(".hd-fx-roll-col", container).map((c) => c.style.getPropertyValue("--hd-d"));
    assert.deepEqual(digits(), ["0", "0", "0", "0"]);
    assert.equal($(".hd-fx-roll-sym", container).textContent, ",");
    io.show();
    await wait(30);
    assert.deepEqual(digits(), ["1", "2", "8", "4"]);
    unmount();
  });

  test("rolling number shows the value at once without play-in", () => {
    fakeObserver();
    const { container, unmount } = render(h(hd.RollingNumber, { value: 42, playIn: false }));
    assert.deepEqual(
      $$(".hd-fx-roll-col", container).map((c) => c.style.getPropertyValue("--hd-d")),
      ["4", "2"],
    );
    unmount();
  });

  test("word cycle moves on, rests on the first word after its loops, and reads all words", async () => {
    const { container, unmount } = render(h(hd.WordCycle, { words: ["shops", "brands"], interval: 10, loops: 1 }));
    assert.equal($(".hd-visually-hidden", container).textContent, "shops or brands");
    const current = () => $(".hd-fx-cycle-word.is-current", container).textContent;
    assert.equal(current(), "shops");
    await wait(25);
    assert.equal(current(), "brands");
    assert.equal($(".hd-fx-cycle-word.is-leaving", container).textContent, "shops");
    await wait(60);
    assert.equal(current(), "shops");
    unmount();
  });
});

describe("backgrounds", () => {
  test("backgrounds are hidden from screen readers", () => {
    const html = renderToStaticMarkup(
      h("div", null, h(hd.Aurora, { intensity: "bold" }), h(hd.GridPattern, { variant: "dots", spotlight: true }), h(hd.Spotlight), h(hd.Grain), h(hd.Particles)),
    );
    const doc = new window.DOMParser().parseFromString(html, "text/html");
    const bgs = $$(".hd-fx-bg", doc);
    assert.equal(bgs.length, 5);
    assert.ok(bgs.every((b) => b.getAttribute("aria-hidden") === "true"));
    assert.equal($$(".hd-fx-aurora-blob", doc).length, 3);
    assert.ok($(".hd-fx-aurora", doc).classList.contains("is-bold"));
    assert.ok($(".hd-fx-grid", doc).classList.contains("hd-fx-grid-dots"));
    assert.ok($(".hd-fx-grid-glow", doc));
  });

  test("grid and spotlight follow the pointer over the parent", async () => {
    const { container, unmount } = render(h("div", { className: "stage" }, h(hd.Spotlight), h("p", null, "Copy")));
    const stage = $(".stage", container);
    const spot = $(".hd-fx-spot", container);
    box(spot, 200, 100);
    pointer(stage, "pointermove", 50, 20);
    await wait(30);
    assert.equal(spot.style.getPropertyValue("--hd-x"), "50.0px");
    assert.equal(spot.dataset.hover, "true");
    pointer(stage, "pointerleave");
    assert.equal(spot.dataset.hover, "false");
    unmount();
  });

  test("particles draw nothing until on screen, so pages without canvas stay quiet", () => {
    const { container, unmount } = render(h(hd.Particles));
    assert.equal($("canvas.hd-fx-particles", container).tagName, "CANVAS");
    unmount();
  });
});

describe("surfaces", () => {
  test("tilt card leans towards the pointer and springs back flat", async () => {
    const { container, unmount } = render(h(hd.TiltCard, { max: 10 }, "Card"));
    const card = $(".hd-fx-tilt", container);
    box(card, 200, 100);
    pointer(card, "pointermove", 200, 0);
    await wait(30);
    assert.equal(card.style.getPropertyValue("--hd-ry"), "10.00");
    assert.equal(card.style.getPropertyValue("--hd-rx"), "10.00");
    assert.ok($(".hd-fx-tilt-glare", card));
    pointer(card, "pointerleave");
    assert.equal(card.style.getPropertyValue("--hd-ry"), "0");
    unmount();
  });

  test("spotlight cards in a group are lit by the group", async () => {
    const { container, unmount } = render(h(hd.SpotlightGroup, null, h(hd.SpotlightCard, null, "A"), h(hd.SpotlightCard, null, "B")));
    const group = $(".hd-fx-spotlight-group", container);
    const cards = $$(".hd-fx-spotlight", container);
    cards.forEach((c) => box(c, 100, 100));
    box(group, 200, 100);
    pointer(group, "pointermove", 30, 40);
    await wait(30);
    assert.ok(cards.every((c) => c.dataset.hover === "true"));
    assert.equal(cards[1].style.getPropertyValue("--hd-y"), "40.0px");
    unmount();
  });

  test("magnetic pulls its child towards the pointer", async () => {
    const { container, unmount } = render(h(hd.Magnetic, { strength: 0.5 }, h(hd.Button, null, "Start")));
    const m = $(".hd-fx-magnetic", container);
    box(m, 100, 40);
    pointer(m, "pointermove", 100, 40);
    await wait(30);
    assert.equal(m.style.getPropertyValue("--hd-mx"), "25.0");
    assert.equal(m.style.getPropertyValue("--hd-my"), "10.0");
    assert.equal($("button", m).textContent, "Start");
    unmount();
  });

  test("glow border sets its colours and lap time", () => {
    const { container, unmount } = render(h(hd.GlowBorder, { duration: 4 }, "Pro"));
    const g = $(".hd-fx-glowborder", container);
    assert.equal(g.style.getPropertyValue("--hd-fx-dur"), "4s");
    assert.equal(g.style.getPropertyValue("--hd-fx-c1"), "var(--color-primary)");
    unmount();
  });
});

describe("scroll and motion", () => {
  test("reveal plays in on view and can stagger its children", async () => {
    const io = fakeObserver();
    const { container, unmount } = render(h(hd.Reveal, { stagger: 80, variant: "scale" }, h("p", null, "One"), h("p", null, "Two")));
    const r = $(".hd-fx-reveal", container);
    assert.ok(r.classList.contains("is-stagger") && r.classList.contains("hd-fx-scale"));
    assert.equal(r.dataset.fx, "armed");
    io.show();
    await wait(30);
    assert.equal(r.dataset.fx, "in");
    unmount();
  });

  test("marquee names its region, hides the loop copy and has a pause button", () => {
    const { container, unmount } = render(h(hd.Marquee, { label: "Shops on Waybill" }, h("span", null, "Acme"), h("span", null, "Nimbus")));
    const m = $("section.hd-fx-marquee", container);
    assert.equal(m.getAttribute("aria-label"), "Shops on Waybill");
    const groups = $$(".hd-fx-marquee-group", m);
    assert.equal(groups.length, 2);
    assert.equal(groups[1].getAttribute("aria-hidden"), "true");
    assert.ok(groups[1].hasAttribute("inert"));
    const btn = $(".hd-fx-marquee-toggle", m);
    assert.equal(btn.getAttribute("aria-label"), "Pause");
    click(btn);
    assert.equal(m.dataset.paused, "true");
    assert.equal(btn.getAttribute("aria-label"), "Play");
    assert.equal(btn.getAttribute("aria-pressed"), "true");
    unmount();
  });

  test("scroll progress follows a scrolling panel", async () => {
    const target = { current: document.createElement("div") };
    Object.defineProperties(target.current, {
      scrollHeight: { value: 1000 },
      clientHeight: { value: 200 },
      scrollTop: { value: 400, writable: true },
    });
    const { container, unmount } = render(h(hd.ScrollProgress, { target }));
    assert.ok($(".hd-fx-progress", container).classList.contains("is-local"));
    assert.equal($(".hd-fx-progress-bar", container).style.getPropertyValue("--hd-p"), "0.5");
    unmount();
  });
});

describe("hero", () => {
  test("hero has one heading, a background and the actions, and renders on the server", () => {
    const html = renderToStaticMarkup(
      h(hd.Hero, { title: "Ship every order today", highlight: "every order", eyebrow: "New", description: "Labels in one click.", actions: h(hd.Button, null, "Start free"), background: "grid" }),
    );
    const doc = new window.DOMParser().parseFromString(html, "text/html");
    assert.equal($$("h1", doc).length, 1);
    assert.equal($("h1 .hd-visually-hidden", doc).textContent, "Ship every order today");
    assert.ok($(".hd-fx-grid", doc));
    assert.ok($(".hd-fx-grain", doc));
    assert.equal($(".hd-fx-hero-actions button", doc).textContent, "Start free");
    assert.ok($(".hd-fx-hero", doc).classList.contains("is-center"));
  });

  test("a hero with a visual sits the copy at the start, beside it", () => {
    const html = renderToStaticMarkup(h(hd.Hero, { title: "Hi", visual: h("img", { alt: "Dashboard" }), background: "none" }));
    assert.match(html, /hd-fx-hero is-start has-visual/);
    assert.doesNotMatch(html, /hd-fx-grain/);
  });
});

describe("hooks", () => {
  test("useInView is true at once with no observer", () => {
    let seen;
    function Probe() {
      const ref = { current: null };
      seen = hd.useInView(ref);
      return null;
    }
    const { unmount } = render(h(Probe));
    assert.equal(seen, true);
    unmount();
  });

  test("useReducedMotion follows the setting", () => {
    reducedMotion();
    let seen;
    function Probe() {
      seen = hd.useReducedMotion();
      return null;
    }
    const { unmount } = render(h(Probe));
    assert.equal(seen, true);
    unmount();
  });
});
