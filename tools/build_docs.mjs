#!/usr/bin/env node
// Builds the Hyperdesign docs site into docs/: a static site, no server needed.
//
//   node tools/build_docs.mjs           rebuild docs/
//   node tools/build_docs.mjs --check   fail if docs/ is not what the sources build to
//
// Reads the React source (props come from the TypeScript types and their comments), the specs in
// references/*.md, tokens.json, icons.json and the live demos in docs-src/demos.tsx. Compiles
// docs-src with the TypeScript compiler, packs it with React into one script, and renders every
// page to HTML first so it reads without JavaScript. Needs `npm install` in packages/react.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PKG = path.join(ROOT, "packages", "react");
const SKILL = path.join(ROOT, "skills", "hyperdesign");
const DOCS = path.join(ROOT, "docs");
const CACHE = path.join(PKG, "node_modules", ".cache", "hd-docs");
const REPO = "https://github.com/raj742133/Hyperdesign";
const req = createRequire(path.join(PKG, "package.json"));
const ts = req("typescript");

const read = (...p) => fs.readFileSync(path.join(...p), "utf8");
const slug = (s) => s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ------------------------------------------------------------- the pages */

// Every React component, its group, and the spec in components.md it implements.
const GROUPS = [
  ["Controls", "controls.tsx", [
    ["Button", "Button"], ["IconButton", "Icon button"], ["HoldButton", "Hold-to-confirm button"], ["TextField", "Input"],
    ["Select", "Select / combobox"], ["Switch", "Toggle switch"], ["Checkbox", "Checkbox and radio"], ["Radio", "Checkbox and radio"],
    ["RadioGroup", "Checkbox and radio"], ["Tabs", "Tabs with a sliding highlight"], ["SegmentedControl", "Segmented control"],
    ["BottomTabBar", "Bottom tab bar"], ["Slider", "Slider"], ["FileUpload", "File upload"], ["Spinner", "Loader"]]],
  ["Navigation", "navigation.tsx", [
    ["TopBar", "Top bar"], ["Sidebar", "Sidebar"], ["Breadcrumbs", "Breadcrumbs"], ["Pagination", "Pagination"], ["Footer", "Footer"],
    ["useCommandK", "Command palette"]]],
  ["Overlays", "overlays.tsx", [
    ["Modal", "Modal and sheet"], ["Drawer", "Drawer"], ["Menu", "Dropdown menu"], ["Tooltip", "Tooltip"], ["Popover", "Popover"],
    ["CommandPalette", "Command palette"]]],
  ["Content", "content.tsx", [
    ["Card", "Card"], ["Stat", "Stat with count-up"], ["ChartCard", "Chart card"], ["Table", "Table"], ["Avatar", "Avatar"],
    ["AvatarGroup", "Avatar"], ["Accordion", "Accordion"], ["PricingCard", "Pricing card"], ["Chip", "Chip"],
    ["ProgressBar", "Progress bar"], ["Banner", "Banner"], ["Badge", null], ["Kbd", "Keyboard key"], ["Band", "Band"]]],
  ["Feedback", "feedback.tsx", [
    ["ToastProvider", "Toast"], ["Skeleton", "Skeleton to content"], ["EmptyState", "Empty state"], ["ErrorState", "Error state"],
    ["SelectionToolbar", "Selection toolbar"], ["ThemeSwitch", "Theme switch"]]],
  ["Dates", "dates.tsx", [["Calendar", "Date picker (single date)"], ["DatePicker", "Date picker (single date)"],
    ["DateRangePicker", "Date-range picker with a comparison period"]]],
  ["Flows", "steps.tsx flows.tsx", [
    ["Steps", "Animated steps"], ["Timeline", "Timeline"], ["StepFlow", "Step flow"], ["OnboardingChecklist", "Onboarding checklist"],
    ["ProgressRing", "Progress ring"], ["TaskFlow", "Task flow"]]],
  ["Effects", "effects.tsx", [
    ["TextReveal", "Text reveal"], ["ScrambleText", "Scramble text"], ["GradientText", "Gradient text"], ["RollingNumber", "Rolling number"],
    ["WordCycle", "Word cycle"], ["Aurora", "Aurora"], ["GridPattern", "Grid pattern"], ["Spotlight", "Spotlight"], ["Grain", "Grain"],
    ["Particles", "Particles"], ["TiltCard", "Tilt card"], ["SpotlightCard", "Spotlight card"], ["SpotlightGroup", "Spotlight card"],
    ["Magnetic", "Magnetic"], ["GlowBorder", "Glow border"], ["Reveal", "Reveal"], ["Marquee", "Marquee"],
    ["ScrollProgress", "Scroll progress"], ["Hero", "Effects hero"], ["ShinyText", "Shiny text"], ["Typewriter", "Typewriter"],
    ["ClickSpark", "Click spark"]]],
  ["Backgrounds", "shaders.tsx", [
    ["MeshGradient", "Mesh gradient"], ["LightRays", "Light rays"], ["FlowLines", "Flow lines"], ["DotField", "Dot field"]]],
  ["Showcase", "showcase.tsx", [
    ["Dock", "Dock"], ["BentoGrid", "Bento grid"], ["BentoCard", "Bento grid"], ["Carousel", "Carousel"], ["CardStack", "Card stack"],
    ["AnimatedList", "Animated list"], ["Terminal", "Terminal"], ["DeviceFrame", "Device frame"]]],
  ["Scroll", "scroll.tsx", [
    ["ScrollZoom", "Scroll zoom"], ["StackingCards", "Stacking cards"], ["ShrinkHeader", "Shrink header"], ["SnapSections", "Snap sections"],
    ["MaskReveal", "Mask reveal"]]],
  ["Charts", "charts.tsx", [["Sparkline", "Sparkline"], ["LineChart", "Line chart"], ["DonutChart", "Donut chart"], ["BarList", "Bar list"]]],
  ["Inputs", "inputs.tsx", [["OtpField", "One-time code field"], ["TagField", "Tag field"], ["NumberField", "Number field"]]],
  ["Interactions", "interactions.tsx", [
    ["BeamDiagram", "Animated beams"], ["BeamNode", "Animated beams"], ["CompareSlider", "Compare slider"],
    ["ExpandableCard", "Expanding card"], ["WalletStack", "Wallet card stack"], ["SuccessReceipt", "Success receipt"]]],
  ["Icons", "icon.tsx", [["Icon", null]]],
];
const TITLES = { ToastProvider: "Toast", useCommandK: "useCommandK" };
// One line for the components whose source has no comment above them.
const DESCRIPTIONS = {
  Button: "The main way to act. One primary per view; loading keeps the label so the width stays put.",
  IconButton: "A square button with only an icon, so it needs a label for screen readers.",
  HoldButton: "For a destructive action without a dialog: a fill grows while it's held, and the action runs once it's full.",
  TextField: "A text input or textarea with its label above, a hint below, and live feedback once a value has been wrong.",
  Switch: "Turns one setting on or off at once. In a form with a Save button, use a checkbox instead.",
  Checkbox: "A 20px box with a 44px hit area through its label; the tick draws in.",
  Radio: "One choice of several. Usually inside a RadioGroup, which gives the group its legend.",
  RadioGroup: "A set of radios under one legend, with arrow keys between them.",
  Slider: "Picks a value in a range; arrow keys step, Page Up and Down step by ten, and it reads its value in words.",
  FileUpload: "A dropzone that is also a button. It says what it takes before anything is dropped, and each file becomes a row.",
  Spinner: "For waits under a second, or inside a control. Longer waits get a skeleton or a progress bar.",
  Sidebar: "Section navigation for apps: groups of icon and label rows, the current one filled.",
  Pagination: "Previous, Next and page numbers, with a line that says which items are showing.",
  Footer: "Brand and a line about it, link columns and the legal line.",
  Menu: "A list of actions under a button. Arrow keys, type-ahead and Esc work; a destructive item sits last.",
  Tooltip: "Names an icon or shows a shortcut. Never holds something people must read to go on.",
  Popover: "Like a menu, but holds content: a small form, details or filters.",
  CommandPalette: "Search and run anything from one box, grouped results, recent items when empty.",
  Drawer: "A side panel for details or editing without leaving the list; a bottom sheet on phones.",
  Card: "A surface for one thing. As a link, the whole card is one target and lifts on hover.",
  Stat: "A number that counts up when it scrolls into view, with its change against the last period.",
  Table: "Rows of data with a caption, sortable columns, tabular numbers, and loading and empty states.",
  Avatar: "A photo or initials in a circle, in three sizes, with an optional online dot.",
  AvatarGroup: "Overlapping avatars that show a count once there are more than fit.",
  PricingCard: "One card per plan: name, price, who it suits, features and the action. One plan may be recommended.",
  Chip: "For filters and tags: toggles on and off, or removes itself.",
  ProgressBar: "Determinate progress, with its value in words; leave the value out only when there's no measure.",
  Banner: "An inline message across the content it's about, in four tones; it says what happened and what to do.",
  Badge: "A short status label in six tones.",
  Kbd: "A keyboard key, for shortcuts in text.",
  EmptyState: "Says what will appear here and offers the first action.",
  ErrorState: "Says what went wrong in plain words and what to do, with a retry.",
  ThemeSwitch: "Light, dark or the system setting, remembered on this device.",
};

