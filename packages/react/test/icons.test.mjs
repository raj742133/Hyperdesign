import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, $, $$, h } from "./setup.mjs";
import * as hd from "../dist/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => readFileSync(join(root, "src", f), "utf8");

describe("icons", () => {
  test("the React set is the same as the shipped SVGs", () => {
    const manifest = JSON.parse(readFileSync(join(root, "../../skills/hyperdesign/icons/icons.json"), "utf8"));
    assert.deepEqual([...hd.ICON_NAMES].sort(), Object.keys(manifest.icons).sort());
    assert.ok(hd.ICON_NAMES.length >= 70);
  });

  test("an icon is hidden from screen readers unless it has a label", () => {
    const { container, unmount } = render(h("div", null, h(hd.Icon, { name: "truck" }), h(hd.Icon, { name: "lock", size: "sm", label: "Locked" })));
    const [plain, named] = $$("svg", container);
    assert.equal(plain.getAttribute("aria-hidden"), "true");
    assert.equal(plain.getAttribute("role"), null);
    assert.equal(plain.getAttribute("class"), "hd-icon hd-icon-md");
    assert.equal(plain.getAttribute("viewBox"), "0 0 24 24");
    assert.equal(plain.children.length, 5);
    assert.equal(named.getAttribute("role"), "img");
    assert.equal(named.getAttribute("aria-label"), "Locked");
    assert.equal(named.getAttribute("aria-hidden"), null);
    assert.match(named.getAttribute("class"), /hd-icon-sm/);
    unmount();
  });

  test("an unknown name fails loudly instead of drawing nothing", () => {
    assert.throws(() => render(h(hd.Icon, { name: "not-an-icon" })), /no icon named "not-an-icon"/);
  });

  test("components draw their icons from the set, with no text glyphs or one-off SVGs", () => {
    for (const file of ["controls", "navigation", "overlays", "content", "feedback", "dates"]) {
      const text = src(file + ".tsx");
      assert.doesNotMatch(text, /aria-hidden="true">\s*[×‹›↑↓↕]/, file);
      assert.doesNotMatch(text, /className="hd-icon[^"]*" viewBox/, file);
      for (const [, name] of text.matchAll(/<Icon[^>]*name="([a-z0-9-]+)"/g)) assert.ok(hd.ICON_NAMES.includes(name), `${file}: ${name}`);
    }
    assert.ok(hd.ICON_NAMES.includes(hd.TONE_ICON.warning));
  });

  test("a banner shows its tone as an icon as well as a colour", () => {
    const { container, unmount } = render(h(hd.Banner, { tone: "warning", onDismiss() {} }, "Card expires on 31 March."));
    const icons = $$("svg.hd-icon", container);
    assert.equal(icons.length, 2);
    assert.ok($(".hd-banner-icon", container));
    assert.equal($("button", container).getAttribute("aria-label"), "Dismiss");
    unmount();
  });
});
