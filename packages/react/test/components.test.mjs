import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, key, keyUp, click, type, focus, blur, $, $$, h, act, React } from "./setup.mjs";

const hd = await import("../dist/index.js");
const { renderToStaticMarkup } = await import("react-dom/server");

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, "..");
const read = (...p) => readFileSync(join(...p), "utf8");

describe("package", () => {
  test("ships the current design tokens", () => {
    assert.equal(read(pkg, "dist/tokens.css"), read(pkg, "../../skills/hyperdesign/tokens/tokens.css"));
  });

  test("styles use no raw colours, and every variable they use is a token", () => {
    const css = read(pkg, "src/styles.css");
    assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g), null);
    const tokens = read(pkg, "dist/tokens.css");
    const own = (name) => name.startsWith("--hd-"); // a component's own setting, not a design value
    for (const [, name] of css.matchAll(/var\((--[a-z0-9-]+)/g)) {
      if (own(name)) continue;
      assert.ok(tokens.includes(name + ":"), `${name} is not in tokens.css`);
    }
  });

  test("every class the components use has a style", () => {
    const css = read(pkg, "src/styles.css");
    const notClasses = new Set(["hd-theme", "hd-hold-duration", "hd-file", "hd-delay", "hd-i", "hd-value", "hd-size", "hd-fx", "hd-fx-fade"]);
    for (const file of ["controls", "navigation", "overlays", "content", "feedback", "dates", "steps", "flows", "icon", "effects", "shaders", "showcase"]) {
      const js = read(pkg, `dist/${file}.js`);
      for (const [cls] of js.matchAll(/(?<![-\w])hd-[a-z0-9]+(?:-[a-z0-9]+)*/g)) {
        if (notClasses.has(cls)) continue;
        assert.match(css, new RegExp(`\\.${cls}(?![-\\w])`), `${file}: .${cls} has no style`);
      }
    }
  });

  test("respects reduced motion", () => {
    assert.match(read(pkg, "src/styles.css"), /@media \(prefers-reduced-motion: reduce\)/);
  });

  test("the phone menu button stays at the right edge of the top bar", () => {
    const css = read(pkg, "src/styles.css");
    assert.match(css, /\.hd-topbar-actions \{[^}]*margin-inline-start: auto/);
  });

  test("renders on the server without a browser", () => {
    const html = renderToStaticMarkup(
      h(
        "div",
        null,
        h(hd.Button, null, "Save"),
        h(hd.TextField, { label: "Email", hint: "We send receipts here" }),
        h(hd.Tabs, {
          label: "Views",
          items: [
            { id: "a", label: "A", content: "Alpha" },
            { id: "b", label: "B", content: "Beta" },
          ],
        }),
        h(hd.Stat, { label: "Orders", value: 1280 }),
        h(hd.Steps, { steps: [{ label: "One" }, { label: "Two" }], current: 1 }),
        h(hd.Calendar, { today: new Date(2026, 11, 16) }),
      ),
    );
    assert.match(html, /Save/);
    assert.match(html, /1,280/);
  });
});