/* -------------------------------------------------------------- markdown */

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function linkTo(href, from) {
  if (/^(https?:|#|mailto:)/.test(href)) return href;
  const abs = path.normalize(path.join(path.dirname(from), href)).replace(/\\/g, "/");
  return `${REPO}/blob/main/${path.relative(ROOT, abs).replace(/\\/g, "/")}`;
}
function inline(s, from) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, h) => `<a href="${esc(linkTo(h, from))}">${t}</a>`);
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}
function markdown(text, from) {
  const out = [];
  let para = [], list = null;
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "), from)}</p>`);
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i, from)}</li>`).join("")}</${list.tag}>`);
    para = []; list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{2,4}) (.*)/);
    const li = line.match(/^\s*(?:[-*]|(\d+)\.) (.*)/);
    if (!line.trim()) flush();
    else if (h) { flush(); out.push(`<h${h[1].length}>${inline(h[2], from)}</h${h[1].length}>`); }
    else if (li) {
      if (para.length) flush();
      const tag = li[1] ? "ol" : "ul";
      if (!list || list.tag !== tag) { flush(); list = { tag, items: [] }; }
      list.items.push(li[2]);
    } else if (list && /^\s+/.test(raw)) list.items[list.items.length - 1] += " " + line.trim();
    else { if (list) flush(); para.push(line.trim()); }
  }
  flush();
  return out.join("\n");
}
const plain = (html) => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/* ------------------------------------------------------------ the specs */

