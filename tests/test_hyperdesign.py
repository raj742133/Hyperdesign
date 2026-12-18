"""hyperdesign: generated files in step, every role pair measured, credit for the DESIGN.md library."""
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DS = os.path.join(ROOT, "skills", "hyperdesign")
SCRIPT = os.path.join(DS, "scripts", "ds.py")
sys.path.insert(0, os.path.join(DS, "scripts"))
import ds  # noqa: E402


def run(*args, cwd=None):
    return subprocess.run([sys.executable, SCRIPT, *args], capture_output=True, text=True, cwd=cwd)


def read(*parts):
    with open(os.path.join(*parts), encoding="utf-8") as f:
        return f.read()


class Generated(unittest.TestCase):
    def test_tokens_css_and_design_md_are_what_the_tokens_build_to(self):
        r = run("build", "--check")
        self.assertEqual(r.returncode, 0, "run python3 skills/hyperdesign/scripts/ds.py build and commit: " + r.stdout)

    def test_both_themes_define_the_same_roles(self):
        tok = ds.load()
        self.assertEqual(list(tok["color"]["light"]), list(tok["color"]["dark"]))
        self.assertEqual(list(tok["shadow"]["light"]), list(tok["shadow"]["dark"]))

    def test_every_role_is_a_css_variable_in_light_dark_and_the_light_island(self):
        css = read(DS, "tokens", "tokens.css")
        for role in ds.load()["color"]["light"]:
            self.assertEqual(css.count("--color-%s:" % role), 4, role)  # :root, media dark, [data-theme=dark], [data-theme=light]
        self.assertIn("prefers-reduced-motion: reduce", css)
        self.assertIn("--ease-spring: linear(0,", css)

    def test_design_md_has_the_token_block_then_the_rules(self):
        doc = read(DS, "DESIGN.md")
        self.assertTrue(doc.startswith("---\nversion: alpha\nname: hyperdesign\n"))
        head = doc.split("---\n")[1]
        for key in ("colors:", "colors-dark:", "typography:", "rounded:", "spacing:", "motion:"):
            self.assertIn("\n" + key, "\n" + head, key)
        self.assertIn("## Rules", doc)


class Contrast(unittest.TestCase):
    def test_every_promised_pair_passes_in_light_and_dark(self):
        tok = ds.load()
        for theme in ("light", "dark"):
            bad = [r for r in ds.measure(tok["color"][theme]) if not r["ok"]]
            self.assertEqual(bad, [], theme)
        self.assertEqual(run("contrast").returncode, 0)

    def test_the_ratio_maths_matches_wcag(self):
        self.assertAlmostEqual(ds.ratio("#000000", "#FFFFFF"), 21.0, places=2)
        self.assertAlmostEqual(ds.ratio("#777777", "#FFFFFF"), 4.48, places=2)
        self.assertEqual(ds.over("#00000080", "#FFFFFF"), "#7F7F7F")

    def test_a_palette_from_one_brand_colour_passes(self):
        for brand in ("#E4572E", "#0F9D58", "#7C3AED", "#F5B700", "#111111", "#2B45D8"):
            r = run("palette", "--brand", brand, "--json")
            self.assertEqual(r.returncode, 0, brand + r.stdout[-300:])
            out = json.loads(r.stdout)
            self.assertEqual(out["contrast"], {"light": [], "dark": []}, brand)

    def test_springs_start_at_zero_end_at_one_and_settle(self):
        for response, damping in ((0.5, 0.85), (0.35, 0.9), (0.6, 0.6), (0.4, 1.0)):
            curve, ms = ds.spring_curve(response, damping)
            vals = [float(v) for v in curve[len("linear("):-1].split(", ")]
            self.assertEqual((vals[0], vals[-1]), (0.0, 1.0))
            self.assertTrue(100 <= ms <= 2000, ms)
        bouncy = [float(v) for v in ds.spring_curve(0.6, 0.6)[0][7:-1].split(", ")]
        self.assertGreater(max(bouncy), 1.0, "a bouncy spring overshoots")