describe("controls", () => {
  test("a loading button keeps its label, says it is busy and can't be pressed again", () => {
    const { container, unmount } = render(h(hd.Button, { loading: true }, "Pay"));
    const btn = $("button", container);
    assert.equal(btn.getAttribute("aria-busy"), "true");
    assert.equal(btn.disabled, true);
    assert.match(btn.textContent, /Pay/);
    assert.ok($(".hd-spinner", btn));
    unmount();
  });

  test("an icon button is named for screen readers", () => {
    const { container, unmount } = render(h(hd.IconButton, { label: "Close" }, "×"));
    assert.equal($("button", container).getAttribute("aria-label"), "Close");
    unmount();
  });

  test("hold to confirm fires only after the full hold, by keyboard too", async () => {
    let fired = 0;
    const { container, unmount } = render(h(hd.HoldButton, { duration: 30, onConfirm: () => fired++, hint: "Hold to delete" }, "Delete"));
    const btn = $("button", container);
    assert.match(document.getElementById(btn.getAttribute("aria-describedby")).textContent, /Hold to delete/);
    key(btn, " ");
    keyUp(btn, " ");
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(fired, 0, "let go early");
    key(btn, "Enter");
    await act(() => new Promise((r) => setTimeout(r, 50)));
    assert.equal(fired, 1);
    unmount();
  });

  test("a text field checks on blur, then live, and says when it's fixed", () => {
    const { container, unmount } = render(
      h(hd.TextField, {
        label: "Email",
        validate: (v) => (v.includes("@") ? undefined : "Add the @ and the domain."),
        okMessage: "Looks right",
      }),
    );
    const input = $("input", container);
    assert.equal($("label", container).htmlFor, input.id);
    type(input, "sam");
    assert.equal(input.getAttribute("aria-invalid"), null, "no error while typing the first time");
    focus(input);
    blur(input);
    assert.equal(input.getAttribute("aria-invalid"), "true");
    assert.equal(document.getElementById(input.getAttribute("aria-describedby")).textContent, "Add the @ and the domain.");
    type(input, "sam@waybill.app");
    assert.equal(input.getAttribute("aria-invalid"), null);
    assert.match(container.textContent, /Looks right/);
    unmount();
  });

  test("a switch is a switch and says what it turns on", () => {
    let on = null;
    const { container, unmount } = render(h(hd.Switch, { label: "Email me when an order ships", onCheckedChange: (v) => (on = v) }));
    const input = $("input", container);
    assert.equal(input.getAttribute("role"), "switch");
    click(input);
    assert.equal(on, true);
    unmount();
  });

  test("a radio group picks one", () => {
    let picked = null;
    const { container, unmount } = render(
      h(hd.RadioGroup, {
        legend: "Delivery",
        options: [
          { value: "std", label: "Standard" },
          { value: "exp", label: "Express" },
        ],
        onValueChange: (v) => (picked = v),
      }),
    );
    click($$("input", container)[1]);
    assert.equal(picked, "exp");
    assert.equal($$("input", container)[1].checked, true);
    unmount();
  });

  test("tabs move with the arrow keys and show their panel", () => {
    const { container, unmount } = render(
      h(hd.Tabs, {
        label: "Views",
        items: [
          { id: "a", label: "Orders", content: "Order list" },
          { id: "b", label: "Returns", content: "Return list" },
          { id: "c", label: "Drafts", content: "Draft list" },
        ],
      }),
    );
    const tabs = $$('[role="tab"]', container);
    assert.equal(tabs[0].getAttribute("aria-selected"), "true");
    key(tabs[0], "ArrowRight");
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
    assert.equal(document.activeElement, tabs[1]);
    const panel = document.getElementById(tabs[1].getAttribute("aria-controls"));
    assert.equal(panel.hidden, false);
    assert.equal(panel.textContent, "Return list");
    key(tabs[1], "End");
    assert.equal(tabs[2].getAttribute("aria-selected"), "true");
    key(tabs[2], "ArrowRight");
    assert.equal(tabs[0].getAttribute("aria-selected"), "true", "wraps round");
    unmount();
  });

  test("a segmented control is a radio group with arrow keys", () => {
    const { container, unmount } = render(
      h(hd.SegmentedControl, {
        label: "Billing",
        options: [
          { value: "m", label: "Monthly" },
          { value: "y", label: "Yearly" },
        ],
      }),
    );
    const radios = $$('[role="radio"]', container);
    key(radios[0], "ArrowRight");
    assert.equal(radios[1].getAttribute("aria-checked"), "true");
    unmount();
  });

  test("a slider steps by keyboard and reads its value as words", () => {
    let last = null;
    const { container, unmount } = render(
      h(hd.Slider, {
        label: "Pickup window",
        min: 0,
        max: 120,
        step: 5,
        defaultValue: 40,
        formatValue: (v) => `${v} minutes`,
        onValueChange: (v) => (last = v),
      }),
    );
    const thumb = $('[role="slider"]', container);
    assert.equal(thumb.getAttribute("aria-valuetext"), "40 minutes");
    key(thumb, "ArrowRight");
    assert.equal(last, 45);
    key(thumb, "PageUp");
    assert.equal(last, 95);
    key(thumb, "End");
    assert.equal(thumb.getAttribute("aria-valuenow"), "120");
    key(thumb, "PageUp");
    assert.equal(thumb.getAttribute("aria-valuenow"), "120", "stays inside the range");
    key(thumb, "Home");
    assert.equal(thumb.getAttribute("aria-valuetext"), "0 minutes");
    unmount();
  });

  test("file upload names a file that is too big and keeps the others", () => {
    let added = [];
    const { container, unmount } = render(
      h(hd.FileUpload, { label: "Invoices", description: "PDF, up to 1 MB", maxSize: 1024 * 1024, onFilesAdded: (f) => (added = f) }),
    );
    const input = $('input[type="file"]', container);
    const small = new window.File(["a"], "march.pdf", { type: "application/pdf" });
    const big = new window.File([new Uint8Array(2 * 1024 * 1024)], "scan.pdf", { type: "application/pdf" });
    Object.defineProperty(input, "files", { value: [small, big], configurable: true });
    act(() => input.dispatchEvent(new window.Event("change", { bubbles: true })));
    assert.deepEqual(
      added.map((f) => f.name),
      ["march.pdf"],
    );
    assert.match(container.textContent, /This file is 2 MB; the limit is 1 MB\./);
    assert.ok($('button[aria-label="Remove scan.pdf"]', container));
    click($('button[aria-label="Remove scan.pdf"]', container));
    assert.equal($$(".hd-file", container).length, 1);
    unmount();
  });

  test("formatBytes reads like a person would say it", () => {
    assert.equal(hd.formatBytes(512), "512 B");
    assert.equal(hd.formatBytes(2048), "2 KB");
    assert.equal(hd.formatBytes(1.5 * 1024 * 1024), "1.5 MB");
    assert.equal(hd.formatBytes(12 * 1024 * 1024), "12 MB");
  });
});

