// Beams, compare slider, expanding card, wallet stack and success receipt added in 1.8.0.
import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { render, click, key, act, $, $$, h } from "./setup.mjs";
import * as hd from "../dist/index.js";

const reducedMotion = () => {
  window.matchMedia = (q) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} });
};

afterEach(() => {
  delete globalThis.IntersectionObserver;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  document.body.style.overflow = "";
});

describe("BeamDiagram", () => {
  test("says in words what connects to what and hides the drawing from screen readers", () => {
    const { container } = render(
      h(
        hd.BeamDiagram,
        { summary: "Orders from Shopify and Etsy flow into Waybill, which sends them to UPS.", beams: [{ from: "shop", to: "hub" }, { from: "etsy", to: "hub" }, { from: "hub", to: "ups" }] },
        h(hd.BeamNode, { id: "shop", label: "Shopify" }, "S"),
        h(hd.BeamNode, { id: "etsy", label: "Etsy" }, "E"),
        h(hd.BeamNode, { id: "hub", label: "Waybill", size: "lg" }, "W"),
        h(hd.BeamNode, { id: "ups", label: "UPS" }, "U"),
      ),
    );
    assert.match($(".hd-visually-hidden", container).textContent, /flow into Waybill/);
    assert.equal($(".hd-beams-svg", container).getAttribute("aria-hidden"), "true");
    assert.equal($(".hd-beams-nodes", container).getAttribute("aria-hidden"), "true");
    assert.equal($$("[data-beam]", container).length, 4);
    assert.equal($$(".hd-beam", container).length, 3);
  });
});

describe("CompareSlider", () => {
  test("is a labelled slider that moves with the keys and says how much of each side shows", () => {
    let v = null;
    const { container } = render(
      h(hd.CompareSlider, { label: "Old and new label", before: h("span", null, "old"), after: h("span", null, "new"), onValueChange: (n) => (v = n) }),
    );
    const knob = $('[role="slider"]', container);
    assert.equal(knob.getAttribute("aria-label"), "Old and new label");
    assert.equal(knob.getAttribute("aria-valuetext"), "50% before, 50% after");
    key(knob, "ArrowRight");
    assert.equal(v, 52);
    key(knob, "End");
    assert.equal(v, 100);
    assert.equal($(".hd-compare", container).style.getPropertyValue("--hd-pos"), "100%");
    key(knob, "PageDown");
    assert.equal(v, 90);
  });
});

describe("ExpandableCard", () => {
  test("opens a labelled dialog from the card, closes on Escape and gives focus back", () => {
    reducedMotion();
    const { container } = render(h(hd.ExpandableCard, { title: "Fragile items", summary: "How we pack glass." }, h("p", null, "Every glass item gets two layers.")));
    const card = $(".hd-xcard", container);
    assert.equal(card.getAttribute("aria-haspopup"), "dialog");
    card.focus();
    click(card);
    const dialog = $('[role="dialog"]', document.body);
    assert.ok(dialog);
    assert.equal(card.getAttribute("aria-expanded"), "true");
    assert.equal($("#" + CSS.escape(dialog.getAttribute("aria-labelledby")), document.body).textContent, "Fragile items");
    assert.ok(dialog.classList.contains("is-still"), "fades instead of growing with less motion asked");
    assert.match(dialog.textContent, /two layers/);
    key(document.activeElement || dialog, "Escape");
    assert.equal($('[role="dialog"]', document.body), null);
    assert.equal(document.activeElement, card);
  });
});

describe("WalletStack", () => {
  const cards = [
    { id: "visa", name: "Everyday", last4: "4242" },
    { id: "amex", name: "Travel", last4: "1005" },
    { id: "upi", name: "UPI", detail: "Linked bank" },
  ];

  test("is a radio group where the front card is checked and the arrows bring the next one forward", () => {
    let v = null;
    const { container } = render(h(hd.WalletStack, { label: "Pay with", cards, onValueChange: (id) => (v = id) }));
    const group = $('[role="radiogroup"]', container);
    assert.equal(group.getAttribute("aria-label"), "Pay with");
    const radios = $$('[role="radio"]', container);
    assert.deepEqual(radios.map((r) => r.getAttribute("aria-checked")), ["true", "false", "false"]);
    assert.deepEqual(radios.map((r) => r.tabIndex), [0, -1, -1]);
    assert.match(radios[0].textContent, /ending in 4242/);
    key(radios[0], "ArrowDown");
    assert.equal(v, "amex");
    assert.equal(document.activeElement, radios[1]);
    assert.equal(radios[1].style.getPropertyValue("--hd-depth"), "0");
    assert.equal(radios[0].style.getPropertyValue("--hd-depth"), "1");
    click(radios[2]);
    assert.equal(v, "upi");
  });
});

describe("SuccessReceipt", () => {
  test("names itself by its title and always has the exact amount for screen readers", () => {
    const { container } = render(
      h(hd.SuccessReceipt, { title: "Payment sent", amount: 1249.5, format: (n) => "$" + n.toFixed(2), lines: [{ label: "To", value: "Northwind" }], actions: h("button", null, "Done") }),
    );
    const section = $("section.hd-receipt", container);
    assert.equal($("#" + CSS.escape(section.getAttribute("aria-labelledby")), container).textContent, "Payment sent");
    assert.equal($(".hd-receipt-amount .hd-visually-hidden", container).textContent, "$1249.50");
    assert.deepEqual($$(".hd-receipt-lines dt, .hd-receipt-lines dd", container).map((n) => n.textContent), ["To", "Northwind"]);
  });

  test("waits armed until seen, and shows the final amount at once with less motion asked", () => {
    globalThis.IntersectionObserver = class {
      observe() {}
      disconnect() {}
    };
    const { container } = render(h(hd.SuccessReceipt, { title: "Paid", amount: 80 }));
    assert.equal($(".hd-receipt", container).dataset.play, "armed");
    reducedMotion();
    const { container: c2 } = render(h(hd.SuccessReceipt, { title: "Paid", amount: 80 }));
    assert.equal($(".hd-receipt", c2).dataset.play, "idle");
    assert.equal($(".hd-receipt-amount [aria-hidden]", c2).textContent, "80.00");
  });

  test("renders on the server with the final amount", () => {
    const html = renderToStaticMarkup(h(hd.SuccessReceipt, { title: "Paid", amount: 5 }));
    assert.match(html, /5\.00/);
    assert.match(html, /data-play="idle"/);
  });
});