function specs() {
  const file = path.join(SKILL, "references", "components.md");
  const map = {}, order = [];
  let key = null, group = null;
  for (const line of read(file).split("\n")) {
    const g = line.match(/^## (.*)/);
    if (g) { group = g[1]; key = null; continue; }
    const m = line.match(/^\*\*([^*]+?)\.?\*\*/);
    if (m) { key = m[1]; map[key] = { group, text: line }; order.push(key); }
    else if (key && line.trim()) map[key].text += "\n" + line;
    else key = null;
  }
  for (const k of order) map[k].html = markdown(map[k].text, file);
  return { map, order };
}

function sections(file) {
  const parts = read(file).split(/^## /m);
  const intro = parts.shift().replace(/^# .*\n/, "").trim();
  return { intro, items: parts.map((p) => { const [title, ...rest] = p.split("\n"); return { title: title.trim(), body: rest.join("\n").trim() }; }) };
}

/* ------------------------------------------------------------ the props */

function program(files, extra = {}) {
  return ts.createProgram(files, {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, strict: true, skipLibCheck: true, esModuleInterop: true, noUnusedLocals: true,
    lib: ["lib.es2020.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    paths: { "*": [path.join(PKG, "node_modules", "@types", "*"), path.join(PKG, "node_modules", "*")] },
    types: [], ...extra,
  });
}

const docOf = (node, sf) => {
  const jd = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc);
  return jd.map((d) => (typeof d.comment === "string" ? d.comment : (d.comment || []).map((c) => c.text).join(""))).join(" ").trim()
    || (ts.getLeadingCommentRanges(sf.text, node.getFullStart()) || [])
      .map((r) => sf.text.slice(r.pos, r.end)).filter((c) => c.startsWith("/**"))
      .map((c) => c.replace(/^\/\*\*|\*\/$/g, "").replace(/^\s*\* ?/gm, "").trim()).join(" ");
};

function props() {
  const files = fs.readdirSync(path.join(PKG, "src")).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(PKG, "src", f));
  const prog = program(files);
  const types = {}, comps = {};
  for (const f of files) {
    const sf = prog.getSourceFile(f);
    const visit = (n) => {
      if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) types[n.name.text] = { node: n, sf };
      if (ts.isFunctionDeclaration(n) && n.name && /^[A-Zu]/.test(n.name.text)) comps[n.name.text] = { fn: n, outer: n, sf };
      if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) {
        const call = d.initializer;
        if (ts.isIdentifier(d.name) && call && ts.isCallExpression(call) && call.expression.getText(sf) === "forwardRef")
          comps[d.name.text] = { fn: call.arguments[0], outer: n, sf, generic: call.typeArguments?.[1]?.getText(sf) };
      }
    };
    ts.forEachChild(sf, visit);
  }
  const member = (m, sf, defaults) => ({
    name: m.name.getText(sf),
    type: (m.type ? m.type.getText(sf) : "").replace(/\s+/g, " "),
    optional: !!m.questionToken,
    default: defaults[m.name.getText(sf)] ?? null,
    description: docOf(m, sf),
  });
  const out = {};
  for (const [name, c] of Object.entries(comps)) {
    const { fn, sf } = c;
    const param = fn.parameters?.[0];
    const defaults = {};
    if (param && ts.isObjectBindingPattern(param.name))
      for (const el of param.name.elements) if (el.initializer) defaults[(el.propertyName || el.name).getText(sf)] = el.initializer.getText(sf);
    let rows = [], extendsText = null, typeName = null;
    const typeNode = param?.type;
    const fromInterface = (iname) => {
      const t = types[iname.replace(/<.*/, "")];
      if (!t) return;
      typeName = iname;
      if (ts.isInterfaceDeclaration(t.node)) {
        rows = t.node.members.filter(ts.isPropertySignature).map((m) => member(m, t.sf, defaults));
        const h = t.node.heritageClauses?.map((hc) => hc.types.map((x) => x.getText(t.sf)).join(", ")).join(", ");
        if (h) extendsText = h;
      } else if (ts.isTypeLiteralNode(t.node.type)) rows = t.node.type.members.filter(ts.isPropertySignature).map((m) => member(m, t.sf, defaults));
    };
    if (typeNode && ts.isTypeLiteralNode(typeNode)) rows = typeNode.members.filter(ts.isPropertySignature).map((m) => member(m, sf, defaults));
    else if (typeNode && ts.isTypeReferenceNode(typeNode)) fromInterface(typeNode.getText(sf));
    else if (c.generic) fromInterface(c.generic);
    const sig = name.startsWith("use")
      ? fn.getText(sf).split("{")[0].replace(/^export\s+/, "").replace(/\s+/g, " ").trim()
      : null;
    out[name] = { rows, extends: extendsText, typeName, signature: sig, description: docOf(c.outer, sf) || docOf(fn, sf) };
  }
  // The types the props name, so a reader can see what an item looks like.
  const shapes = {};
  for (const [n, t] of Object.entries(types)) shapes[n] = t.node.getText(t.sf).replace(/\/\*\*[\s\S]*?\*\/\s*/g, "").replace(/^export /, "");
  return { comps: out, shapes };
}