describe("navigation", () => {
  test("page numbers keep first, last and the neighbours, with gaps", () => {
    assert.deepEqual(hd.pageRange(1, 1), [1]);
    assert.deepEqual(hd.pageRange(3, 16), [1, 2, 3, 4, "…", 16]);
    assert.deepEqual(hd.pageRange(8, 16), [1, "…", 7, 8, 9, "…", 16]);
    assert.deepEqual(hd.pageRange(16, 16), [1, "…", 15, 16]);
  });

  test("pagination says where you are and moves", () => {
    let page = 3;
    const { container, rerender, unmount } = render(
      h(hd.Pagination, { page, pageSize: 20, total: 312, noun: "orders", onPageChange: (p) => (page = p) }),
    );
    assert.match(container.textContent, /41 to 60 of 312 orders/);
    assert.equal($('[aria-current="page"]', container).textContent, "3");
    click($$("button", container).find((b) => b.textContent === "Next"));
    assert.equal(page, 4);
    rerender(h(hd.Pagination, { page: 16, pageSize: 20, total: 312, onPageChange: () => {} }));
    assert.equal($$("button", container).find((b) => b.textContent === "Next").disabled, true);
    unmount();
  });

  test("breadcrumbs mark the current page", () => {
    const { container, unmount } = render(h(hd.Breadcrumbs, { items: [{ label: "Orders", href: "/orders" }, { label: "#4821" }] }));
    assert.equal($("nav", container).getAttribute("aria-label"), "Breadcrumb");
    assert.equal($('[aria-current="page"]', container).textContent, "#4821");
    unmount();
  });

  test("the top bar's menu opens a sheet with the links and gives focus back on Esc", () => {
    const { container, unmount } = render(
      h(hd.TopBar, {
        brand: "Waybill",
        links: [
          { label: "Features", href: "#f", current: true },
          { label: "Pricing", href: "#p" },
        ],
      }),
    );
    const menuBtn = $('button[aria-label="Open menu"]', container);
    assert.equal(menuBtn.getAttribute("aria-expanded"), "false");
    focus(menuBtn);
    click(menuBtn);
    const sheet = $('[role="dialog"]');
    assert.ok(sheet);
    assert.equal(menuBtn.getAttribute("aria-expanded"), "true");
    assert.match(sheet.textContent, /Pricing/);
    key(document.activeElement, "Escape");
    assert.equal($('[role="dialog"]'), null);
    assert.equal(document.activeElement, menuBtn);
    unmount();
  });

  test("sidebar marks the current item and shows counts", () => {
    const { container, unmount } = render(
      h(hd.Sidebar, {
        groups: [
          {
            heading: "Shipping",
            items: [
              { label: "Orders", href: "#o", current: true, count: 12 },
              { label: "Returns", href: "#r" },
            ],
          },
        ],
      }),
    );
    assert.equal($('[aria-current="page"]', container).textContent, "Orders12");
    unmount();
  });
});