class Library(unittest.TestCase):
    def test_the_index_is_credited_under_its_licence(self):
        notice = read(DS, "library", "NOTICE.md")
        self.assertIn("Sitepeel (sitepeel.dev)", notice)
        self.assertIn("https://sitepeel.dev", notice)
        self.assertIn("CC BY 4.0", notice)
        self.assertIn("Attribution 4.0 International", read(DS, "library", "LICENSE-CC-BY-4.0"))
        idx = json.loads(read(DS, "library", "design-md-index.json"))
        self.assertEqual(idx["license"], "CC-BY-4.0")
        self.assertEqual(idx["count"], len(idx["brands"]))
        self.assertIn("Sitepeel (sitepeel.dev)", read(DS, "references", "sources.md"))

    def test_find_and_a_saved_reference_carry_the_credit(self):
        r = run("find", "--theme", "dark", "--limit", "3")
        self.assertEqual(r.returncode, 0)
        self.assertIn("Sitepeel", r.stdout)
        with tempfile.TemporaryDirectory() as d:
            src = os.path.join(d, "in.md")
            with open(src, "w", encoding="utf-8") as f:
                f.write("---\nname: Linear\n---\n")
            out = os.path.join(d, "refs")
            self.assertEqual(run("ref", "linear.app", "--out", out, "--from", src).returncode, 0)
            saved = read(out, "linear.app.md")
            self.assertTrue(saved.startswith("<!-- Reference only"))
            self.assertIn("CC BY 4.0", saved)
            self.assertIn("name: Linear", saved)
        self.assertEqual(run("ref", "not-in-the-index.example").returncode, 1)

    def test_only_the_library_address_is_downloaded(self):
        for b in json.loads(read(DS, "library", "design-md-index.json"))["brands"]:
            self.assertTrue(b["raw"].startswith("https://raw.githubusercontent.com/Josephbadigar/design-md/"), b["host"])


class Project(unittest.TestCase):
    def test_init_then_build_and_contrast_on_the_projects_copy(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(run("init", d).returncode, 0)
            for p in ("DESIGN.md", os.path.join("design", "tokens.json"), os.path.join("design", "tokens.css")):
                self.assertTrue(os.path.isfile(os.path.join(d, p)), p)
            tj = os.path.join(d, "design", "tokens.json")
            tok = json.loads(read(tj))
            tok["color"]["light"]["text-subtle"] = "#AAAAAA"  # too light on white
            with open(tj, "w", encoding="utf-8") as f:
                json.dump(tok, f)
            self.assertEqual(run("--project", d, "build").returncode, 0)
            self.assertIn("--color-text-subtle: #AAAAAA;", read(d, "design", "tokens.css"))
            self.assertIn('text-subtle: "#AAAAAA"', read(d, "DESIGN.md"))
            bad = run("--project", d, "contrast")
            self.assertEqual(bad.returncode, 1)
            self.assertIn("FAIL text-subtle", bad.stdout)
            again = run("init", d)
            self.assertIn("kept existing", again.stdout)
        self.assertEqual(run("build", "--check").returncode, 0, "the system's own files are untouched")


class Wiring(unittest.TestCase):
    def test_gallery_uses_only_the_tokens(self):
        html = read(DS, "components", "gallery.html")
        self.assertIn('href="../tokens/tokens.css"', html)
        style = re.search(r"<style>(.*?)</style>", html, re.S).group(1)
        self.assertEqual(re.findall(r"#[0-9a-fA-F]{3,8}\b", style), [], "colours come from tokens, not hex")
        for used in set(re.findall(r"var\((--[a-z0-9_-]+)[,)]", style)):
            if used.startswith("--_"):
                continue  # a component's own setting (a ring's size, a stagger index), not a design value
            self.assertIn(used + ":", read(DS, "tokens", "tokens.css"), used)
        self.assertIn('data-theme="dark"', html)

    def test_every_component_named_in_design_md_has_a_spec(self):
        specs = read(DS, "references", "components.md").lower()
        for name in ("button", "hold-to-confirm", "input", "toggle switch", "tabs with a sliding highlight", "bottom tab bar",
                     "card", "stat with count-up", "chart card", "table", "date-range picker", "toast", "modal", "skeleton",
                     "empty state", "error state", "success receipt", "connected progress", "selection toolbar", "theme switch"):
            self.assertIn(name, specs, name)

    def test_it_installs_as_a_claude_code_plugin(self):
        plugin = json.loads(read(ROOT, ".claude-plugin", "plugin.json"))
        self.assertEqual(plugin["name"], "hyperdesign")
        market = json.loads(read(ROOT, ".claude-plugin", "marketplace.json"))
        self.assertEqual(market["plugins"][0]["source"], "./")
        self.assertIn("name: hyperdesign", read(DS, "SKILL.md").split("---")[1])

    def test_readme_pictures_are_drawn_from_the_current_tokens(self):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "readme_art.py"), "--check"], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, "run python3 tools/readme_art.py and commit: " + r.stdout)

    def test_readme_links_and_pictures_exist(self):
        readme = read(ROOT, "README.md")
        for target in re.findall(r'(?:\]\(|src="|srcset=")(?!https?:|#|mailto:)([^)"#\s]+)', readme):
            self.assertTrue(os.path.exists(os.path.join(ROOT, target)), target)
        self.assertIn("Sitepeel", readme)
        self.assertIn("CC BY 4.0", readme)

    def test_no_ui_ux_pro_max(self):
        for base, _, files in os.walk(DS):
            for name in files:
                if name.endswith((".md", ".py", ".html", ".css")):
                    text = read(base, name).lower()
                    self.assertNotIn("ui-ux-pro-max", text, name)
                    self.assertNotIn("ui ux pro max", text.replace("ui ux pro max is not used anywhere", ""), name)


