// The Hyperdesign docs site, built from Hyperdesign itself. tools/build_docs.mjs renders it to docs/.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Aurora, Badge, Banner, Breadcrumbs, Button, Card, CommandPalette, Icon, IconButton, Kbd, SegmentedControl, Sidebar, Stat,
  Grain, Table, TextField, TextReveal, ThemeSwitch, ToastProvider, TopBar, useCommandK, useToast, type Column, type Command, type IconName,
} from "../packages/react/src/index.js";
import { DEMOS } from "./demos.js";

/* ------------------------------------------------------------------ data */

export interface PropRow { name: string; type: string; optional: boolean; default: string | null; description: string }
export interface DemoCode { title: string; code: string }
export interface Page {
  id: string; path: string; title: string; kind: string; group?: string; name?: string;
  description?: string; spec?: string | null; specName?: string | null; props?: PropRow[]; extends?: string | null;
  signature?: string | null; shapes?: string[]; demos?: DemoCode[]; html?: string;
  tokens?: Tokens; icons?: { groups: Record<string, string[]>; source: string };
  specOnly?: Array<{ name: string; group: string; html: string }>; pagesSpec?: Array<{ name: string; html: string }>;
}
type Tokens = Record<string, any>;
export interface Site {
  root: string;
  meta: { version: string; reactVersion: string; repo: string; patternIntro: string; iconNames: string[];
    counts: { components: number; icons: number; patterns: number; specs: number } };
  nav: Array<{ heading: string; items: Array<{ id: string; title: string; path: string }> }>;
  search: Array<{ id: string; title: string; group: string; path: string; text: string }>;
  page: Page;
}

/* --------------------------------------------------------------- helpers */

const KEYWORDS = /^(import|from|export|function|return|const|let|var|if|else|true|false|null|undefined|new|type|interface|extends|as|async|await)$/;

/** A small TSX highlighter: strings, comments, keywords, JSX tags and attributes. */
export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w.]*|\/?>)|(\b[a-zA-Z_]\w*(?==))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [t] = m;
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "t" : m[4] ? "a" : m[5] ? "n" : KEYWORDS.test(t) ? "k" : null;
    out.push(cls ? <span key={k++} className={`tok-${cls}`}>{t}</span> : t);
    last = m.index + t.length;
  }
  out.push(code.slice(last));
  return out;
}

function useCopy() {
  const toast = useToast();
  return (text: string, what = "Copied") => {
    const done = () => toast({ message: what, tone: "success", duration: 2000 });
    if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => toast({ message: "Couldn't copy; select the text instead", tone: "danger" }));
  };
}

export function Code({ code, label = "Code" }: { code: string; label?: string }) {
  const copy = useCopy();
  return (
    <div className="docs-code">
      <pre tabIndex={0} aria-label={label}><code>{highlight(code)}</code></pre>
      <Button variant="ghost" size="sm" className="docs-copy" onClick={() => copy(code)} icon={<Icon name="copy" size="sm" />}>Copy</Button>
    </div>
  );
}

const Html = ({ html, className = "docs-prose" }: { html: string; className?: string }) => <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;

function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id} className="docs-h2"><a href={`#${id}`}>{children}</a></h2>;
}

/* ----------------------------------------------------------------- shell */

const TOP = [
  { label: "Get started", id: "start", match: (p: Page) => p.group === "Start" && p.id !== "components" && p.id !== "icons" },
  { label: "Components", id: "components", match: (p: Page) => p.kind === "component" || p.id === "components" },
  { label: "Icons", id: "icons", match: (p: Page) => p.id === "icons" },
  { label: "Patterns", id: "pattern-forms", match: (p: Page) => p.group === "Patterns" },
];

function Logo() {
  return (
    <svg className="docs-logo" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6" />
      <path d="M8 7v10M16 7v10M8 12h8" />
    </svg>
  );
}

export function App({ site }: { site: Site }) {
  return (
    <ToastProvider>
      <Shell site={site} />
    </ToastProvider>
  );
}