/* ------------------------------------------------------------ the demos */

// Layout classes the docs use around a demo, shown in its code as plain styles a reader can copy.
const DOC_CLASSES = {
  'className="docs-stack"': 'style={{ display: "grid", gap: "var(--space-4)" }}',
  'className="docs-grid-2"': 'style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))", gap: "var(--space-4)" }}',
  'className="docs-grid-3"': 'style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))", gap: "var(--space-4)" }}',
  'className="docs-muted"': 'style={{ color: "var(--color-text-muted)" }}',
  ' className="docs-h4"': "",
  ' className="docs-demo-brand"': "",
  'className="docs-fx-title"': 'style={{ font: "var(--weight-bold) var(--text-h2-size)/var(--text-h2-line) var(--font-display)", margin: 0 }}',
  'className="docs-scroll"': 'style={{ position: "absolute", inset: 0, overflowY: "auto", padding: "var(--space-6)" }}',
  'className="docs-fx-stage docs-fx-tall"': 'style={{ position: "relative", height: 380, overflow: "hidden", borderRadius: "var(--radius-lg)" }}',
  'className="docs-scroll docs-scroll-flush"': 'style={{ position: "absolute", inset: 0, overflowY: "auto" }}',
  ' className="docs-scroll-after"': "",
  ' className="docs-snap"': "",
  'className="docs-shot"': 'style={{ minHeight: 160, height: "100%", display: "grid", placeItems: "center", color: "var(--color-on-primary)", fontWeight: "var(--weight-bold)" }}',
  'className="docs-fx-stage"': 'style={{ position: "relative", minHeight: 240, display: "grid", placeItems: "center", overflow: "hidden", borderRadius: "var(--radius-lg)" }}',
};