class Example(unittest.TestCase):
    SITE = os.path.join(ROOT, "examples", "website")

    def test_the_sample_site_ships_the_current_tokens(self):
        self.assertEqual(read(self.SITE, "tokens.css"), read(DS, "tokens", "tokens.css"),
                         "copy skills/hyperdesign/tokens/tokens.css to examples/website/")

    def test_the_sample_site_uses_no_raw_colours(self):
        css = read(self.SITE, "site.css")
        self.assertEqual(re.findall(r"#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(", css), [])
        tokens = read(DS, "tokens", "tokens.css")
        for used in set(re.findall(r"var\((--[a-z0-9_-]+)\)", css)):
            self.assertIn(used + ":", tokens, used)
        for name in ("index.html", "app.js"):
            text = read(self.SITE, name)
            self.assertEqual(re.findall(r"(?<![&\w])#[0-9a-fA-F]{6}\b", text), [], name)

    def test_the_sample_site_loads_the_fonts_before_the_tokens(self):
        html = read(self.SITE, "index.html")
        self.assertLess(html.index("fonts.googleapis.com/css2?family=Geist"), html.index('href="tokens.css"'))

    def test_the_phone_menu_button_sits_at_the_right_edge(self):
        css = read(self.SITE, "site.css")
        block = css[css.index("@media (max-width: 860px)"):]
        block = block[:block.index("\n}\n")]
        # The links are hidden on phones, so the actions group has to push itself right.
        self.assertRegex(block, r"\.top-actions\s*\{[^}]*margin-inline-start:\s*auto")


class Expansion(unittest.TestCase):
    ADDED = ["slider", "file upload", "date picker (single date)", "top bar", "sidebar", "breadcrumbs", "pagination", "footer",
             "dropdown menu", "tooltip", "popover", "drawer", "command palette", "avatar", "accordion", "pricing card", "chip",
             "progress bar", "banner", "keyboard key", "band", "checkbox and radio"]

    def test_every_added_component_has_a_spec_and_a_gallery_drawing(self):
        specs = read(DS, "references", "components.md").lower()
        gallery = read(DS, "components", "gallery.html").lower()
        for name in self.ADDED:
            self.assertIn("**" + name + "", specs, name)
            self.assertIn(name.split(" (")[0].split()[-1], gallery, name)

    def test_patterns_and_guidance_cover_what_they_promise(self):
        patterns = read(DS, "references", "patterns.md")
        for h in ("Forms", "Sign-in", "Onboarding", "Search", "Tables", "Settings", "Empty, loading and error", "Dashboards", "Marketing"):
            self.assertIn("## " + h, patterns, h)
        guidance = read(DS, "references", "guidance.md")
        for h in ("## Writing", "## Accessibility", "## Versions"):
            self.assertIn(h, guidance)

    def test_versions_agree_and_are_in_the_changelog(self):
        version = ds.load()["version"]
        plugin = json.loads(read(ROOT, ".claude-plugin", "plugin.json"))
        self.assertEqual(plugin["version"], version)
        self.assertIn("## " + version, read(ROOT, "CHANGELOG.md"))

    def test_chart_series_and_band_text_are_measured(self):
        roles = ds.load()["color"]["light"]
        for role in ["on-primary-muted"] + ["chart-%d" % i for i in range(1, 6)]:
            self.assertIn(role, roles)
            self.assertIn(role, [p[0] for p in ds.PAIRS])