describe("overlays", () => {
  test("a modal traps focus, closes on Esc and gives focus back", () => {
    function Demo() {
      const [open, setOpen] = React.useState(false);
      return h(
        "div",
        null,
        h("button", { id: "opener", onClick: () => setOpen(true) }, "Open"),
        h(hd.Modal, { open, onClose: () => setOpen(false), title: "Delete label", footer: h("button", { id: "last" }, "Delete") }, "Sure?"),
      );
    }
    const { container, unmount } = render(h(Demo));
    const opener = $("#opener", container);
    focus(opener);
    click(opener);
    const dialog = $('[role="dialog"]');
    assert.equal(dialog.getAttribute("aria-modal"), "true");
    assert.equal(document.getElementById(dialog.getAttribute("aria-labelledby")).textContent, "Delete label");
    assert.ok(dialog.contains(document.activeElement), "focus moved in");
    focus($("#last"));
    key(document.activeElement, "Tab");
    assert.ok(dialog.contains(document.activeElement), "Tab wraps inside");
    assert.equal(document.body.style.overflow, "hidden");
    key(document.activeElement, "Escape");
    assert.equal($('[role="dialog"]'), null);
    assert.equal(document.activeElement, opener);
    assert.equal(document.body.style.overflow, "");
    unmount();
  });

  test("a menu opens, moves with arrows, picks with Enter and puts danger last", () => {
    const picked = [];
    const { container, unmount } = render(
      h(hd.Menu, {
        label: "Order actions",
        trigger: h("button", null, "Actions"),
        items: [
          { label: "Delete order", danger: true, onSelect: () => picked.push("delete") },
          { label: "Duplicate", onSelect: () => picked.push("dup") },
          { label: "Print label", shortcut: "P", onSelect: () => picked.push("print") },
        ],
      }),
    );
    const trigger = $("button", container);
    assert.equal(trigger.getAttribute("aria-haspopup"), "menu");
    click(trigger);
    const items = $$('[role="menuitem"]', container);
    assert.deepEqual(
      items.map((i) => i.textContent),
      ["Duplicate", "Print labelP", "Delete order"],
    );
    assert.ok($(".hd-menu-sep", container), "a divider before the destructive item");
    assert.equal(document.activeElement, items[0]);
    key(items[0], "ArrowDown");
    assert.equal(document.activeElement.textContent, "Print labelP");
    key(document.activeElement, "Enter");
    click(document.activeElement);
    assert.deepEqual(picked, ["print"]);
    assert.equal($('[role="menu"]', container), null);
    click(trigger);
    key($('[role="menuitem"]', container), "d");
    assert.equal(document.activeElement.textContent, "Duplicate", "type-ahead");
    key(document.activeElement, "Escape");
    assert.equal($('[role="menu"]', container), null);
    assert.equal(document.activeElement, trigger);
    unmount();
  });

  test("a tooltip shows at once on keyboard focus and is linked to its control", () => {
    const { container, unmount } = render(h(hd.Tooltip, { content: "Print (P)" }, h("button", { "aria-label": "Print" }, "🖨")));
    const btn = $("button", container);
    const tip = document.getElementById(btn.getAttribute("aria-describedby"));
    assert.equal(tip.hidden, true);
    focus(btn);
    assert.equal(tip.hidden, false);
    assert.equal(tip.getAttribute("role"), "tooltip");
    unmount();
  });

  test("the command palette filters, runs with Enter and says when nothing matches", () => {
    const ran = [];
    const commands = [
      { id: "orders", label: "Go to orders", group: "Pages", run: () => ran.push("orders") },
      { id: "new", label: "New shipment", group: "Actions", keywords: ["create", "label"], run: () => ran.push("new") },
    ];
    let closed = 0;
    const { unmount } = render(h(hd.CommandPalette, { open: true, onClose: () => closed++, commands, onSearchEverywhere: () => {} }));
    const input = $('[role="combobox"]');
    assert.equal(document.activeElement, input);
    type(input, "create");
    assert.deepEqual(
      $$('[role="option"]').map((o) => o.textContent),
      ["New shipment"],
    );
    key(input, "Enter");
    assert.deepEqual(ran, ["new"]);
    assert.equal(closed, 1);
    type(input, "zebra");
    assert.match($(".hd-palette-empty").textContent, /Nothing matches/);
    unmount();
  });

  test("matchCommands needs every word", () => {
    const cmds = [
      { id: "a", label: "Print label", group: "x", run() {} },
      { id: "b", label: "Print invoice", group: "x", run() {} },
    ];
    assert.deepEqual(
      hd.matchCommands(cmds, "print lab").map((c) => c.id),
      ["a"],
    );
    assert.equal(hd.matchCommands(cmds, "").length, 2);
  });
});

