// Charts, inputs and the date-range picker added in 1.8.0.
import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { render, click, key, type, focus, blur, act, $, $$, h } from "./setup.mjs";
import * as hd from "../dist/index.js";

afterEach(() => {
  delete globalThis.IntersectionObserver;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe("charts", () => {
  test("niceMax lands the top grid line on a round number", () => {
    assert.equal(hd.niceMax(0), 1);
    assert.equal(hd.niceMax(7), 10);
    assert.equal(hd.niceMax(180), 200);
    assert.equal(hd.niceMax(2200), 2500);
    assert.equal(hd.niceMax(4100), 5000);
  });

  test("Sparkline says its range in words and marks the latest value", () => {
    const { container } = render(h(hd.Sparkline, { values: [3, 9, 4, 12], label: "Orders, last 4 weeks", area: true }));
    const svg = $("svg.hd-spark", container);
    assert.equal(svg.getAttribute("role"), "img");
    assert.equal(svg.getAttribute("aria-label"), "Orders, last 4 weeks: from 3 to 12, high 12, low 3");
    assert.ok($(".hd-spark-dot", svg));
    assert.ok($(".hd-spark-area", svg));
  });

  test("LineChart has a table of every value and reads a point from the arrow keys", () => {
    const { container } = render(
      h(hd.LineChart, {
        title: "Orders doubled in December",
        categories: ["Oct", "Nov", "Dec"],
        series: [
          { name: "Orders", values: [100, 140, 280] },
          { name: "Returns", values: [8, 9, 12] },
        ],
        peak: true,
      }),
    );
    const plot = $(".hd-line-plot", container);
    const table = $("#" + CSS.escape(plot.getAttribute("aria-describedby")), container);
    assert.deepEqual($$("tbody th", table).map((t) => t.textContent), ["Oct", "Nov", "Dec"]);
    assert.equal($$("tbody tr", table)[2].textContent, "Dec28012");
    assert.equal($$(".hd-line-stroke", container).length, 2);
    assert.equal($(".hd-line-peak-text", container).textContent, "280");
    key(plot, "ArrowRight");
    assert.equal($("[aria-live]", container).textContent, "Oct: Orders 100, Returns 8");
    key(plot, "End");
    assert.equal($("[aria-live]", container).textContent, "Dec: Orders 280, Returns 12");
    assert.ok($(".hd-line-tip", container));
    key(plot, "Escape");
    assert.equal($(".hd-line-tip", container), null);
  });

  test("DonutChart groups past five as Other and shows a slice's value when its row is focused", () => {
    const data = ["UPS", "DHL", "FedEx", "USPS", "Royal Mail", "Evri"].map((name, i) => ({ name, value: 10 * (6 - i) }));
    const { container } = render(h(hd.DonutChart, { title: "Most orders ship with UPS", data }));
    const rows = $$(".hd-donut-legend li:not(.hd-visually-hidden)", container);
    assert.deepEqual(rows.map((r) => $(".hd-donut-name", r).textContent), ["UPS", "DHL", "FedEx", "USPS", "Other"]);
    assert.equal($(".hd-donut-centre strong", container).textContent, "210");
    focus(rows[0]);
    assert.equal($(".hd-donut-centre span", container).textContent, "UPS, 29%");
    assert.ok($$(".hd-donut-arc", container)[0].classList.contains("is-active"));
  });

  test("BarList ranks largest first, keeps numbers as text and can link a row", () => {
    const { container } = render(
      h(hd.BarList, { label: "Orders by shop", items: [{ name: "Etsy", value: 20 }, { name: "Shopify", value: 80, href: "/shops/shopify" }] }),
    );
    const list = $("ul.hd-barlist", container);
    assert.equal(list.getAttribute("aria-label"), "Orders by shop");
    assert.deepEqual($$(".hd-barlist-name", list).map((n) => n.textContent), ["Shopify", "Etsy"]);
    assert.equal($("a", list).getAttribute("href"), "/shops/shopify");
    assert.equal($$(".hd-barlist-bar", list)[1].style.getPropertyValue("--hd-w"), "0.25");
  });

  test("charts arm before they play in and stay drawn with less motion asked", () => {
    globalThis.IntersectionObserver = class {
      observe() {}
      disconnect() {}
    };
    const { container } = render(h(hd.BarList, { label: "x", items: [{ name: "a", value: 1 }] }));
    assert.equal($(".hd-barlist", container).dataset.play, "armed");
    window.matchMedia = (q) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} });
    const { container: c2 } = render(h(hd.BarList, { label: "x", items: [{ name: "a", value: 1 }] }));
    assert.equal($(".hd-barlist", c2).dataset.play, "idle");
  });

  test("charts render on the server with every number in the HTML", () => {
    const html = renderToStaticMarkup(h(hd.LineChart, { title: "t", categories: ["a", "b"], series: [{ name: "s", values: [1, 2] }] }));
    assert.match(html, /<table/);
    assert.match(html, /data-play="idle"/);
  });
});

