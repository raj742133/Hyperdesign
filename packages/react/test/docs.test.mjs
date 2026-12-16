// The docs site in docs/: every page runs its script in a simulated browser without errors,
// shows its title and its live examples, and the links between pages resolve.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const DOCS = resolve(dirname(fileURLToPath(import.meta.url)), "../../../docs");
const pages = (dir = DOCS) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? pages(p) : f.endsWith(".html") && f !== "404.html" ? [p] : [];
});
const asset = (name) => readFileSync(join(DOCS, "assets", name), "utf8");

async function load(file) {
  const html = readFileSync(file, "utf8").replace(/<script src="[^"]*"><\/script>/g, "");
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errors.push(e.message));
  vc.on("error", (...a) => errors.push(a.map(String).join(" ")));
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc, url: "https://docs.example/" + relative(DOCS, file) });
  const w = dom.window;
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.addEventListener("error", (e) => errors.push(e.message));
  w.eval(asset("search.js"));
  w.eval(asset("docs.js"));
  await new Promise((r) => setTimeout(r, 30));
  return { w, doc: w.document, errors, close: () => w.close() };
}

describe("docs site", () => {
  const all = pages();

  test("has a page for every component, pattern and the guides", () => {
    const names = all.map((p) => relative(DOCS, p));
    for (const n of ["index.html", "start.html", "foundations.html", "icons.html", "components/index.html", "components/button.html", "components/task-flow.html", "components/toast.html"])
      assert.ok(names.includes(n), n);
    assert.ok(names.filter((n) => n.startsWith("patterns/")).length >= 9);
    assert.ok(names.filter((n) => n.startsWith("components/")).length >= 57);
  });

  test("every page runs without errors and shows its title and examples", async () => {
    for (const file of all) {
      const { doc, errors, close } = await load(file);
      const name = relative(DOCS, file);
      assert.deepEqual(errors, [], name);
      assert.equal(doc.documentElement.dataset.docsReady, "true", `${name}: the script didn't render the page`);
      const h1 = doc.querySelector("main h1");
      assert.ok(h1 && h1.textContent.trim(), `${name}: no heading`);
      const previews = doc.querySelectorAll(".docs-preview");
      if (name.startsWith("components/") && name !== "components/index.html") {
        assert.ok(previews.length > 0, `${name}: no examples`);
        for (const p of previews) assert.ok(p.children.length > 0, `${name}: an example rendered nothing`);
        assert.equal(doc.querySelectorAll(".docs-code pre").length >= previews.length, true, `${name}: an example has no code`);
      }
      close();
    }
  });

  test("links between pages resolve", () => {
    for (const file of all) {
      const html = readFileSync(file, "utf8");
      for (const [, href] of html.matchAll(/href="([^"#:]+\.(?:html|css|js|svg))(?:#[^"]*)?"/g)) {
        assert.ok(existsSync(resolve(dirname(file), href)), `${relative(DOCS, file)} links to ${href}`);
      }
    }
  });

  test("the code shown is the demo's own source, with its imports", async () => {
    const { doc, close } = await load(join(DOCS, "components", "table.html"));
    const code = doc.querySelector(".docs-code pre").textContent;
    assert.match(code, /^import \{ Badge, Table, type Column \}|^import \{[^}]*Table[^}]*\} from "@hyperdesign\/react";/m);
    assert.match(code, /const ORDERS = \[/, "constants the demo uses are shown with it");
    assert.match(code, /<Table caption="Recent orders"/);
    close();
  });

  test("search finds a component and an icon", async () => {
    const { w, doc, errors, close } = await load(join(DOCS, "index.html"));
    doc.dispatchEvent(new w.KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    const input = doc.querySelector(".hd-palette input");
    assert.ok(input, "the search opens on Cmd+K");
    const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
    setter.call(input, "drawer");
    input.dispatchEvent(new w.Event("input", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    assert.match(doc.querySelector(".hd-palette").textContent, /Drawer/);
    setter.call(input, "truck");
    input.dispatchEvent(new w.Event("input", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    assert.match(doc.querySelector(".hd-palette").textContent, /truck/);
    assert.deepEqual(errors, []);
    close();
  });
});