class Flows(unittest.TestCase):
    NAMES = ["animated steps", "timeline", "step flow", "onboarding checklist", "progress ring", "task flow"]

    def test_every_flow_has_a_spec_a_gallery_drawing_and_a_place_in_design_md(self):
        specs = read(DS, "references", "components.md")
        flows = specs[specs.index("## Flows"):specs.index("## Dates")].lower()
        gallery = read(DS, "components", "gallery.html").lower()
        design = read(DS, "DESIGN.md").lower()
        for name in self.NAMES:
            self.assertIn("**" + name + "**", flows, name)
            self.assertIn(name, gallery, name)
            self.assertIn(name, design, name)

    def test_flow_motion_uses_the_springs_and_has_a_reduced_motion_fallback(self):
        html = read(DS, "components", "gallery.html")
        style = re.search(r"<style>(.*?)</style>", html, re.S).group(1)
        flows = style[style.index("/* Flows"):]
        for ease in ("--ease-spring)", "--ease-spring-bouncy)", "--ease-spring-snappy)", "--motion-distance)"):
            self.assertIn(ease, flows, ease)
        self.assertIn("@media (prefers-reduced-motion: reduce)", flows)
        self.assertNotIn("infinite", flows.replace("animation: spin 0.8s linear infinite", ""), "flows never loop")
        self.assertIn('aria-live="polite"', html)


class Effects(unittest.TestCase):
    NAMES = ["text reveal", "scramble text", "gradient text", "rolling number", "word cycle", "aurora", "grid pattern",
             "spotlight", "grain", "particles", "tilt card", "spotlight card", "magnetic", "glow border", "reveal",
             "marquee", "scroll progress", "effects hero"]

    def test_every_effect_has_a_spec_a_place_in_design_md_and_a_component(self):
        specs = read(DS, "references", "components.md")
        effects = specs[specs.index("## Effects"):specs.index("## Dates")].lower()
        design = read(DS, "DESIGN.md").lower()
        for name in self.NAMES:
            self.assertIn("**" + name + "**", effects, name)
            self.assertIn(name, design, name)
        src = read(ROOT, "packages", "react", "src", "effects.tsx")
        for comp in ("TextReveal", "ScrambleText", "GradientText", "RollingNumber", "WordCycle", "Aurora", "GridPattern",
                     "Spotlight", "Grain", "Particles", "TiltCard", "SpotlightCard", "SpotlightGroup", "Magnetic",
                     "GlowBorder", "Reveal", "Marquee", "ScrollProgress", "Hero"):
            self.assertRegex(src, r"export function %s\b" % comp, comp)

    def test_effects_use_no_raw_colours_and_still_under_reduced_motion(self):
        css = read(ROOT, "packages", "react", "src", "styles.css")
        fx = css[css.index("/* Effects"):]
        self.assertNotRegex(fx, r"#[0-9a-fA-F]{3,8}\b")
        self.assertNotRegex(fx, r"rgba?\(|hsla?\(")
        reduced = fx[fx.index("@media (prefers-reduced-motion: reduce)"):]
        for cls in (".hd-fx-aurora", ".hd-fx-marquee"):
            self.assertIn(cls, reduced, cls)

    def test_waybill_uses_effects_with_a_pause_and_reduced_motion(self):
        html = read(ROOT, "examples", "website", "index.html")
        css = read(ROOT, "examples", "website", "site.css")
        js = read(ROOT, "examples", "website", "app.js")
        for cls in ("fx-aurora", "fx-grid", "fx-tilt", "data-reveal", "marquee-toggle"):
            self.assertIn(cls, html, cls)
        self.assertIn("aria-pressed", js)
        self.assertIn("prefers-reduced-motion", js)
        self.assertIn(".fx-aurora", css[css.index("/* Effects"):])

    def test_the_readme_shows_the_effects(self):
        readme = read(ROOT, "README.md")
        self.assertIn("## Effects", readme)
        self.assertIn("assets/effects-light.svg", readme)
        self.assertIn("assets/effects-dark.svg", readme)