describe("inputs", () => {
  test("OtpField is one labelled input that takes a pasted code and says when it's complete", () => {
    let done = null;
    const { container } = render(h(hd.OtpField, { label: "Code", onComplete: (c) => (done = c) }));
    const input = $("input", container);
    assert.equal($("label", container).htmlFor, input.id);
    assert.equal(input.getAttribute("autocomplete"), "one-time-code");
    assert.equal(input.getAttribute("inputmode"), "numeric");
    assert.equal($$(".hd-otp-box", container).length, 6);
    type(input, "12a 34");
    assert.deepEqual($$(".hd-otp-box", container).map((b) => b.textContent), ["1", "2", "3", "4", "", ""]);
    assert.equal(done, null);
    type(input, "123456789");
    assert.equal(done, "123456");
  });

  test("TagField adds on Enter and comma, skips duplicates and removes with two Backspaces", () => {
    let tags = [];
    const { container } = render(h(hd.TagField, { label: "Labels", onValueChange: (t) => (tags = t) }));
    const input = $("input", container);
    type(input, "fragile");
    key(input, "Enter");
    type(input, "express, gift,");
    assert.deepEqual(tags, ["fragile", "express", "gift"]);
    type(input, "Fragile");
    key(input, "Enter");
    assert.deepEqual(tags, ["fragile", "express", "gift"]);
    assert.match(container.textContent, /already added/);
    key(input, "Backspace");
    assert.ok($$(".hd-tag", container)[2].classList.contains("is-armed"));
    key(input, "Backspace");
    assert.deepEqual(tags, ["fragile", "express"]);
    assert.equal($("[aria-live]", container).textContent, "Removed gift.");
    click($('button[aria-label="Remove fragile"]', container));
    assert.deepEqual(tags, ["express"]);
  });

  test("NumberField is a spinbutton that steps, keeps to its limits and checks typed values", () => {
    let v = null;
    const { container } = render(h(hd.NumberField, { label: "Parcels", defaultValue: 2, min: 1, max: 10, onValueChange: (n) => (v = n) }));
    const input = $("input", container);
    assert.equal(input.getAttribute("role"), "spinbutton");
    key(input, "ArrowUp");
    assert.equal(v, 3);
    key(input, "PageUp");
    assert.equal(v, 10);
    assert.ok($('button[aria-label="Increase"]', container).disabled);
    key(input, "Home");
    assert.equal(v, 1);
    focus(input);
    type(input, "40");
    blur(input);
    assert.equal(v, 10);
    assert.equal(input.value, "10");
    focus(input);
    type(input, "abc");
    blur(input);
    assert.equal(input.value, "10");
  });

  test("NumberField formats currency and reads its value in words", () => {
    const { container } = render(h(hd.NumberField, { label: "Price", defaultValue: 12.5, step: 0.5, formatOptions: { style: "currency", currency: "USD" }, locale: "en-US" }));
    const input = $("input", container);
    assert.equal(input.value, "$12.50");
    key(input, "ArrowUp");
    assert.equal(input.getAttribute("aria-valuetext"), "$13.00");
  });
});

describe("date-range picker", () => {
  const today = new Date(2026, 11, 18);

  test("comparePeriod takes the days just before, or the same dates last year", () => {
    const r = { start: new Date(2026, 11, 1), end: new Date(2026, 11, 14) };
    const prev = hd.comparePeriod(r);
    assert.equal(prev.start.toDateString(), new Date(2026, 10, 17).toDateString());
    assert.equal(prev.end.toDateString(), new Date(2026, 10, 30).toDateString());
    assert.equal(hd.comparePeriod(r, "year").start.getFullYear(), 2025);
  });

  test("picks a range from two clicks, shows the comparison and applies it", () => {
    let range = null;
    let compared = null;
    const { container } = render(
      h(hd.DateRangePicker, { label: "Report dates", today, compare: true, locale: "en-GB", onValueChange: (r) => (range = r), onCompareChange: (c) => (compared = c) }),
    );
    click($(".hd-range-trigger", container));
    const day = (n) => $(`button[aria-label="${n} December 2026"]`, container) || $$(".hd-day", container).find((b) => b.getAttribute("aria-label").includes(`${n} December`));
    click(day(1));
    assert.match($("[aria-live]", container).textContent, /Now pick the last day/);
    click(day(7));
    assert.equal($$(".hd-range-cell.is-in", container).length, 7);
    act(() => $(".hd-range-compare input", container).click());
    assert.equal($$(".hd-range-cell.is-ghost", container).length, 7, "the previous 7 days are outlined");
    assert.ok($(".hd-range-month.is-second td.is-ghost", container) || $(".hd-range-month td.is-ghost", container));
    click($$(".hd-range-actions button", container)[1]);
    assert.equal(range.start.getDate(), 1);
    assert.equal(range.end.getDate(), 7);
    assert.equal(compared.end.getDate(), 30);
    assert.match($(".hd-range-value", container).textContent, /vs/);
  });

  test("presets fill the range, and days after today can't be picked", () => {
    const { container } = render(h(hd.DateRangePicker, { label: "Dates", today, locale: "en-GB" }));
    click($(".hd-range-trigger", container));
    const last7 = $$(".hd-range-preset", container).find((b) => b.textContent === "Last 7 days");
    click(last7);
    assert.equal(last7.getAttribute("aria-pressed"), "true");
    assert.equal($$(".hd-range-cell.is-in", container).length, 7);
    const future = $$(".hd-day", container).find((b) => b.getAttribute("aria-label").includes("19 December"));
    assert.equal(future.getAttribute("aria-disabled"), "true");
  });
});