function demos(exportsList, typeNames) {
  const file = path.join(ROOT, "docs-src", "demos.tsx");
  const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.ES2020, true, ts.ScriptKind.TSX);
  const out = {};
  const exported = new Set(exportsList);
  const reactHooks = ["useState", "useEffect", "useRef", "useMemo", "useCallback"];
  const visit = (n) => {
    if (ts.isCallExpression(n) && n.expression.getText(sf) === "demo") {
      const [nameArg, titleArg, fnArg] = n.arguments;
      const name = nameArg.text, title = titleArg.text;
      let body = fnArg.body, code;
      const used = new Set(), hooks = new Set();
      const scan = (x) => {
        if (ts.isIdentifier(x)) { if (exported.has(x.text)) used.add(x.text); if (typeNames.has(x.text) && !exported.has(x.text)) used.add("type " + x.text); if (reactHooks.includes(x.text)) hooks.add(x.text); }
        ts.forEachChild(x, scan);
      };
      scan(body);
      // Helpers that demos.tsx defines for its own data (const ORDERS = ...) are shown inline too.
      const locals = [];
      const findLocal = (x) => {
        if (ts.isIdentifier(x) && Object.hasOwn(LOCALS, x.text) && !locals.includes(x.text)) { locals.push(x.text); scan(LOCALS[x.text].node); ts.forEachChild(LOCALS[x.text].node, findLocal); }
        ts.forEachChild(x, findLocal);
      };
      findLocal(body);
      const dedent = (t) => {
        const lines = t.split("\n");
        const ind = Math.min(...lines.slice(1).filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length), 99);
        return [lines[0], ...lines.slice(1).map((l) => l.slice(ind === 99 ? 0 : ind))].join("\n");
      };
      if (ts.isBlock(body)) code = `function Example() ${dedent(body.getText(sf))}`;
      else {
        let e = body; while (ts.isParenthesizedExpression(e)) e = e.expression;
        code = dedent(e.getText(sf)).replace(/^<>\n?([\s\S]*?)\n?<\/>$/, (_, inner) => dedent(inner.replace(/^ {2}/gm, "")));
      }
      const head = [];
      if (hooks.size) head.push(`import { ${[...hooks].sort().join(", ")} } from "react";`);
      const key = (n) => n.replace(/^type /, "");
      if (used.size) head.push(`import { ${[...used].sort((a, b) => key(a).localeCompare(key(b))).join(", ")} } from "@hyperdesign/react";`);
      locals.sort((a, b) => LOCALS[a].node.pos - LOCALS[b].node.pos);
      const helpers = locals.map((l) => dedent(LOCALS[l].node.getText(sf)).replace(/^export /, ""));
      let full = [head.join("\n"), helpers.join("\n\n"), code].filter(Boolean).join("\n\n");
      for (const [a, b] of Object.entries(DOC_CLASSES)) full = full.split(a).join(b);
      (out[name] ||= []).push({ title, code: full });
    }
    ts.forEachChild(n, visit);
  };
  const LOCALS = {};
  for (const st of sf.statements) if (ts.isVariableStatement(st) && !st.getText(sf).includes("demo(")) for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) LOCALS[d.name.text] = { node: st };
  ts.forEachChild(sf, visit);
  return out;
}

