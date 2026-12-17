import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { render, click, act, $, $$, h } from "./setup.mjs";
import * as hd from "../dist/index.js";

const wait = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));

/** A stand-in IntersectionObserver that the test can make report "on screen". */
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

function reducedMotion() {
  window.matchMedia = (q) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} });
}

// jsdom has no canvas: getContext answers null, as a browser does when WebGL is off.
window.HTMLCanvasElement.prototype.getContext = () => null;

afterEach(() => {
  delete globalThis.IntersectionObserver;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe("backgrounds", () => {
  test("parseColor reads hex, short hex and rgb() into 0 to 1 channels", () => {
    assert.deepEqual(hd.parseColor("#ff0000"), [1, 0, 0]);
    assert.deepEqual(hd.parseColor("#0f0"), [0, 1, 0]);
    assert.deepEqual(hd.parseColor("rgb(0, 0, 255)"), [0, 0, 1]);
    assert.deepEqual(hd.parseColor("rgba(255 255 255 / 0.5)"), [1, 1, 1]);
    assert.equal(hd.parseColor("#zzzzzz"), null);
  });

  test("each shader background is a hidden layer that names its colours as roles, not hex", () => {
    for (const [C, name] of [
      [hd.MeshGradient, "mesh"],
      [hd.LightRays, "rays"],
      [hd.FlowLines, "flow"],
    ]) {
      const html = renderToStaticMarkup(h(C));
      assert.match(html, new RegExp(`aria-hidden="true" class="hd-fx-bg hd-fx-shader hd-fx-${name}`));
      assert.match(html, /--hd-fx-c0:var\(--color-[a-z0-9-]+\)/);
      assert.doesNotMatch(html, /#[0-9a-f]{6}/i);
      assert.match(html, /<canvas class="hd-fx-shader-canvas"/);
    }
    const dots = renderToStaticMarkup(h(hd.DotField, { color: "accent" }));
    assert.match(dots, /aria-hidden="true" class="hd-fx-bg hd-fx-dots/);
    assert.match(dots, /--hd-fx-c0:var\(--color-accent\)/);
  });

  test("where WebGL is missing the layer falls back to its CSS gradient", () => {
    const io = fakeObserver();
    const { container, unmount } = render(h("div", null, h(hd.MeshGradient)));
    const layer = $(".hd-fx-mesh", container);
    assert.equal(layer.getAttribute("data-fallback"), null);
    io.show();
    assert.equal(layer.getAttribute("data-fallback"), "true");
    unmount();
  });

  test("the hero takes the new backgrounds by name", () => {
    assert.match(renderToStaticMarkup(h(hd.Hero, { title: "Hi", background: "mesh" })), /hd-fx-mesh/);
    assert.match(renderToStaticMarkup(h(hd.Hero, { title: "Hi", background: "rays" })), /hd-fx-rays/);
    assert.match(renderToStaticMarkup(h(hd.Hero, { title: "Hi", background: "flow" })), /hd-fx-flow/);
    assert.match(renderToStaticMarkup(h(hd.Hero, { title: "Hi", background: "dots" })), /hd-fx-dots/);
  });
});

describe("text effects", () => {
  test("shiny text keeps its words as plain text", () => {
    const html = renderToStaticMarkup(h(hd.ShinyText, null, "New in 1.6"));
    assert.match(html, /class="hd-fx-shiny"/);
    assert.match(html, />New in 1\.6</);
  });

  test("typewriter tells screen readers every phrase once, and types only for the eye", () => {
    const html = renderToStaticMarkup(h(hd.Typewriter, { phrases: ["shops", "carriers", "teams"] }));
    assert.match(html, /class="hd-visually-hidden">shops or carriers or teams</);
    assert.match(html, /aria-hidden="true"/);
  });

  test("click spark bursts where the pointer clicks and clears itself", async () => {
    const { container, unmount } = render(h(hd.ClickSpark, null, h("button", null, "Buy")));
    const button = $("button", container);
    act(() => {
      button.dispatchEvent(new window.MouseEvent("click", { bubbles: true, detail: 1, clientX: 10, clientY: 10 }));
    });
    const burst = $(".hd-fx-spark", container);
    assert.ok(burst, "a burst appears");
    assert.equal(burst.getAttribute("aria-hidden"), "true");
    assert.equal($$("i", burst).length, 8);
    await wait(700);
    assert.equal($(".hd-fx-spark", container), null);
    unmount();
  });
});

describe("showcase", () => {
  const items = [
    { label: "Home", href: "#", icon: h(hd.Icon, { name: "house" }), active: true },
    { label: "Orders", onClick() {}, icon: h(hd.Icon, { name: "package" }) },
  ];

  test("dock names each item once, for links and buttons alike", () => {
    const { container, unmount } = render(h(hd.Dock, { items, label: "Apps" }));
    assert.equal($("nav", container).getAttribute("aria-label"), "Apps");
    const link = $("a.hd-dock-target", container);
    assert.equal(link.getAttribute("aria-label"), "Home");
    assert.equal(link.getAttribute("aria-current"), "page");
    assert.equal($("button.hd-dock-target", container).getAttribute("aria-label"), "Orders");
    assert.ok($$(".hd-dock-label", container).every((l) => l.getAttribute("aria-hidden") === "true"));
    unmount();
  });

  test("a bento card with a link is one link, named by its title", () => {
    const html = renderToStaticMarkup(
      h(hd.BentoGrid, null, h(hd.BentoCard, { title: "Returns", description: "Two taps.", href: "/returns", size: "wide" })),
    );
    assert.match(html, /<div class="hd-bento">/);
    assert.match(html, /<a[^>]*href="\/returns"[^>]*class="hd-bento-card[^"]*is-wide|<a[^>]*class="hd-bento-card[^"]*is-wide[^"]*"[^>]*href="\/returns"/);
    assert.equal((html.match(/<a /g) || []).length, 1);
  });

  test("carousel names itself and its slides, and has a dot per slide", () => {
    const { container, unmount } = render(h(hd.Carousel, { label: "Stories" }, h("p", null, "A"), h("p", null, "B"), h("p", null, "C")));
    const root = $('[aria-roledescription="carousel"]', container);
    assert.equal(root.getAttribute("aria-label"), "Stories");
    const slides = $$('[aria-roledescription="slide"]', container);
    assert.deepEqual(
      slides.map((s) => s.getAttribute("aria-label")),
      ["1 of 3", "2 of 3", "3 of 3"],
    );
    const dots = $$('[aria-label^="Go to slide"]', container);
    assert.equal(dots.length, 3);
    assert.equal(dots[0].getAttribute("aria-current"), "true");
    unmount();
  });

  test("carousel with autoplay offers a pause button", () => {
    const { container, unmount } = render(h(hd.Carousel, { label: "Stories", autoplay: 4000 }, h("p", null, "A"), h("p", null, "B")));
    const pause = $('button[aria-label="Pause slides"]', container);
    assert.ok(pause);
    click(pause);
    assert.ok($('button[aria-label="Play slides"]', container));
    unmount();
  });

  test("card stack hides every card but the front one, and moves on with its buttons", async () => {
    const { container, unmount } = render(h(hd.CardStack, { label: "Reviews" }, h("p", null, "A"), h("p", null, "B"), h("p", null, "C")));
    const front = () => $$(".hd-stack-card", container).filter((c) => !c.hasAttribute("aria-hidden"));
    assert.equal(front().length, 1);
    assert.equal(front()[0].textContent, "A");
    assert.equal($(".hd-stack-count", container).textContent, "1 of 3");
    click($('button[aria-label="Next card"]', container));
    await wait(400);
    assert.equal(front()[0].textContent, "B");
    assert.equal($(".hd-stack-count", container).textContent, "2 of 3");
    unmount();
  });

  test("animated list shows every row at once when it can't animate", () => {
    reducedMotion();
    const { container, unmount } = render(h(hd.AnimatedList, { items: ["one", "two", "three"], label: "Feed" }));
    assert.deepEqual(
      $$(".hd-alist-row", container).map((r) => r.textContent),
      ["three", "two", "one"],
    );
    unmount();
  });

  test("animated list fills in a row at a time once on screen", async () => {
    const io = fakeObserver();
    const { container, unmount } = render(h(hd.AnimatedList, { items: ["one", "two"], interval: 30, newestFirst: false }));
    assert.equal($$(".hd-alist-row", container).length, 0);
    io.show();
    await wait(160);
    assert.equal($$(".hd-alist-row", container).length, 1);
    await wait(60);
    assert.deepEqual(
      $$(".hd-alist-row", container).map((r) => r.textContent),
      ["one", "two"],
    );
    unmount();
  });

  test("terminal gives screen readers the whole transcript, and types the commands", async () => {
    const io = fakeObserver();
    const lines = ["$ npm i @hyperdesign/react", "added 1 package", { text: "Ready", kind: "success" }];
    const { container, unmount } = render(h(hd.Terminal, { lines, typeSpeed: 1, lineDelay: 5 }));
    assert.equal($("pre.hd-visually-hidden", container).textContent, "$ npm i @hyperdesign/react\nadded 1 package\nReady");
    assert.equal($(".hd-term-body", container).getAttribute("aria-hidden"), "true");
    io.show();
    // Each step is a fresh timer, so give React a turn between them.
    for (let i = 0; i < 80 && !$(".hd-term-replay:not(:disabled)", container); i++) await wait(10);
    assert.deepEqual(
      $$(".hd-term-line", container).map((l) => l.className.replace("hd-term-line ", "")),
      ["is-command", "is-output", "is-success", "is-command"],
    );
    assert.equal($(".hd-term-replay", container).disabled, false);
    unmount();
  });

  test("device frames show the address for a browser and nothing extra for a phone", () => {
    assert.match(renderToStaticMarkup(h(hd.DeviceFrame, { url: "shop.test" }, "x")), /hd-device is-browser[\s\S]*shop\.test/);
    const phone = renderToStaticMarkup(h(hd.DeviceFrame, { variant: "phone" }, "x"));
    assert.match(phone, /hd-device is-phone/);
    assert.doesNotMatch(phone, /hd-device-url/);
  });
});