function Shell({ site }: { site: Site }) {
  const { root, page, nav } = site;
  useEffect(() => { document.documentElement.dataset.docsReady = "true"; }, []);
  const href = (path: string) => root + path;
  const find = (id: string) => nav.flatMap((g) => g.items).find((i) => i.id === id);
  const [searchOpen, setSearchOpen] = useState(false);
  // On the useCommandK page the example owns the shortcut.
  useCommandK(() => { if (page.name !== "useCommandK") setSearchOpen(true); });
  const commands = useMemo<Command[]>(() => [
    ...site.search.map((s) => ({ id: s.id, label: s.title, group: s.group || "Pages", keywords: s.text.split(/\W+/).slice(0, 40), run: () => { location.href = href(s.path); } })),
    ...site.meta.iconNames.map((n) => ({ id: "icon-" + n, label: n, group: "Icons", keywords: ["icon"], run: () => { location.href = href("icons.html#icon-" + n); } })),
  ], [site]);
  const recent = useMemo(() => ["start", "button", "text-field", "modal", "table", "icons"].map((id) => commands.find((c) => c.id === id)!).filter(Boolean), [commands]);

  const search = (
    <button type="button" className="docs-search" onClick={() => setSearchOpen(true)} aria-label="Search the docs">
      <Icon name="search" size="sm" /><span>Search</span><Kbd>⌘K</Kbd>
    </button>
  );
  const links = TOP.map((t) => ({ label: t.label, href: href(find(t.id)?.path || "index.html"), current: t.match(page) }));

  return (
    <>
      <a className="docs-skip" href="#main">Skip to the content</a>
      <TopBar
        brand={<a className="docs-brand" href={href("index.html")}><Logo /><span>Hyperdesign</span><span className="docs-version">{site.meta.version}</span></a>}
        links={links}
        actions={<>{search}<ThemeSwitch /><IconButton variant="ghost" label="Hyperdesign on GitHub" onClick={() => { location.href = site.meta.repo; }}><Icon name="external-link" /></IconButton></>}
        menuExtras={<><Button variant="secondary" onClick={() => setSearchOpen(true)} icon={<Icon name="search" />}>Search</Button><ThemeSwitch /></>}
      />
      <div className={page.kind === "home" || page.kind === "notfound" ? "docs-full" : "docs-shell"}>
        {page.kind !== "home" && page.kind !== "notfound" && (
          <aside className="docs-side" aria-label="Docs pages">
            <Sidebar label="Docs" groups={nav.map((g) => ({ heading: g.heading, items: g.items.map((i) => ({ label: i.title, href: href(i.path), current: i.id === page.id })) }))} />
          </aside>
        )}
        <main id="main" className="docs-main" tabIndex={-1}>
          <Content site={site} />
          {page.kind !== "home" && <Pager site={site} />}
        </main>
      </div>
      <footer className="docs-footer">
        <p>Hyperdesign {site.meta.version} · React library {site.meta.reactVersion} · MIT licensed. Icon shapes from <a href="https://lucide.dev">Lucide</a> (ISC).</p>
        <p><a href={site.meta.repo}>Source on GitHub</a> · <a href={site.meta.repo + "/blob/main/CHANGELOG.md"}>Changelog</a></p>
      </footer>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} commands={commands} recent={recent} placeholder="Search components, patterns, icons…" />
    </>
  );
}

function Pager({ site }: { site: Site }) {
  const all = site.nav.flatMap((g) => g.items);
  const i = all.findIndex((x) => x.id === site.page.id);
  if (i < 0) return null;
  const prev = all[i - 1], next = all[i + 1];
  return (
    <nav className="docs-pager" aria-label="Previous and next page">
      {prev ? <a href={site.root + prev.path}><span>Previous</span>{prev.title}</a> : <span />}
      {next ? <a className="next" href={site.root + next.path}><span>Next</span>{next.title}</a> : <span />}
    </nav>
  );
}