/* ---------------------------------------------------------------- data */

function siteData() {
  const tokens = JSON.parse(read(SKILL, "tokens", "tokens.json"));
  const icons = JSON.parse(read(SKILL, "icons", "icons.json"));
  const { map: spec, order: specOrder } = specs();
  const { comps, shapes } = props();
  const exportsList = Object.keys(comps).concat(["ICON_NAMES", "ICONS", "cx", "TONE_ICON", "sortRows", "formatBytes", "matchCommands", "pageRange", "useTheme", "useToast", "useCountUp", "useInView", "useReducedMotion"]);
  const demo = demos(exportsList, new Set(Object.keys(shapes)));
  const pat = sections(path.join(SKILL, "references", "patterns.md"));
  const guidance = path.join(SKILL, "references", "guidance.md");
  const foundations = path.join(SKILL, "references", "foundations.md");
  const iconsMd = path.join(SKILL, "references", "icons.md");

  const pages = [];
  const nav = [];
  const page = (p) => { pages.push(p); return p; };

  page({ id: "index", path: "index.html", title: "Hyperdesign", kind: "home" });
  page({ id: "start", path: "start.html", title: "Get started", kind: "start", group: "Start" });
  page({ id: "foundations", path: "foundations.html", title: "Foundations", kind: "foundations", group: "Start",
    html: markdown(read(foundations).replace(/^# .*\n/, ""), foundations), tokens });
  page({ id: "guidance", path: "guidance.html", title: "Writing and layout", kind: "prose", group: "Start",
    html: markdown(read(guidance).replace(/^# .*\n/, ""), guidance) });
  page({ id: "icons", path: "icons.html", title: "Icons", kind: "icons", group: "Start",
    html: markdown(read(iconsMd).replace(/^# .*\n/, ""), iconsMd), icons: { groups: icons.groups, source: icons.source } });
  nav.push({ heading: "Start", items: ["start", "foundations", "guidance", "icons"] });

  const used = new Set();
  for (const [group, , list] of GROUPS) {
    const ids = [];
    for (const [name, specKey] of list) {
      const p = comps[name] || { rows: [] };
      if (specKey) used.add(specKey);
      const d = demo[name] || [];
      if (!d.length) throw new Error(`docs-src/demos.tsx has no demo for ${name}`);
      const id = slug(TITLES[name] || name);
      // Types named in the props (items, columns, steps) are shown under the table.
      const named = new Set();
      for (const r of p.rows) for (const m of r.type.matchAll(/\b([A-Z][A-Za-z]+)\b/g)) if (shapes[m[1]] && m[1] !== p.typeName && !/Props$/.test(m[1])) named.add(m[1]);
      page({
        id, path: `components/${id}.html`, title: TITLES[name] || name, name, kind: "component", group,
        description: p.description || DESCRIPTIONS[name] || "", spec: specKey ? spec[specKey]?.html : null, specName: specKey,
        props: p.rows, extends: p.extends, signature: p.signature, shapes: [...named].sort().map((n) => shapes[n]),
        demos: d,
      });
      ids.push(id);
    }
    nav.push({ heading: group, items: ids });
  }
  const pids = [];
  for (const it of pat.items) {
    const id = "pattern-" + slug(it.title);
    page({ id, path: `patterns/${slug(it.title)}.html`, title: it.title, kind: "prose", group: "Patterns",
      html: markdown(it.body, path.join(SKILL, "references", "patterns.md")) });
    pids.push(id);
  }
  nav.push({ heading: "Patterns", items: pids });
  const specOnly = specOrder.filter((k) => !used.has(k) && spec[k].group !== "Pages").map((k) => ({ name: k, group: spec[k].group, html: spec[k].html }));
  const pagesSpec = specOrder.filter((k) => spec[k].group === "Pages").map((k) => ({ name: k, html: spec[k].html }));
  page({ id: "components", path: "components/index.html", title: "Components", kind: "components", group: "Start", specOnly, pagesSpec });
  nav[0].items.splice(3, 0, "components");

  const byId = Object.fromEntries(pages.map((p) => [p.id, p]));
  const meta = { version: tokens.version, reactVersion: JSON.parse(read(PKG, "package.json")).version, repo: REPO,
    patternIntro: markdown(pat.intro, path.join(SKILL, "references", "patterns.md")),
    iconNames: Object.keys(icons.icons),
    counts: { components: GROUPS.reduce((n, g) => n + g[2].filter(([c]) => !c.startsWith("use")).length, 0), icons: Object.keys(icons.icons).length, patterns: pat.items.length, specs: specOrder.length } };
  return { meta, pages,
    nav: nav.map((g) => ({ heading: g.heading, items: g.items.map((id) => ({ id, title: byId[id].title, path: byId[id].path })) })),
    search: pages.filter((p) => p.kind !== "home").map((p) => ({ id: p.id, title: p.title, group: p.group || "", path: p.path,
      text: plain([p.description, p.spec, p.html].filter(Boolean).join(" ")).slice(0, 300) })) };
}

/* ------------------------------------------------------------- compile */

function compile() {
  fs.rmSync(CACHE, { recursive: true, force: true });
  const entries = ["client.tsx", "server.tsx"].map((f) => path.join(ROOT, "docs-src", f));
  const prog = program(entries, { outDir: CACHE, rootDir: ROOT });
  const diags = ts.getPreEmitDiagnostics(prog);
  if (diags.length) {
    for (const d of diags) {
      const where = d.file ? `${path.relative(ROOT, d.file.fileName)}:${d.file.getLineAndCharacterOfPosition(d.start).line + 1}: ` : "";
      console.error(where + ts.flattenDiagnosticMessageText(d.messageText, "\n"));
    }
    throw new Error("docs-src does not type-check");
  }
  prog.emit();
}

// A small CommonJS packer: the compiled docs and React, in one script for the browser.
function bundle(entry) {
  const ids = new Map(), defs = [];
  const resolveFrom = (from, spec) => {
    if (spec.startsWith(".")) {
      const base = path.resolve(path.dirname(from), spec);
      for (const c of [base, base + ".js", path.join(base, "index.js")]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
      throw new Error(`cannot find ${spec} from ${from}`);
    }
    return createRequire(from).resolve(spec);
  };
  const add = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = ids.size;
    ids.set(file, id);
    let src = fs.readFileSync(file, "utf8");
    // React's entry files pick a build by NODE_ENV: take the production one.
    const prod = src.includes("process.env.NODE_ENV") && src.match(/require\((['"])([^'"]+\.production(?:\.min)?\.js)\1\)/);
    if (prod && src.length < 4000) src = `module.exports = require(${JSON.stringify(prod[2])});`;
    src = src.replace(/process\.env\.NODE_ENV/g, '"production"').replace(/\n\/\/# sourceMappingURL=.*$/, "");
    const map = {};
    const slot = { id, src: null, map };
    defs.push(slot);
    for (const m of src.matchAll(/\brequire\((['"])([^'"]+)\1\)/g)) if (!(m[2] in map)) map[m[2]] = add(resolveFrom(file, m[2]));
    slot.src = src;
    return id;
  };
  const main = add(entry);
  defs.sort((a, b) => a.id - b.id);
  const body = defs.map((d) => `/* ${d.id} */ [function (module, exports, require) {\n${d.src}\n}, ${JSON.stringify(d.map)}]`).join(",\n");
  return `/* Hyperdesign docs. Built by tools/build_docs.mjs: React ${req("react/package.json").version} and @hyperdesign/react. */
(function () {
var process = { env: { NODE_ENV: "production" } };
var defs = [
${body}
];
var cache = {};
function load(id) {
  if (cache[id]) return cache[id].exports;
  var module = (cache[id] = { exports: {} });
  defs[id][0].call(module.exports, module, module.exports, function (spec) { return load(defs[id][1][spec]); });
  return module.exports;
}
load(${main});
})();
`;
}

/* -------------------------------------------------------------- render */

const site = (data, p, root, search = true) => ({ root, meta: data.meta, nav: data.nav, ...(search ? { search: data.search } : {}), page: p });

function html(data, p, body) {
  const depth = p.path.split("/").length - 1;
  const root = depth ? "../".repeat(depth) : "./";
  const title = p.kind === "home" ? "Hyperdesign docs" : `${p.title} · Hyperdesign`;
  const desc = p.description || (p.kind === "home" ? "Tokens, components, icons, patterns and a React library, documented live." : `${p.title} in the Hyperdesign design system.`);
  // The search index is one shared file (assets/search.js), not repeated in every page.
  const pageData = JSON.stringify(site(data, p, root, false)).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(plain(desc)).replace(/"/g, "&quot;")}">
<link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
<script>try{var t=localStorage.getItem("hd-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;650&family=Geist+Mono:wght@400&display=swap">
<link rel="stylesheet" href="${root}assets/tokens.css">
<link rel="stylesheet" href="${root}assets/hyperdesign.css">
<link rel="stylesheet" href="${root}assets/docs.css">
</head>
<body>
<div id="app">${body}</div>
<script type="application/json" id="hd-docs-data">${pageData}</script>
<script src="${root}assets/search.js"></script>
<script src="${root}assets/docs.js"></script>
</body>
</html>
`;
}

function build(outDir) {
  const data = siteData();
  compile();
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, "assets"), { recursive: true });
  const server = req(path.join(CACHE, "docs-src", "server.js"));
  for (const p of data.pages) {
    const depth = p.path.split("/").length - 1;
    const body = server.render(site(data, p, depth ? "../".repeat(depth) : "./"));
    const file = path.join(outDir, p.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html(data, p, body));
  }
  fs.writeFileSync(path.join(outDir, "assets", "search.js"), `window.HD_DOCS_SEARCH = ${JSON.stringify(data.search)};\n`);
  fs.writeFileSync(path.join(outDir, "assets", "docs.js"), bundle(path.join(CACHE, "docs-src", "client.js")));
  fs.copyFileSync(path.join(SKILL, "tokens", "tokens.css"), path.join(outDir, "assets", "tokens.css"));
  fs.copyFileSync(path.join(PKG, "src", "styles.css"), path.join(outDir, "assets", "hyperdesign.css"));
  fs.copyFileSync(path.join(ROOT, "docs-src", "docs.css"), path.join(outDir, "assets", "docs.css"));
  fs.copyFileSync(path.join(ROOT, "docs-src", "favicon.svg"), path.join(outDir, "assets", "favicon.svg"));
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
  // GitHub Pages serves 404.html at any depth, so its links start at the site root.
  const nf = { id: "notfound", path: "404.html", title: "Page not found", kind: "notfound" };
  fs.writeFileSync(path.join(outDir, "404.html"), html(data, nf, server.render(site(data, nf, "/Hyperdesign/")))
    .replace(/(href|src)="\.\/assets\//g, '$1="/Hyperdesign/assets/').replace('"root":"./"', '"root":"/Hyperdesign/"'));
  return data;
}

function list(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? list(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]).sort();
}

if (process.argv.includes("--check")) {
  const tmp = path.join(CACHE + "-check");
  build(tmp);
  const a = list(tmp), b = fs.existsSync(DOCS) ? list(DOCS) : [];
  const stale = [...new Set([...a, ...b])].filter((f) => !a.includes(f) || !b.includes(f) ||
    !fs.readFileSync(path.join(tmp, f)).equals(fs.readFileSync(path.join(DOCS, f))));
  fs.rmSync(tmp, { recursive: true, force: true });
  if (stale.length) { console.log("docs/ is out of date: " + stale.slice(0, 8).join(", ") + "\nrun: node tools/build_docs.mjs"); process.exit(1); }
  console.log("up to date");
} else {
  const data = build(DOCS);
  console.log(`built docs/: ${data.pages.length} pages, ${data.meta.counts.components} components, ${data.meta.counts.icons} icons, ${data.meta.counts.patterns} patterns`);
}
