"""Draw the README's pictures from the tokens, so they always show the real system.

    python3 tools/readme_art.py          # rewrite assets/*.svg
    python3 tools/readme_art.py --check  # exit 1 if any picture is out of date

Standard library only. Every colour, size and curve comes from skills/hyperdesign/tokens/tokens.json.
"""
import math
import os
import sys
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "skills", "hyperdesign", "scripts"))
import ds  # noqa: E402

ASSETS = os.path.join(ROOT, "assets")
SANS = "Geist, Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
MONO = "'Geist Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"


class Pen:
    def __init__(self, c):
        self.c = c
        self.out = []

    def col(self, role):
        v = self.c[role]
        return ds.over(v, self.c["background"]) if len(v) == 9 else v

    def rect(self, x, y, w, h, fill, r=0, stroke=None, sw=1, opacity=None):
        r = min(r, h / 2.0, w / 2.0)
        s = '<rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="%s"' % (x, y, w, h, r, fill)
        if stroke:
            s += ' stroke="%s" stroke-width="%g"' % (stroke, sw)
        if opacity is not None:
            s += ' opacity="%g"' % opacity
        self.out.append(s + "/>")

    def text(self, x, y, t, size, fill, weight=400, font=SANS, anchor="start", track=0):
        self.out.append('<text x="%g" y="%g" font-family="%s" font-size="%g" font-weight="%d" fill="%s" text-anchor="%s"%s>%s</text>'
                        % (x, y, font, size, weight, fill, anchor,
                           ' letter-spacing="%g"' % track if track else "", escape(t)))

    def raw(self, s):
        self.out.append(s)

    def svg(self, w, h, title):
        head = ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" role="img" aria-label="%s">'
                '<title>%s</title>' % (w, h, w, h, escape(title), escape(title)))
        return head + '<rect width="100%%" height="100%%" rx="16" fill="%s"/>' % self.c["background"] + "".join(self.out) + "</svg>\n"


def hero(c, theme, n_pairs):
    p = Pen(c)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")
    p.text(64, 120, "DESIGN SYSTEM  ·  v1.0", 13, S, 500, MONO, track=1.5)
    p.text(60, 196, "hyperdesign", 76, T, 650, track=-3)
    p.text(64, 248, "One set of tokens and component rules that", 21, M)
    p.text(64, 278, "agents and people both build from.", 21, M)
    facts = ["%d contrast pairs, 0 below AA" % n_pairs, "24 components", "light + dark"]
    x = 64
    for f in facts:
        w = 7.8 * len(f) + 28
        p.rect(x, 318, w, 32, p.col("surface-sunken"), 999)
        p.text(x + w / 2, 339, f, 13, M, 500, MONO, "middle")
        x += w + 10

    # a real card made of the system's own components
    cx, cy, cw, ch = 660, 60, 476, 300
    p.rect(cx, cy + 10, cw, ch, "#000000", 16, opacity=0.06 if theme == "light" else 0.35)
    p.rect(cx, cy, cw, ch, p.col("surface-raised"), 16, p.col("border"))
    p.text(cx + 32, cy + 52, "Invite your team", 20, T, 650, track=-0.3)
    p.rect(cx + cw - 32 - 104, cy + 33, 104, 26, p.col("primary-tint"), 999)
    p.text(cx + cw - 32 - 52, cy + 51, "3 seats left", 12.5, p.col("primary-text"), 500, anchor="middle")
    p.text(cx + 32, cy + 94, "Email", 13, M, 500)
    fx, fy, fw, fh = cx + 32, cy + 106, cw - 64, 44
    p.rect(fx - 4, fy - 4, fw + 8, fh + 8, "none", 13, p.col("focus"), 2)
    p.rect(fx, fy, fw, fh, p.col("surface"), 10, p.col("border-strong"))
    p.text(fx + 14, fy + 28, "ada@studio.dev", 15, T)
    p.rect(fx + 14 + 118, fy + 13, 1.5, 18, T)
    ty = cy + 186
    p.rect(cx + 32, ty - 16, 44, 26, p.col("primary"), 999)
    p.raw('<circle cx="%g" cy="%g" r="10" fill="%s"/>' % (cx + 32 + 31, ty - 3, p.col("on-primary")))
    p.text(cx + 32 + 58, ty + 2, "Send a welcome note", 15, T)
    by = cy + ch - 32 - 44
    p.rect(cx + cw - 32 - 132, by, 132, 44, p.col("primary"), 10)
    p.text(cx + cw - 32 - 66, by + 28, "Send invite", 15, p.col("on-primary"), 500, anchor="middle")
    p.rect(cx + cw - 32 - 132 - 12 - 96, by, 96, 44, p.col("surface"), 10, p.col("border-strong"))
    p.text(cx + cw - 32 - 132 - 12 - 48, by + 28, "Cancel", 15, T, 500, anchor="middle")
    p.text(cx + 32, by + 28, "Press Enter to send", 13, S)
    return p.svg(1200, 420, "hyperdesign: a card built from the system's own components, %s theme" % theme)


GROUPS = [
    ("Surfaces", ["background", "surface", "surface-sunken", "surface-raised", "border", "border-strong"]),
    ("Text", ["text", "text-muted", "text-subtle", "primary-text", "success-text", "danger-text"]),
    ("Brand", ["primary", "primary-hover", "primary-pressed", "primary-tint", "accent", "focus"]),
    ("Status", ["success", "warning", "danger", "info", "success-tint", "danger-tint"]),
]
TEXT_ROLES = {"text", "text-muted", "text-subtle", "primary-text", "success-text", "danger-text"}