describe("content", () => {
  test("a table sorts by a column and says so", () => {
    const rows = [
      { id: "1", name: "Bea", total: 30 },
      { id: "2", name: "Al", total: 120 },
      { id: "3", name: "Cy", total: 5 },
    ];
    const { container, unmount } = render(
      h(hd.Table, {
        caption: "Orders",
        rowKey: (r) => r.id,
        rows,
        columns: [
          { key: "name", header: "Customer", sortable: true },
          { key: "total", header: "Total", numeric: true, sortable: true },
        ],
      }),
    );
    const totalHead = $$("th", container)[1];
    assert.equal(totalHead.getAttribute("aria-sort"), "none");
    click($("button", totalHead));
    assert.equal(totalHead.getAttribute("aria-sort"), "ascending");
    assert.deepEqual(
      $$("tbody tr", container).map((r) => r.firstChild.textContent),
      ["Cy", "Bea", "Al"],
    );
    click($("button", totalHead));
    assert.equal(totalHead.getAttribute("aria-sort"), "descending");
    assert.ok($$("tbody td", container)[1].classList.contains("is-num"));
    unmount();
  });

  test("a table shows its empty and loading states", () => {
    const cols = [{ key: "name", header: "Customer" }];
    const empty = render(h(hd.Table, { caption: "Orders", rowKey: (r) => r.id, rows: [], columns: cols, empty: "No orders yet." }));
    assert.match(empty.container.textContent, /No orders yet\./);
    empty.unmount();
    const loading = render(h(hd.Table, { caption: "Orders", rowKey: (r) => r.id, rows: [], columns: cols, loading: true }));
    assert.equal($("table", loading.container).getAttribute("aria-busy"), "true");
    assert.equal($$(".hd-skeleton", loading.container).length, 3);
    loading.unmount();
  });

  test("avatars use initials and name the rest", () => {
    assert.equal(hd.initials("Pratyush Biswas"), "PB");
    assert.equal(hd.initials("Sam"), "S");
    const { container, unmount } = render(
      h(hd.AvatarGroup, { people: ["Ana Ruiz", "Ben Ode", "Cy Wu", "Dee Lin", "Eli Moss", "Fay Holt"].map((name) => ({ name })), max: 4 }),
    );
    assert.equal($$(".hd-avatar", container).length, 5);
    assert.equal($(".hd-avatar-more", container).getAttribute("aria-label"), "and 2 more");
    unmount();
  });

  test("a progress bar gives its value as words", () => {
    const { container, unmount } = render(h(hd.ProgressBar, { label: "Setup", value: 3, max: 5, valueText: "3 of 5 steps" }));
    const bar = $('[role="progressbar"]', container);
    assert.equal(bar.getAttribute("aria-valuenow"), "3");
    assert.equal(bar.getAttribute("aria-valuetext"), "3 of 5 steps");
    unmount();
  });

  test("an error banner is an alert; the others are status", () => {
    const a = render(h(hd.Banner, { tone: "danger" }, "Payment failed."));
    assert.equal($(".hd-banner", a.container).getAttribute("role"), "alert");
    a.unmount();
    const b = render(h(hd.Banner, { tone: "success" }, "Saved."));
    assert.equal($(".hd-banner", b.container).getAttribute("role"), "status");
    b.unmount();
  });

  test("a chip toggles and a removable chip has its own label", () => {
    let sel = false;
    const a = render(h(hd.Chip, { label: "Paris", onToggle: (v) => (sel = v) }));
    click($("button", a.container));
    assert.equal(sel, true);
    a.unmount();
    const b = render(h(hd.Chip, { label: "Paris", onRemove: () => {} }));
    assert.ok($('button[aria-label="Remove Paris"]', b.container));
    b.unmount();
  });

  test("a chart card keeps a table for screen readers and caps the series at five", () => {
    const series = Array.from({ length: 6 }, (_, i) => ({ name: `S${i + 1}`, values: [i + 1, i + 2] }));
    const { container, unmount } = render(h(hd.ChartCard, { title: "Signups doubled after launch", categories: ["Nov", "Dec"], series }));
    assert.equal($$("thead th", container).length, 6, "category plus five series");
    assert.ok($(".hd-chart-5", container));
    assert.equal($(".hd-chart-6", container), null);
    unmount();
  });

  test("a stat states its number for screen readers even while it counts", () => {
    const { container, unmount } = render(h(hd.Stat, { label: "Shipped", value: 4821, change: 12, changeLabel: "12% vs last week" }));
    assert.equal($(".hd-visually-hidden", container).textContent, "4,821");
    assert.ok($(".hd-stat-change.is-good", container));
    unmount();
  });

  test("only the recommended pricing card gets the badge", () => {
    const { container, unmount } = render(
      h(
        "div",
        null,
        h(hd.PricingCard, { name: "Starter", price: "$0", features: ["50 labels"], action: null }),
        h(hd.PricingCard, { name: "Growth", price: "$29", recommended: true, features: ["Unlimited"], action: null }),
      ),
    );
    assert.equal($$(".hd-badge", container).length, 1);
    assert.ok($(".is-recommended", container).textContent.includes("Growth"));
    unmount();
  });
});