function Content({ site }: { site: Site }) {
  const p = site.page;
  switch (p.kind) {
    case "home": return <Home site={site} />;
    case "start": return <Start site={site} />;
    case "foundations": return <Foundations site={site} />;
    case "icons": return <Icons site={site} />;
    case "components": return <ComponentIndex site={site} />;
    case "component": return <ComponentPage site={site} />;
    case "notfound": return (
      <div className="docs-notfound">
        <h1 className="docs-h1">Page not found</h1>
        <p className="docs-lead">That page isn't in the docs. Search, or start from the home page.</p>
        <Button onClick={() => { location.href = site.root + "index.html"; }}>Go to the home page</Button>
      </div>
    );
    default: return (
      <article>
        <Crumbs site={site} />
        <h1 className="docs-h1">{p.title}</h1>
        {p.group === "Patterns" && p.id === site.nav.find((g) => g.heading === "Patterns")?.items[0].id && <Html html={site.meta.patternIntro} className="docs-prose docs-lead" />}
        <Html html={p.html || ""} />
      </article>
    );
  }
}

function Crumbs({ site }: { site: Site }) {
  const p = site.page;
  const items = [{ label: "Docs", href: site.root + "index.html" }];
  if (p.kind === "component") items.push({ label: "Components", href: site.root + "components/index.html" });
  if (p.group && p.group !== "Start") items.push({ label: p.group, href: p.kind === "component" ? site.root + "components/index.html#" + p.group.toLowerCase() : "" });
  return <Breadcrumbs items={[...items.map((i) => (i.href ? i : { label: i.label })), { label: p.title }]} />;
}

/* ------------------------------------------------------------------ home */

const SHOWCASE: Array<[string, string]> = [["Button", "Variants"], ["Steps", "Animated"], ["Switch", "On and off"], ["Dock", "Smaller, swelling more"], ["AnimatedList", "A feed that fills in"], ["Typewriter", "In a headline"]];