def palette(c, theme):
    p = Pen(c)
    T, S = p.col("text"), p.col("text-subtle")
    w, gap, x0, y = 172, 12, 48, 40
    for name, roles in GROUPS:
        p.text(x0, y + 18, name.upper(), 12, S, 500, MONO, track=1.2)
        y += 34
        for i, role in enumerate(roles):
            x = x0 + i * (w + gap)
            p.rect(x, y, w, 64, p.col(role), 10, p.col("border"))
            p.text(x, y + 86, role, 13.5, T, 500)
            note = c[role].upper()
            if role in TEXT_ROLES:
                note += "  %.1f:1" % ds.ratio(c[role], c["background"])
            p.text(x, y + 104, note, 12, S, 400, MONO)
        y += 128
    return p.svg(1200, y + 8, "hyperdesign colour roles, %s theme, with contrast against the page" % theme)


def px(size):
    last = size.replace(")", "").split(",")[-1].strip()
    return float(last[:-3]) * 16 if last.endswith("rem") else float(last[:-2])


def em(v):
    v = str(v).strip()
    return float(v[:-2]) if v.endswith("em") else float(v or 0)


def type_scale(c, theme, tok):
    p = Pen(c)
    T, S = p.col("text"), p.col("text-subtle")
    y = 32
    for step, spec in tok["type"].items():
        if step.startswith("_"):
            continue
        size = px(spec["size"])
        shown = min(size, 60)
        y += max(shown * 1.15 + 18, 46)
        p.text(48, y - shown * 0.18, step, 12.5, S, 500, MONO)
        p.text(48, y - shown * 0.18 + 17, "%gpx" % round(size, 1), 12, S, 400, MONO)
        p.text(170, y, "Design is how it works", shown, T, tok["weight"][spec.get("weight", "regular")],
               MONO if spec.get("family") == "mono" else SANS, track=round(shown * em(spec.get("tracking", "0")), 2))
    return p.svg(1200, int(y + 32), "hyperdesign type scale, 1.25 ratio, %s theme" % theme)


def spring_x(response, damping, t):
    w0 = 2 * math.pi / response
    if damping < 1:
        wd = w0 * math.sqrt(1 - damping * damping)
        return 1 - math.exp(-damping * w0 * t) * (math.cos(wd * t) + damping * w0 / wd * math.sin(wd * t))
    return 1 - math.exp(-w0 * t) * (1 + w0 * t)


def motion(c, theme, tok):
    p = Pen(c)
    T, S, B = p.col("text"), p.col("text-subtle"), p.col("border")
    x0, y0, W, H, span = 64, 56, 720, 220, 0.9
    for v in (0, 0.5, 1):
        yy = y0 + H - v * H / 1.2
        p.raw('<line x1="%g" y1="%g" x2="%g" y2="%g" stroke="%s" stroke-width="1"%s/>'
              % (x0, yy, x0 + W, yy, B, ' stroke-dasharray="4 4"' if v == 1 else ""))
        p.text(x0 - 12, yy + 4, "%g" % v, 11, S, 400, MONO, "end")
    for ms in range(0, 901, 300):
        p.text(x0 + W * ms / 900.0, y0 + H + 22, "%dms" % ms, 11, S, 400, MONO, "middle")
    colors = [p.col("primary"), p.col("info"), p.col("danger")]
    ly = y0 + 20
    for (name, sp), colr in zip([(k, v) for k, v in tok["motion"]["spring"].items() if not k.startswith("_")], colors):
        pts = []
        for i in range(181):
            t = span * i / 180
            pts.append("%.1f,%.1f" % (x0 + W * i / 180, y0 + H - spring_x(sp["response"], sp["damping"], t) * H / 1.2))
        p.raw('<polyline points="%s" fill="none" stroke="%s" stroke-width="2.5" stroke-linejoin="round"/>' % (" ".join(pts), colr))
        _, settle = ds.spring_curve(sp["response"], sp["damping"])
        p.rect(840, ly - 10, 20, 4, colr, 2)
        p.text(872, ly - 3, "--ease-" + name, 14, T, 500, MONO)
        p.text(872, ly + 17, "response %g, damping %g, settles in %dms" % (sp["response"], sp["damping"], settle), 12, S)
        ly += 62
    p.text(840, ly + 4, "Reduced motion: springs fall back", 12, S)
    p.text(840, ly + 22, "to the standard ease, no distance.", 12, S)
    return p.svg(1200, 320, "hyperdesign spring curves, %s theme" % theme)


def render():
    tok = ds.load()
    n = len(ds.measure(tok["color"]["light"]))
    files = {}
    for theme in ("light", "dark"):
        c = tok["color"][theme]
        files["hero-%s.svg" % theme] = hero(c, theme, n)
        files["palette-%s.svg" % theme] = palette(c, theme)
        files["type-%s.svg" % theme] = type_scale(c, theme, tok)
        files["motion-%s.svg" % theme] = motion(c, theme, tok)
    return files


def main(argv):
    files = render()
    stale = []
    os.makedirs(ASSETS, exist_ok=True)
    for name, body in files.items():
        path = os.path.join(ASSETS, name)
        old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
        if old != body:
            stale.append(name)
            if "--check" not in argv:
                with open(path, "w", encoding="utf-8") as f:
                    f.write(body)
    if "--check" in argv:
        print("out of date: " + ", ".join(stale) if stale else "up to date")
        return 1 if stale else 0
    print("wrote " + ", ".join(stale) if stale else "nothing to change")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