class DataInputsAndInteractions(unittest.TestCase):
    SPECS = {
        "Charts": ["sparkline", "line chart", "donut chart", "bar list"],
        "Inputs": ["one-time code field", "tag field", "number field"],
        "Interactions": ["animated beams", "compare slider", "expanding card"],
    }
    COMPONENTS = {
        "charts.tsx": ["Sparkline", "LineChart", "DonutChart", "BarList"],
        "inputs.tsx": ["OtpField", "TagField", "NumberField"],
        "interactions.tsx": ["BeamDiagram", "BeamNode", "CompareSlider", "ExpandableCard", "WalletStack", "SuccessReceipt"],
        "dates.tsx": ["DateRangePicker"],
    }

    def test_every_new_piece_has_a_spec_and_a_component(self):
        specs = read(DS, "references", "components.md")
        order = [line[3:] for line in specs.splitlines() if line.startswith("## ")]
        for section, names in self.SPECS.items():
            start = specs.index("## " + section)
            nxt = order[order.index(section) + 1]
            body = specs[start:specs.index("## " + nxt)].lower()
            for name in names:
                self.assertIn("**" + name + "**", body, name)
        for file, comps in self.COMPONENTS.items():
            src = read(ROOT, "packages", "react", "src", file)
            for comp in comps:
                self.assertRegex(src, r"export function %s\b" % comp, comp)

    def test_charts_keep_numbers_in_words_and_the_new_css_stills_under_reduced_motion(self):
        charts = read(ROOT, "packages", "react", "src", "charts.tsx")
        self.assertIn("<table", charts)
        self.assertIn("aria-live", charts)
        css = read(ROOT, "packages", "react", "src", "styles.css")
        reduced = css[css.rindex("@media (prefers-reduced-motion: reduce)"):]
        for cls in (".hd-beam-light", ".hd-otp-caret", ".hd-xcard-panel"):
            self.assertIn(cls, reduced, cls)

    def test_ideas_from_other_libraries_are_credited_and_sound_has_guidance(self):
        sources = read(DS, "references", "sources.md")
        for lib in ("Magic UI", "Aceternity UI", "Motion Primitives", "Origin UI"):
            self.assertIn(lib, sources, lib)
        self.assertIn("no code, markup or styles were copied", sources)
        self.assertIn("## Sound and haptics", read(DS, "references", "guidance.md"))


if __name__ == "__main__":
    unittest.main()


class Icons(unittest.TestCase):
    ICONS = os.path.join(DS, "icons")

    def test_the_sprite_json_and_react_data_are_built_from_the_svgs(self):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_icons.py"), "--check"], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, "run python3 tools/build_icons.py and commit: " + r.stdout + r.stderr)

    def test_every_icon_is_a_24_grid_line_drawing_in_currentcolor(self):
        import xml.etree.ElementTree as ET
        groups = json.loads(read(self.ICONS, "groups.json"))
        names = [n for g in groups.values() for n in g] if isinstance(groups, dict) else [n for g in groups for n in g["icons"]]
        files = sorted(f[:-4] for f in os.listdir(os.path.join(self.ICONS, "svg")) if f.endswith(".svg"))
        self.assertEqual(sorted(names), files, "groups.json and svg/ must list the same icons")
        self.assertEqual(len(set(names)), len(names))
        for n in files:
            root = ET.fromstring(read(self.ICONS, "svg", n + ".svg"))
            self.assertEqual(root.get("viewBox"), "0 0 24 24", n)
            self.assertEqual(root.get("stroke"), "currentColor", n)
            self.assertEqual(root.get("fill"), "none", n)

    def test_lucide_is_credited_under_its_licence(self):
        self.assertIn("ISC", read(self.ICONS, "LICENSE-lucide"))
        self.assertIn("Lucide", read(self.ICONS, "NOTICE.md"))
        self.assertIn("Lucide", read(DS, "references", "sources.md"))

    def test_icon_sizes_are_tokens(self):
        tokens = json.loads(read(DS, "tokens", "tokens.json"))
        self.assertEqual(set(tokens["icon"]["size"]), {"sm", "md", "lg"})
        css = read(DS, "tokens", "tokens.css")
        for s in ("sm", "md", "lg"):
            self.assertIn("--icon-%s:" % s, css)
            self.assertIn("--icon-stroke-%s:" % s, css)

    def test_every_icon_the_gallery_and_waybill_use_exists(self):
        names = set(json.loads(read(self.ICONS, "icons.json"))["icons"])
        site = os.path.join(ROOT, "examples", "website")
        for path in (os.path.join(DS, "components", "gallery.html"), os.path.join(site, "index.html"), os.path.join(site, "app.js")):
            text = read(path)
            used = set(re.findall(r"#i-([a-z0-9-]+)", text)) | set(re.findall(r"icon\('([a-z0-9-]+)'", text))
            self.assertTrue(used or path.endswith("gallery.html"), path)
            self.assertFalse(used - names, "%s uses icons the set lacks: %s" % (path, sorted(used - names)))