function Home({ site }: { site: Site }) {
  const { counts } = site.meta;
  const href = (p: string) => site.root + p;
  return (
    <div className="docs-home">
      <section className="docs-hero">
        <Aurora />
        <Grain />
        <Badge tone="accent">Version {site.meta.version}</Badge>
        <TextReveal as="h1" className="docs-display" text="A design system you can read, run and ship." highlight="read, run and ship." variant="blur" />
        <p className="docs-lead">Tokens, {counts.specs} component specs, {counts.icons} icons, {counts.patterns} patterns and a React library of {counts.components} components, every one shown live below with its props and code.</p>
        <div className="docs-actions">
          <Button size="lg" onClick={() => { location.href = href("start.html"); }} icon={<Icon name="arrow-right" />}>Get started</Button>
          <Button size="lg" variant="secondary" onClick={() => { location.href = href("components/index.html"); }}>Browse components</Button>
        </div>
      </section>
      <section className="docs-stats" aria-label="What's in it">
        <Card><Stat label="React components" value={counts.components} /></Card>
        <Card><Stat label="Component specs" value={counts.specs} /></Card>
        <Card><Stat label="Icons" value={counts.icons} /></Card>
        <Card><Stat label="Patterns" value={counts.patterns} /></Card>
      </section>
      <section className="docs-showcase" aria-label="Live components">
        {SHOWCASE.map(([name, title]) => {
          const d = (DEMOS[name] || []).find((x) => x.title === title) || DEMOS[name]?.[0];
          if (!d) return null;
          const C = d.render;
          const pg = site.nav.flatMap((g) => g.items).find((i) => i.title === name || i.id === slugOf(name));
          return (
            <Card key={name} className="docs-tile">
              <div className="docs-tile-demo"><C /></div>
              <a className="docs-tile-link" href={pg ? href(pg.path) : "#"}>{name}<Icon name="arrow-right" size="sm" /></a>
            </Card>
          );
        })}
      </section>
      <section className="docs-sections">
        {[
          ["Foundations", "Colour roles for light and dark, type, space, radius, shadow and motion springs.", "foundations.html", "sliders-horizontal"],
          ["Components", "Every React component with live examples, states, props and the spec it keeps.", "components/index.html", "layout-dashboard"],
          ["Icons", "One weight at three sizes. Search them and copy the name.", "icons.html", "sparkles"],
          ["Patterns", "Forms, sign-in, search, settings, checkout and more, built from the parts.", site.nav.find((g) => g.heading === "Patterns")?.items[0].path || "", "list"],
        ].map(([t, d, p, ic]) => (
          <Card key={t} href={href(p)}>
            <Icon name={ic as IconName} size="lg" className="docs-card-icon" />
            <h2 className="docs-h3">{t}</h2>
            <p className="docs-muted">{d}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}

const slugOf = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();

/* ----------------------------------------------------------------- start */

function Start({ site }: { site: Site }) {
  const v = site.meta.reactVersion;
  return (
    <article>
      <Crumbs site={site} />
      <h1 className="docs-h1">Get started</h1>
      <p className="docs-lead">Use Hyperdesign three ways: the React library, the plain CSS tokens in any stack, or the Claude Code skill that designs with it.</p>

      <H2 id="react">React</H2>
      <p>The library isn't on npm yet, so build and pack it from the repo, then install the file in your app.</p>
      <Code label="Install" code={`git clone ${site.meta.repo}.git hyperdesign
cd hyperdesign/packages/react && npm install && npm run build && npm pack
cd ../../../your-app && npm install ../hyperdesign/packages/react/hyperdesign-react-${v}.tgz`} />
      <p>Import the tokens and the styles once, at the root of the app, then use the components.</p>
      <Code label="Use" code={`import "@hyperdesign/react/tokens.css";
import "@hyperdesign/react/styles.css";
import { Button, Icon, ToastProvider } from "@hyperdesign/react";

export function App() {
  return (
    <ToastProvider>
      <Button icon={<Icon name="printer" />}>Print labels</Button>
    </ToastProvider>
  );
}`} />
      <Banner tone="info" title="Fonts">The tokens name Geist and Geist Mono. Load them before tokens.css, for example from Google Fonts, or change <code>font</code> in tokens.json.</Banner>

      <H2 id="css">CSS only</H2>
      <p>Every component reads only CSS variables, so any stack can use the tokens. Copy <code>tokens.css</code> and style with its variables.</p>
      <Code label="CSS" code={`<link rel="stylesheet" href="tokens.css">

.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  transition: translate var(--duration-base) var(--ease-spring);
}`} />

      <H2 id="theme">Light and dark</H2>
      <p>Dark follows the system. Set <code>data-theme="light"</code> or <code>"dark"</code> on <code>html</code> to pin one, or on any element for an island. <code>ThemeSwitch</code> does this and remembers the choice.</p>

      <H2 id="icons">Icons</H2>
      <p>In React, <code>{'<Icon name="truck" />'}</code>. Anywhere else, inline <code>icons/sprite.svg</code> once and point at a symbol:</p>
      <Code label="Sprite" code={`<svg class="icon" aria-hidden="true"><use href="#i-truck"></use></svg>`} />

      <H2 id="skill">With Claude Code</H2>
      <p>The skill gives a new project its own DESIGN.md and tokens, derives a palette from one brand colour, and checks contrast. Nothing to install beyond Python 3.</p>
      <Code label="Skill" code={`/plugin marketplace add raj742133/hyperdesign
/plugin install hyperdesign@hyperdesign

python3 skills/hyperdesign/scripts/ds.py init ./my-app            # DESIGN.md + design/tokens.css
python3 skills/hyperdesign/scripts/ds.py palette --brand '#E4572E' # your colour, every role derived
python3 skills/hyperdesign/scripts/ds.py --project ./my-app contrast`} />
    </article>
  );
}

/* ----------------------------------------------------------- foundations */

function Swatches({ tokens }: { tokens: Tokens }) {
  const copy = useCopy();
  const roles = Object.keys(tokens.color.light);
  return (
    <div className="docs-swatches">
      {roles.map((r) => (
        <button key={r} type="button" className="docs-swatch" onClick={() => copy(`var(--color-${r})`, `Copied var(--color-${r})`)}>
          <span className="docs-swatch-chips">
            <span style={{ background: tokens.color.light[r] }} title={`Light ${tokens.color.light[r]}`} />
            <span style={{ background: tokens.color.dark[r] }} title={`Dark ${tokens.color.dark[r]}`} />
          </span>
          <span className="docs-swatch-name">{r}</span>
          <span className="docs-swatch-hex">{tokens.color.light[r]} · {tokens.color.dark[r]}</span>
        </button>
      ))}
    </div>
  );
}

function SpringDemo({ tokens }: { tokens: Tokens }) {
  const [on, setOn] = useState(false);
  const eases = [...Object.keys(tokens.motion.ease), ...Object.keys(tokens.motion.spring).filter((k) => !k.startsWith("_"))];
  return (
    <div className="docs-motion">
      <Button variant="secondary" onClick={() => setOn((o) => !o)} icon={<Icon name="refresh-cw" />}>Play</Button>
      {eases.map((e) => (
        <div key={e} className="docs-motion-row">
          <code>--ease-{e}</code>
          <span className="docs-motion-track"><span className="docs-motion-dot" style={{ transition: `left var(--duration-page) var(--ease-${e})`, left: on ? "calc(100% - 16px)" : "0" }} /></span>
        </div>
      ))}
    </div>
  );
}

function Foundations({ site }: { site: Site }) {
  const t = site.page.tokens!;
  const typeSteps = Object.keys(t.type).filter((k) => !k.startsWith("_"));
  return (
    <article>
      <Crumbs site={site} />
      <h1 className="docs-h1">Foundations</h1>
      <p className="docs-lead">Every value lives in <code>tokens.json</code> and reaches the page as a CSS variable. Click a colour to copy its variable.</p>
      <H2 id="colour">Colour roles</H2>
      <p className="docs-muted">Each role has a light and a dark value; the pairs that sit on each other are contrast-checked in both.</p>
      <Swatches tokens={t} />
      <div className="docs-islands">
        {(["light", "dark"] as const).map((mode) => (
          <div key={mode} data-theme={mode} className="docs-island">
            <p className="docs-island-label">{mode === "light" ? "Light" : "Dark"}</p>
            <div className="docs-island-row">
              <Button>Primary</Button><Button variant="secondary">Secondary</Button><Badge tone="success">Paid</Badge><Badge tone="warning">Due soon</Badge>
            </div>
            <Banner tone="danger" title="Card declined">Try another card or contact your bank.</Banner>
          </div>
        ))}
      </div>
      <H2 id="type">Type</H2>
      <div className="docs-type">
        {typeSteps.map((k) => (
          <div key={k} className="docs-type-row">
            <code>--text-{k}</code>
            <span style={{ fontSize: `var(--text-${k}-size)`, lineHeight: `var(--text-${k}-line)`, letterSpacing: `var(--text-${k}-tracking)`, fontFamily: `var(--font-${t.type[k].family || "sans"})`, fontWeight: `var(--weight-${t.type[k].weight || "regular"})` }}>
              Parcels out by noon
            </span>
          </div>
        ))}
      </div>
      <H2 id="space">Space</H2>
      <div className="docs-space">
        {Object.keys(t.space).map((k) => (
          <div key={k} className="docs-space-row"><code>--space-{k.replace(".", "-")}</code><span className="docs-space-bar" style={{ width: t.space[k] }} /><span className="docs-muted">{t.space[k]}</span></div>
        ))}
      </div>
      <H2 id="radius">Radius and shadow</H2>
      <div className="docs-boxes">
        {Object.keys(t.radius).map((k) => <div key={k} className="docs-box" style={{ borderRadius: `var(--radius-${k})` }}><code>--radius-{k}</code></div>)}
        {Object.keys(t.shadow.light).filter((k) => !k.startsWith("_")).map((k) => <div key={k} className="docs-box docs-box-shadow" style={{ boxShadow: `var(--shadow-${k})` }}><code>--shadow-{k}</code></div>)}
      </div>
      <H2 id="motion">Motion</H2>
      <p className="docs-muted">Durations: {Object.entries(t.motion.duration).map(([k, v]) => `${k} ${v}`).join(", ")}. Springs are sampled into CSS <code>linear()</code>, so they need no JavaScript.</p>
      <SpringDemo tokens={t} />
      <H2 id="icon-sizes">Icon sizes</H2>
      <div className="docs-island-row">
        {(["sm", "md", "lg"] as const).map((s) => <span key={s} className="docs-iconsize"><Icon name="truck" size={s} /><code>--icon-{s}</code> {t.icon.size[s]}</span>)}
      </div>
      <H2 id="rules">How they're used</H2>
      <Html html={site.page.html || ""} />
    </article>
  );
}

/* ----------------------------------------------------------------- icons */

function Icons({ site }: { site: Site }) {
  const copy = useCopy();
  const [q, setQ] = useState("");
  const [size, setSize] = useState("md");
  const groups = site.page.icons!.groups;
  const query = q.trim().toLowerCase();
  const total = Object.values(groups).flat().filter((n) => n.includes(query)).length;
  return (
    <article>
      <Crumbs site={site} />
      <h1 className="docs-h1">Icons</h1>
      <p className="docs-lead">{site.meta.counts.icons} icons, one weight at three sizes, from {site.page.icons!.source}. Click one to copy its React tag.</p>
      <div className="docs-icon-tools">
        <TextField label="Find an icon" type="search" value={q} onChange={(e) => setQ((e.target as HTMLInputElement).value)} placeholder="arrow, file, user…" />
        <SegmentedControl label="Size" value={size} onValueChange={setSize} options={[{ value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }]} />
      </div>
      <p className="docs-muted" aria-live="polite">{total === 1 ? "1 icon" : `${total} icons`}{query && ` match “${q.trim()}”`}</p>
      {Object.entries(groups).map(([g, names]) => {
        const shown = names.filter((n) => n.includes(query));
        if (!shown.length) return null;
        return (
          <section key={g} aria-label={g}>
            <h2 className="docs-h3">{g}</h2>
            <ul className="docs-icon-grid">
              {shown.map((n) => (
                <li key={n} id={`icon-${n}`}>
                  <button type="button" onClick={() => copy(`<Icon name="${n}" />`, `Copied <Icon name="${n}" />`)}>
                    <Icon name={n as IconName} size={size as "sm" | "md" | "lg"} />
                    <span>{n}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {total === 0 && <p>No icon matches. Lucide has more; <a href={site.meta.repo + "/blob/main/skills/hyperdesign/references/icons.md"}>icons.md</a> says how to add one.</p>}
      <H2 id="rules">Rules</H2>
      <Html html={site.page.html || ""} />
    </article>
  );
}

/* ------------------------------------------------------------ components */

function ComponentIndex({ site }: { site: Site }) {
  const groups = site.nav.filter((g) => !["Start", "Patterns"].includes(g.heading));
  const desc = Object.fromEntries(site.search.map((s) => [s.id, s.text]));
  return (
    <article>
      <Crumbs site={site} />
      <h1 className="docs-h1">Components</h1>
      <p className="docs-lead">{site.meta.counts.components} React components in {groups.length} groups. Each page shows them live, with their props, code and the spec they keep.</p>
      {groups.map((g) => (
        <section key={g.heading} aria-labelledby={g.heading.toLowerCase()}>
          <H2 id={g.heading.toLowerCase()}>{g.heading}</H2>
          <div className="docs-index-grid">
            {g.items.map((i) => (
              <Card key={i.id} href={site.root + i.path}>
                <h3 className="docs-h4">{i.title}</h3>
                <p className="docs-muted docs-clamp">{desc[i.id] || ""}</p>
              </Card>
            ))}
          </div>
        </section>
      ))}
      <H2 id="specs">Specs without a React component yet</H2>
      <p className="docs-muted">These are drawn in the gallery and specified for any stack; the React library doesn't ship them yet.</p>
      {site.page.specOnly!.map((s) => <Html key={s.name} html={s.html} className="docs-prose docs-spec" />)}
      <H2 id="pages">Page parts</H2>
      {site.page.pagesSpec!.map((s) => <Html key={s.name} html={s.html} className="docs-prose docs-spec" />)}
    </article>
  );
}

const PROP_COLUMNS: Column<PropRow>[] = [
  { key: "name", header: "Prop", render: (r) => <code className="docs-prop">{r.name}{r.optional ? "" : <span className="docs-req" title="Required">*</span>}</code> },
  { key: "type", header: "Type", render: (r) => <code className="docs-type-cell">{r.type}</code> },
  { key: "default", header: "Default", render: (r) => (r.default ? <code>{r.default}</code> : <span className="docs-subtle">–</span>) },
  { key: "description", header: "Description", render: (r) => r.description || <span className="docs-subtle">–</span> },
];

function ComponentPage({ site }: { site: Site }) {
  const p = site.page;
  const demos = DEMOS[p.name!] || [];
  const file = { Controls: "controls", Navigation: "navigation", Overlays: "overlays", Content: "content", Feedback: "feedback", Dates: "dates", Icons: "icon", Effects: "effects", Backgrounds: "shaders", Showcase: "showcase", Scroll: "scroll", Charts: "charts", Inputs: "inputs", Interactions: "interactions" }[p.group!] || (["Steps"].includes(p.name!) ? "steps" : "flows");
  const nativeEl = p.extends?.includes("InputLike") ? "input> or <textarea" : p.extends?.match(/HTMLAttributes<HTML(\w+)Element>/)?.[1]?.toLowerCase();
  return (
    <article>
      <Crumbs site={site} />
      <div className="docs-title-row">
        <h1 className="docs-h1">{p.title}</h1>
        <Badge>{p.group}</Badge>
      </div>
      {p.description && <p className="docs-lead">{p.description}</p>}
      <nav className="docs-toc" aria-label="On this page">
        <a href="#examples">Examples</a>{(p.props?.length || p.signature) && <a href="#props">{p.signature ? "Signature" : "Props"}</a>}{p.spec && <a href="#spec">Spec</a>}
        <a href={`${site.meta.repo}/blob/main/packages/react/src/${file}.tsx`}>Source <Icon name="external-link" size="sm" /></a>
      </nav>
      <H2 id="examples">Examples</H2>
      {demos.map((d, i) => {
        const C = d.render;
        const code = p.demos?.[i]?.code || "";
        return (
          <section key={d.title} className="docs-example" aria-label={d.title}>
            <h3 className="docs-h4">{d.title}</h3>
            <div className={"docs-preview" + (d.frame ? " docs-preview-frame" : "")}><C /></div>
            <Code code={code} label={`${p.title}: ${d.title}, code`} />
          </section>
        );
      })}
      {p.signature && (
        <>
          <H2 id="props">Signature</H2>
          <Code code={p.signature} label="Signature" />
        </>
      )}
      {!!p.props?.length && (
        <>
          <H2 id="props">Props</H2>
          <Table caption={`${p.title} props`} columns={PROP_COLUMNS} rows={p.props} rowKey={(r) => r.name} />
          {nativeEl && <p className="docs-muted">Also takes every attribute of a native <code>{`<${nativeEl}>`}</code>, such as <code>disabled</code>, <code>name</code> and <code>onClick</code>.</p>}
          {p.extends && !nativeEl && <p className="docs-muted">Also takes the props of <code>{p.extends}</code>.</p>}
          {p.shapes?.map((s) => <Code key={s} code={s} label="Type" />)}
        </>
      )}
      {p.spec && (
        <>
          <H2 id="spec">Spec</H2>
          <p className="docs-muted">From <a href={`${site.meta.repo}/blob/main/skills/hyperdesign/references/components.md`}>components.md</a>, the rules every Hyperdesign {p.specName?.toLowerCase()} keeps in any stack.</p>
          <Html html={p.spec} className="docs-prose docs-spec" />
        </>
      )}
    </article>
  );
}
