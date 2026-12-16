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


def invite_card(c, theme):
    """The invite card, drawn at the origin, in one theme's colours. Returns SVG markup."""
    p = Pen(c)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")
    cw, ch = 460, 316
    p.rect(0, 14, cw, ch, "#000000", 18, opacity=0.10 if theme == "light" else 0.45)
    p.rect(0, 0, cw, ch, p.col("surface-raised"), 18, p.col("border"))
    p.text(32, 54, "Invite your team", 21, T, 650, track=-0.3)
    p.rect(cw - 32 - 108, 34, 108, 28, p.col("primary-tint"), 999)
    p.text(cw - 32 - 54, 53, "3 seats left", 13, p.col("primary-text"), 500, anchor="middle")
    p.text(32, 98, "Email", 13, M, 500)
    fx, fy, fw, fh = 32, 110, cw - 64, 46
    p.rect(fx - 4, fy - 4, fw + 8, fh + 8, "none", 13, p.col("focus"), 2)
    p.rect(fx, fy, fw, fh, p.col("surface"), 10, p.col("border-strong"))
    p.text(fx + 14, fy + 29, "ada@studio.dev", 15.5, T)
    p.rect(fx + 14 + 122, fy + 13, 1.5, 20, T)
    ty = 196
    p.rect(32, ty - 16, 46, 28, p.col("primary"), 999)
    p.raw('<circle cx="%g" cy="%g" r="11" fill="%s"/>' % (32 + 32, ty - 2, p.col("on-primary")))
    p.text(32 + 62, ty + 3, "Send a welcome note", 15.5, T)
    by = ch - 32 - 46
    p.rect(cw - 32 - 138, by, 138, 46, p.col("primary"), 10)
    p.text(cw - 32 - 69, by + 29, "Send invite", 15.5, p.col("on-primary"), 500, anchor="middle")
    p.rect(cw - 32 - 138 - 12 - 100, by, 100, 46, p.col("surface"), 10, p.col("border-strong"))
    p.text(cw - 32 - 138 - 12 - 50, by + 29, "Cancel", 15.5, T, 500, anchor="middle")
    p.text(32, by + 29, "Enter to send", 13, S)
    return "".join(p.out)


def hero(c, theme, n_pairs, tok):
    p = Pen(c)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")
    p.text(64, 132, "A DESIGN SYSTEM FOR AGENTS AND PEOPLE", 13, S, 500, MONO, track=1.6)
    p.text(58, 226, "hyperdesign", 92, T, 650, track=-4)
    p.text(64, 286, "One file of tokens. Every component,", 23, M)
    p.text(64, 318, "every state, light and dark, measured.", 23, M)
    facts = ["%d pairs pass AA" % n_pairs, "50 components", "spring motion"]
    x = 64
    for f in facts:
        w = 8.4 * len(f) + 32
        p.rect(x, 360, w, 34, p.col("surface-sunken"), 999)
        p.text(x + w / 2, 382, f, 13.5, M, 500, MONO, "middle")
        x += w + 10
    p.text(64, 452, "Same roles, two themes  →", 13, S, 500, MONO)
    # the same card in both themes, so the picture shows the system, not a mock-up of one screen
    p.raw('<g transform="translate(700 70) rotate(-4)">%s</g>' % invite_card(tok["color"]["light"], "light"))
    p.raw('<g transform="translate(770 250) rotate(3)">%s</g>' % invite_card(tok["color"]["dark"], "dark"))
    return p.svg(1280, 640, "hyperdesign: the same invite card built from the system, in its light and dark themes")