describe("feedback", () => {
  test("a toast is announced and can be dismissed", () => {
    function Demo() {
      const toast = hd.useToast();
      return h("button", { onClick: () => toast({ message: "Label printed", tone: "success" }) }, "Print");
    }
    const { container, unmount } = render(h(hd.ToastProvider, null, h(Demo)));
    click($("button", container));
    const t = $(".hd-toast");
    assert.equal(t.getAttribute("role"), "status");
    assert.match(t.textContent, /Label printed/);
    click($('button[aria-label="Dismiss"]', t));
    assert.equal($(".hd-toast"), null);
    unmount();
  });

  test("the error state offers a retry", () => {
    let tries = 0;
    const { container, unmount } = render(
      h(hd.ErrorState, { title: "We couldn't load your orders.", onRetry: () => tries++ }, "Check your connection, then try again."),
    );
    click($("button", container));
    assert.equal(tries, 1);
    assert.equal($('[role="alert"]', container).querySelector("h3").textContent, "We couldn't load your orders.");
    unmount();
  });

  test("the selection toolbar counts and clears on Esc", () => {
    let cleared = 0;
    const { container, unmount } = render(
      h(hd.SelectionToolbar, { count: 3, noun: "orders", onClear: () => cleared++ }, h("button", null, "Print")),
    );
    assert.match(container.textContent, /3 orders selected/);
    key(document.body, "Escape");
    assert.equal(cleared, 1);
    unmount();
  });

  test("the theme switch sets and clears data-theme", () => {
    const { container, unmount } = render(h(hd.ThemeSwitch));
    const [light, dark, system] = $$('[role="radio"]', container);
    click(dark);
    assert.equal(document.documentElement.getAttribute("data-theme"), "dark");
    assert.equal(localStorage.getItem("hd-theme"), "dark");
    click(light);
    assert.equal(document.documentElement.getAttribute("data-theme"), "light");
    click(system);
    assert.equal(document.documentElement.hasAttribute("data-theme"), false);
    unmount();
  });

  test("the theme switch works when storage throws", () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("SecurityError: storage is blocked");
      },
    });
    try {
      const { container, unmount } = render(h(hd.ThemeSwitch));
      const [, dark, system] = $$('[role="radio"]', container);
      assert.equal(system.getAttribute("aria-checked"), "true");
      click(dark);
      assert.equal(document.documentElement.getAttribute("data-theme"), "dark");
      click(system);
      unmount();
    } finally {
      if (real) Object.defineProperty(globalThis, "localStorage", real);
    }
  });

  test("steps mark done, current and upcoming", () => {
    const { container, unmount } = render(
      h(hd.Steps, {
        steps: [{ label: "Orders come in" }, { label: "Rates are picked" }, { label: "Labels print" }, { label: "Customers follow along" }],
        current: 3,
        orientation: "vertical",
      }),
    );
    const items = $$("li", container);
    assert.deepEqual(
      items.map((li) => li.className),
      ["is-done", "is-done", "is-done", "is-current"],
    );
    assert.equal(items[3].getAttribute("aria-current"), "step");
    assert.match(items[0].textContent, /\(done\)/);
    unmount();
  });
});