def components(c, theme):
    p = Pen(c)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")

    def label(x, y, t):
        p.text(x, y, t.upper(), 12, S, 500, MONO, track=1.3)

    def button(x, y, w, kind, text, state="default"):
        fills = {"primary": ("primary", "on-primary", None), "secondary": ("surface", "text", "border-strong"),
                 "ghost": (None, "text", None), "danger": ("danger", "on-danger", None)}
        fill, fg, stroke = fills[kind]
        if kind == "primary" and state in ("hover", "pressed"):
            fill = "primary-" + state
        op = 0.4 if state == "disabled" else None
        p.rect(x, y, w, 44, p.col(fill) if fill else "none", 10, p.col(stroke) if stroke else None, 1, op)
        if state == "loading":
            cx, cy = x + w / 2 - 34, y + 22
            p.raw('<circle cx="%g" cy="%g" r="8" fill="none" stroke="%s" stroke-opacity="0.35" stroke-width="2.5"/>' % (cx, cy, p.col(fg)))
            p.raw('<path d="M %g %g A 8 8 0 0 1 %g %g" fill="none" stroke="%s" stroke-width="2.5" stroke-linecap="round"/>' % (cx, cy - 8, cx + 8, cy, p.col(fg)))
            p.text(x + w / 2 + 10, y + 28, text, 15, p.col(fg), 500, anchor="middle", )
        else:
            g = '<g opacity="0.4">' if op else ""
            if g:
                p.raw(g)
            p.text(x + w / 2, y + 28, text, 15, p.col(fg), 500, anchor="middle")
            if g:
                p.raw("</g>")

    def caption(x, y, t):
        p.text(x, y, t, 12, S, 400, MONO)

    L, R = 56, 680
    # Buttons
    y = 64
    label(L, y, "Buttons")
    bx = L
    for kind, text, w in (("primary", "Save", 96), ("secondary", "Cancel", 104), ("ghost", "Skip", 80), ("danger", "Delete", 104)):
        button(bx, y + 18, w, kind, text)
        bx += w + 12
    bx = L
    for state, w, text in (("hover", 96, "Save"), ("pressed", 96, "Save"), ("disabled", 96, "Save"), ("loading", 132, "Saving")):
        button(bx, y + 86, w, "primary", text, state)
        caption(bx, y + 148, state)
        bx += w + 12
    # Inputs
    y = 260
    label(L, y, "Inputs")
    iw = 268
    for i, (state, value, msg) in enumerate((("default", "Search projects", None), ("focus", "Hyperdesign", None))):
        x = L + i * (iw + 24)
        if state == "focus":
            p.rect(x - 4, y + 14, iw + 8, 52, "none", 13, p.col("focus"), 2)
        p.rect(x, y + 18, iw, 44, p.col("surface"), 10, p.col("border-strong"))
        p.text(x + 14, y + 45, value, 15, S if state == "default" else T)
        caption(x, y + 84, state)
    x = L
    p.rect(x, y + 104, iw, 44, p.col("surface"), 10, p.col("danger"), 1.5)
    p.text(x + 14, y + 131, "ada@studio", 15, T)
    p.text(x, y + 168, "Add the part after the dot, like .dev", 13, p.col("danger-text"))
    x = L + iw + 24
    p.raw('<g opacity="0.45">')
    p.rect(x, y + 104, iw, 44, p.col("surface-sunken"), 10, p.col("border"))
    p.text(x + 14, y + 131, "Locked by admin", 15, S)
    p.raw("</g>")
    caption(x, y + 168, "disabled")
    # Selection
    y = 470
    label(L, y, "Selection")
    sx = L
    for on in (True, False):
        p.rect(sx, y + 22, 46, 28, p.col("primary") if on else p.col("border-strong"), 999)
        p.raw('<circle cx="%g" cy="%g" r="11" fill="%s"/>' % (sx + (32 if on else 14), y + 36, p.col("on-primary") if on else p.col("surface")))
        sx += 70
    for on in (True, False):
        p.rect(sx, y + 26, 20, 20, p.col("primary") if on else p.col("surface"), 6, None if on else p.col("border-strong"), 1.5)
        if on:
            p.raw('<path d="M %g %g l 4.5 4.5 l 8 -9" fill="none" stroke="%s" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' % (sx + 4.5, sy := y + 36.5, p.col("on-primary")))
        sx += 40
    for on in (True, False):
        p.raw('<circle cx="%g" cy="%g" r="10" fill="%s" stroke="%s" stroke-width="%g"/>' % (sx + 10, y + 36, p.col("surface"), p.col("primary") if on else p.col("border-strong"), 6 if on else 1.5))
        sx += 40
    caption(L, y + 80, "toggle, checkbox and radio: 44px hit area each")
    # Segmented control and tabs
    y = 64
    label(R, y, "Navigation")
    p.rect(R, y + 18, 300, 40, p.col("surface-sunken"), 10)
    p.rect(R + 102, y + 22, 96, 32, p.col("surface-raised"), 8, p.col("border"))
    for i, t in enumerate(("Day", "Week", "Month")):
        p.text(R + 50 + i * 100, y + 43, t, 14, T if i == 1 else M, 500, anchor="middle")
    tx = R
    for i, t in enumerate(("Overview", "Activity", "Settings")):
        w = 9 * len(t) + 24
        p.text(tx + w / 2, y + 104, t, 15, T if i == 0 else M, 500 if i == 0 else 400, anchor="middle")
        if i == 0:
            p.rect(tx + 8, y + 118, w - 16, 2.5, p.col("primary"), 2)
        tx += w + 8
    p.rect(R, y + 121, 520, 1, p.col("border"))
    # Status
    y = 260
    label(R, y, "Status")
    bx = R
    for t, bg, fg in (("Draft", "surface-sunken", "text-muted"), ("New", "primary-tint", "primary-text"),
                      ("Paid", "success-tint", "success-text"), ("Due soon", "warning-tint", "warning-text"),
                      ("Failed", "danger-tint", "danger-text")):
        w = 7.6 * len(t) + 26
        p.rect(bx, y + 20, w, 26, p.col(bg), 999)
        p.text(bx + w / 2, y + 38, t, 13, p.col(fg), 500, anchor="middle")
        bx += w + 8
    p.rect(R, y + 66, 420, 56, p.col("surface-raised"), 12, p.col("border"))
    p.raw('<circle cx="%g" cy="%g" r="11" fill="%s"/>' % (R + 30, y + 94, p.col("success")))
    p.raw('<path d="M %g %g l 3.5 3.5 l 6.5 -7" fill="none" stroke="%s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' % (R + 25, y + 94, p.col("on-success")))
    p.text(R + 52, y + 99, "Invite sent to ada@studio.dev", 15, T)
    p.text(R + 400, y + 99, "Undo", 14, p.col("primary-text"), 500, anchor="end")
    # Steps
    sy = y + 160
    for i, (t, st) in enumerate((("Account", "done"), ("Team", "current"), ("Billing", "todo"))):
        cx = R + 14 + i * 170
        if i < 2:
            p.rect(cx + 14, sy - 1, 142, 2, p.col("primary") if st == "done" else p.col("border-strong"), 1)
        fill = p.col("primary") if st != "todo" else p.col("surface")
        p.raw('<circle cx="%g" cy="%g" r="13" fill="%s" stroke="%s" stroke-width="1.5"/>' % (cx, sy, fill, p.col("primary") if st != "todo" else p.col("border-strong")))
        mark = "✓" if st == "done" else str(i + 1)
        p.text(cx, sy + 5, mark, 13, p.col("on-primary") if st != "todo" else M, 650, anchor="middle")
        p.text(cx, sy + 34, t, 13.5, T if st == "current" else M, 500 if st == "current" else 400, anchor="middle")
    # Data
    y = 500
    label(R, y, "Data and loading")
    p.rect(R, y + 18, 250, 128, p.col("surface-raised"), 14, p.col("border"))
    p.text(R + 20, y + 48, "Weekly signups", 13, M, 500)
    p.text(R + 20, y + 86, "1,284", 30, T, 650, track=-0.8)
    p.rect(R + 112, y + 66, 58, 24, p.col("success-tint"), 999)
    p.text(R + 141, y + 83, "+8.2%", 12.5, p.col("success-text"), 500, anchor="middle")
    pts = [0.55, 0.5, 0.62, 0.58, 0.7, 0.66, 0.8, 0.76, 0.9]
    path = " ".join("%.1f,%.1f" % (R + 20 + i * 26.25, y + 132 - v * 30) for i, v in enumerate(pts))
    p.raw('<polyline points="%s" fill="none" stroke="%s" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' % (path, p.col("primary")))
    kx = R + 270
    p.rect(kx, y + 18, 250, 128, p.col("surface-raised"), 14, p.col("border"))
    for i, w in enumerate((120, 200, 170, 90)):
        p.rect(kx + 20, y + 40 + i * 24, w, 12, p.col("skeleton"), 6)
    caption(R, y + 172, "sample figures; skeleton takes the content's shape")
    return p.svg(1280, 700, "hyperdesign components in their states, %s theme" % theme)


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
        files["hero-%s.svg" % theme] = hero(c, theme, n, tok)
        files["components-%s.svg" % theme] = components(c, theme)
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