describe("dates", () => {
  test("a month grid starts on the chosen weekday and covers the month", () => {
    const weeks = hd.monthGrid(2026, 11, 1);
    assert.equal(weeks[0][0].getDay(), 1);
    assert.ok(weeks.flat().some((d) => d.getMonth() === 11 && d.getDate() === 31));
    assert.ok(weeks.every((w) => w.length === 7));
  });

  test("typed dates follow the person's own order", () => {
    assert.equal(hd.parseDate("16/12/2026", "en-GB").getMonth(), 11);
    assert.equal(hd.parseDate("12/16/2026", "en-US").getDate(), 16);
    assert.equal(hd.parseDate("2026-12-16").getDate(), 16);
    assert.equal(hd.parseDate("31/02/2026", "en-GB"), null, "not a real date");
    assert.equal(hd.parseDate("soon"), null);
  });

  test("addMonths keeps the day inside short months", () => {
    const d = hd.addMonths(new Date(2026, 0, 31), 1);
    assert.equal(d.getMonth(), 1);
    assert.equal(d.getDate(), 28);
  });

  test("the calendar moves by keyboard, rings today and picks with Enter", () => {
    let picked = null;
    const today = new Date(2026, 11, 16);
    const { container, unmount } = render(h(hd.Calendar, { today, locale: "en-GB", onValueChange: (d) => (picked = d) }));
    assert.match(container.textContent, /December 2026/);
    const todayBtn = $('[aria-current="date"]', container);
    assert.equal(todayBtn.textContent, "16");
    const grid = $('[role="grid"]', container);
    key(todayBtn, "ArrowRight");
    assert.equal(document.activeElement.textContent, "17");
    key(document.activeElement, "ArrowDown");
    assert.equal(document.activeElement.textContent, "24");
    key(document.activeElement, "PageDown");
    assert.match(container.textContent, /January 2027/);
    key(document.activeElement, "Enter");
    assert.equal(picked.getFullYear(), 2027);
    assert.equal(picked.getDate(), 24);
    assert.ok(grid);
    unmount();
  });

  test("the date picker takes a typed date and explains a wrong one", () => {
    let value = null;
    const { container, unmount } = render(h(hd.DatePicker, { label: "Ship by", locale: "en-GB", onValueChange: (d) => (value = d) }));
    const input = $("input", container);
    type(input, "40/40/2026");
    focus(input);
    blur(input);
    assert.equal(input.getAttribute("aria-invalid"), "true");
    assert.match(container.textContent, /Type a date like 16\/12\/2026\./);
    type(input, "24/12/2026");
    focus(input);
    blur(input);
    assert.equal(value.getDate(), 24);
    assert.equal(input.getAttribute("aria-invalid"), null);
    unmount();
  });
});
