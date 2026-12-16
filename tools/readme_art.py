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


# ---------------------------------------------------------------------------- Animated flows
# One SVG with CSS keyframes, which GitHub plays inside <img>. The README loops it to show the motion;
# in the product, flows animate only when their state changes. Under reduced motion it freezes on the
# finished state.

class Anim:
    def __init__(self, period, tok):
        self.period = period
        self.rules = []
        self.n = 0
        sp = {k: v for k, v in tok["motion"]["spring"].items() if not k.startswith("_")}
        self.ease = dict(tok["motion"]["ease"])
        self.ms = {}
        for name, s in sp.items():
            self.ease[name], self.ms[name] = ds.spring_curve(s["response"], s["damping"])
        self.ms.update({k: int(v[:-2]) for k, v in tok["motion"]["duration"].items()})

    def pct(self, ms):
        return 100.0 * ms / (self.period * 1000)

    def frames(self, frames):
        """frames: (percent, css, easing for the segment that starts here or None). Returns the class name."""
        self.n += 1
        name = "k%d" % self.n
        frames = sorted(((min(100.0, max(0.0, pc)), css, e) for pc, css, e in frames), key=lambda f: f[0])
        body = "".join("%s%%{%s%s}" % (("%.2f" % pc).rstrip("0").rstrip("."), css, ";animation-timing-function:" + e if e else "")
                       for pc, css, e in frames)
        self.rules.append("@keyframes %s{%s}.%s{animation:%s %gs linear infinite both}" % (name, body, name, name, self.period))
        return name

    def track(self, on, off, spans, ease="out", ms="base", off_ease="in", off_ms="fast"):
        """A two-state property: `on` during each (start, end) percent span, `off` otherwise."""
        first = on if spans and spans[0][0] == 0 else off
        fr = [(0, first, None)]
        for s, e in spans:
            if s > 0:
                fr += [(s, off, self.ease[ease]), (s + self.pct(self.ms[ms]), on, None)]
            if e < 100:
                fr += [(e, on, self.ease[off_ease]), (e + self.pct(self.ms[off_ms]), off, None)]
        fr.append((100, on if spans and spans[-1][1] >= 100 else off, None))
        return self.frames(fr)

    def style(self):
        frozen = self.period * 0.88
        return ("<style>.a{transform-box:fill-box}.spin{animation:spin .8s linear infinite;transform-origin:center}"
                "@keyframes spin{to{transform:rotate(360deg)}}%s"
                "@media (prefers-reduced-motion: reduce){[class*='k']{animation-play-state:paused!important;animation-delay:-%gs!important}"
                ".spin{animation:none}}</style>" % ("".join(self.rules), frozen))


CHECK = "M -5 0.5 L -1.5 4 L 5.5 -4"


def flows(c, theme, tok):
    p = Pen(c)
    A = Anim(7, tok)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")
    P, ON, SURF, BS, B = p.col("primary"), p.col("on-primary"), p.col("surface"), p.col("border-strong"), p.col("border")
    RESET = 94

    def g(cls, inner, origin="center", attrs=""):
        return '<g class="a %s" style="transform-origin:%s"%s>%s</g>' % (cls, origin, attrs, inner)

    def check(x, y, color, cls, scale=1.0):
        return ('<g transform="translate(%g %g) scale(%g)"><path class="%s" d="%s" pathLength="1" fill="none" stroke="%s" stroke-width="%g" '
                'stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1"/></g>' % (x, y, scale, cls, CHECK, color, 2.6 / scale))

    def draw_on(at):
        return A.track("stroke-dashoffset:0", "stroke-dashoffset:1", [(at + A.pct(60), RESET)], "out", "base")

    def card(x, y, title, sub):
        p.rect(x, y, 384, 318, p.col("surface"), 16, p.col("border"))
        p.text(x + 24, y + 34, title, 16, T, 650)
        p.text(x + 24, y + 54, sub, 12, S, 400, MONO)

    p.text(48, 58, "FLOWS, NEW IN 1.2.0", 12.5, S, 500, MONO, track=1.4)
    p.text(48, 96, "Six components that move when their state changes", 28, T, 650, track=-0.6)
    p.text(48, 124, "The line fills with the spring, the check draws in, nothing loops in the product. Reduced motion freezes this on the end.", 14, M)

    cols, rows = (48, 448, 848), (150, 492)

    # 1. Animated steps
    x, y = cols[0], rows[0]
    card(x, y, "Animated steps", "<Steps orientation=\"vertical\">")
    names = ["Orders come in", "Rates are picked", "Labels print", "Customers follow along"]
    done_at = {1: 14, 2: 42}
    ox, oy = x + 38, y + 96
    for i, name in enumerate(names):
        cy = oy + i * 56
        if i < 3:
            p.rect(ox - 1, cy + 18, 2, 20, BS, 1)
            if i == 0:
                p.rect(ox - 1, cy + 18, 2, 20, P, 1)
            else:
                cls = A.track("transform:scaleY(1)", "transform:scaleY(0)", [(done_at[i] + A.pct(40), RESET)], "spring", "spring")
                p.raw(g(cls, '<rect x="%g" y="%g" width="2" height="20" rx="1" fill="%s"/>' % (ox - 1, cy + 18, P), "top"))
        cur = {0: [], 1: [(0, done_at[1]), (RESET + 2, 100)], 2: [(done_at[1], done_at[2])], 3: [(done_at[2], RESET)]}[i]
        if cur:
            cls = A.track("opacity:1;transform:scale(1)", "opacity:0;transform:scale(.6)", cur, "spring-bouncy", "spring-bouncy")
            p.raw(g(cls, '<circle cx="%g" cy="%g" r="19" fill="none" stroke="%s" stroke-width="2"/>' % (ox, cy, p.col("focus"))))
        p.raw('<circle cx="%g" cy="%g" r="13" fill="%s" stroke="%s" stroke-width="2"/>' % (ox, cy, SURF, BS))
        if i == 0:
            p.raw('<circle cx="%g" cy="%g" r="14" fill="%s"/>' % (ox, cy, P))
            p.raw(check(ox, cy, ON, "", 0.95))
            p.text(ox + 30, cy + 6, name, 16, T, 500)
            continue
        if i in done_at:
            cls = A.track("opacity:1", "opacity:0", [(done_at[i], RESET)])
            p.raw(g(cls, '<circle cx="%g" cy="%g" r="14" fill="%s"/>' % (ox, cy, P)))
            num = A.track("opacity:0", "opacity:1", [(done_at[i], RESET)], "out", "fast")
            p.raw(g(num, '<text x="%g" y="%g" font-family="%s" font-size="12" font-weight="650" fill="%s" text-anchor="middle">%d</text>' % (ox, cy + 4, SANS, M, i + 1)))
            p.raw(check(ox, cy, ON, draw_on(done_at[i]), 0.95))
        else:
            p.text(ox, cy + 4, str(i + 1), 12, M, 650, anchor="middle")
        lit = [(0, 100)] if i == 1 else [(done_at.get(i - 1, 0), RESET)]
        dim = A.track("fill:%s" % T, "fill:%s" % S, lit)
        p.raw('<text class="%s" x="%g" y="%g" font-family="%s" font-size="16" font-weight="500" fill="%s">%s</text>' % (dim, ox + 30, cy + 6, SANS, S, name))

    # 2. Timeline
    x, y = cols[1], rows[0]
    card(x, y, "Timeline", "<Timeline events={…}>")
    events = [("Delivered", "Expected today by 18:00", "Today, 13:48"), ("Out for delivery", "Today, 09:12", None),
              ("At the local depot", "Today, 05:40", None), ("Picked up", "15 Dec, 16:05", None)]
    ox, oy, ARRIVE = x + 34, y + 94, 40
    for i, (title, when, later) in enumerate(events):
        cy = oy + i * 54
        rise = A.frames([(0, "opacity:0;transform:translateY(8px)", A.ease["out"]), (A.pct(A.ms["slow"]) + 1 + i * 1.2, "opacity:0;transform:translateY(8px)", A.ease["out"]),
                         (A.pct(A.ms["slow"]) * 2 + 1 + i * 1.2, "opacity:1;transform:translateY(0)", None), (RESET, "opacity:1;transform:translateY(0)", A.ease["in"]),
                         (RESET + 3, "opacity:0;transform:translateY(8px)", None), (100, "opacity:0;transform:translateY(8px)", None)])
        inner = []
        if i < 3:
            inner.append('<rect x="%g" y="%g" width="2" height="34" rx="1" fill="%s"/>' % (ox - 1, cy + 10, B))
        if i == 0:
            inner.append('<circle cx="%g" cy="%g" r="5" fill="%s" stroke="%s" stroke-width="2"/>' % (ox, cy, SURF, BS))
            fill = A.track("opacity:1", "opacity:0", [(ARRIVE, RESET)], "out", "base")
            inner.append(g(fill, '<circle cx="%g" cy="%g" r="6" fill="%s"/>' % (ox, cy, P)))
            pulse = A.frames([(0, "opacity:0;transform:scale(1)", None), (ARRIVE, "opacity:.7;transform:scale(1)", A.ease["out"]),
                              (ARRIVE + A.pct(A.ms["page"]) * 1.6, "opacity:0;transform:scale(2.4)", None), (100, "opacity:0;transform:scale(2.4)", None)])
            inner.append(g(pulse, '<circle cx="%g" cy="%g" r="6" fill="%s"/>' % (ox, cy, P)))
            t_old = A.track("fill:%s" % S, "fill:%s" % T, [(0, ARRIVE), (RESET + 2, 100)])
            inner.append('<text class="%s" x="%g" y="%g" font-family="%s" font-size="15" font-weight="500" fill="%s">%s</text>' % (t_old, ox + 22, cy + 5, SANS, S, escape(title)))
            a = A.track("opacity:1", "opacity:0", [(0, ARRIVE), (RESET + 2, 100)])
            b = A.track("opacity:1", "opacity:0", [(ARRIVE, RESET)], "spring-snappy", "spring-snappy")
            inner.append(g(a, '<text x="%g" y="%g" font-family="%s" font-size="12" fill="%s">%s</text>' % (ox + 22, cy + 24, SANS, S, escape(when))))
            inner.append(g(b, '<text x="%g" y="%g" font-family="%s" font-size="12" fill="%s">%s</text>' % (ox + 22, cy + 24, SANS, M, escape(later)), "left"))
        else:
            inner.append('<circle cx="%g" cy="%g" r="6" fill="%s"/>' % (ox, cy, BS))
            if i == 1:
                was = A.track("opacity:1", "opacity:0", [(0, ARRIVE), (RESET + 2, 100)])
                inner.append(g(was, '<circle cx="%g" cy="%g" r="6" fill="%s"/>' % (ox, cy, P)))
            inner.append('<text x="%g" y="%g" font-family="%s" font-size="15" font-weight="500" fill="%s">%s</text>' % (ox + 22, cy + 5, SANS, T, escape(title)))
            inner.append('<text x="%g" y="%g" font-family="%s" font-size="12" fill="%s">%s</text>' % (ox + 22, cy + 24, SANS, M, escape(when)))
        p.raw(g(rise, "".join(inner)))

    # 3. Step flow
    x, y = cols[2], rows[0]
    card(x, y, "Step flow", "<StepFlow steps={…} finishLabel>")
    labels = ["Shop", "Carriers", "Labels"]
    TURN = (34, 64)
    sx = [x + 70, x + 192, x + 314]
    sy = y + 92
    for i in range(3):
        if i < 2:
            p.rect(sx[i] + 15, sy - 1, sx[i + 1] - sx[i] - 30, 2, BS, 1)
            cls = A.track("transform:scaleX(1)", "transform:scaleX(0)", [(TURN[i] + A.pct(40), RESET)], "spring", "spring")
            p.raw(g(cls, '<rect x="%g" y="%g" width="%g" height="2" rx="1" fill="%s"/>' % (sx[i] + 15, sy - 1, sx[i + 1] - sx[i] - 30, P), "left"))
        cur = [[(0, TURN[0]), (RESET + 2, 100)], [(TURN[0], TURN[1])], [(TURN[1], RESET)]][i]
        cls = A.track("opacity:1;transform:scale(1)", "opacity:0;transform:scale(.6)", cur, "spring-bouncy", "spring-bouncy")
        p.raw(g(cls, '<circle cx="%g" cy="%g" r="16" fill="none" stroke="%s" stroke-width="2"/>' % (sx[i], sy, p.col("focus"))))
        p.raw('<circle cx="%g" cy="%g" r="11" fill="%s" stroke="%s" stroke-width="2"/>' % (sx[i], sy, SURF, BS))
        p.text(sx[i], sy + 4, str(i + 1), 11, M, 650, anchor="middle")
        if i < 2:
            cls = A.track("opacity:1", "opacity:0", [(TURN[i], RESET)])
            p.raw(g(cls, '<circle cx="%g" cy="%g" r="12" fill="%s"/>' % (sx[i], sy, P)))
            p.raw(check(sx[i], sy, ON, draw_on(TURN[i]), 0.8))
        p.text(sx[i], sy + 32, labels[i], 12, M, 500, anchor="middle")
    panels = [("Connect your shop", "Orders start coming in once it's connected."),
              ("Pick your carriers", "You can add more later in Settings."),
              ("Choose a label size", "4 by 6 inches fits most printers.")]
    spans = [(0, TURN[0]), (TURN[0], TURN[1]), (TURN[1], RESET)]
    px0, py0 = x + 24, y + 160
    for i, (h, d) in enumerate(panels):
        s, e = spans[i]
        IN, OUT, GONE = "opacity:1;transform:translateX(0)", "opacity:0;transform:translateX(-24px)", "opacity:0;transform:translateX(24px)"
        fr = [(0, IN if s == 0 else GONE, None)]
        if s > 0:
            fr += [(s, GONE, A.ease["out"]), (s + A.pct(A.ms["slow"]), IN, None)]
        fr += [(e, IN, A.ease["out"]), (e + A.pct(A.ms["slow"]), OUT, None), (100, OUT if s > 0 else IN, None)]
        if s == 0:
            fr = [(0, IN, None), (e, IN, A.ease["out"]), (e + A.pct(A.ms["slow"]), OUT, None), (RESET + 1, GONE, A.ease["out"]), (RESET + 1 + A.pct(A.ms["slow"]), IN, None), (100, IN, None)]
        cls = A.frames(fr)
        inner = ('<text x="%g" y="%g" font-family="%s" font-size="18" font-weight="650" fill="%s">%s</text>' % (px0, py0, SANS, T, escape(h)) +
                 '<text x="%g" y="%g" font-family="%s" font-size="13" fill="%s">%s</text>' % (px0, py0 + 24, SANS, M, escape(d)) +
                 '<rect x="%g" y="%g" width="336" height="40" rx="10" fill="%s" stroke="%s"/>' % (px0, py0 + 40, SURF, BS))
        p.raw(g(cls, inner))
    p.rect(px0, y + 258, 84, 40, SURF, 10, BS)
    p.text(px0 + 42, y + 283, "Back", 14, T, 500, anchor="middle")
    nexts = ["Next: Carriers", "Next: Labels", "Set up"]
    p.rect(x + 360 - 150, y + 258, 150, 40, P, 10)
    for i, n in enumerate(nexts):
        sp = [spans[i]] if i else [(0, TURN[0]), (RESET + 1, 100)]
        cls = A.track("opacity:1", "opacity:0", sp, "out", "fast")
        p.raw(g(cls, '<text x="%g" y="%g" font-family="%s" font-size="14" font-weight="500" fill="%s" text-anchor="middle">%s</text>' % (x + 360 - 75, y + 283, SANS, ON, n)))

    # 4. Onboarding checklist
    x, y = cols[0], rows[1]
    card(x, y, "Onboarding checklist", "<OnboardingChecklist tasks={…}>")
    ticks = [None, 22, 46, 70]
    rx, ry = x + 52, y + 104
    p.raw('<circle cx="%g" cy="%g" r="24" fill="none" stroke="%s" stroke-width="4"/>' % (rx, ry, B))
    arc = A.frames([(0, "stroke-dashoffset:75", None)] + sum([[(t, "stroke-dashoffset:%d" % (100 - 25 * k), A.ease["spring"]), (t + A.pct(A.ms["spring"]), "stroke-dashoffset:%d" % (75 - 25 * k), None)] for k, t in enumerate(ticks[1:], 1)], [])
                   + [(RESET, "stroke-dashoffset:0", A.ease["in"]), (RESET + 3, "stroke-dashoffset:75", None), (100, "stroke-dashoffset:75", None)])
    p.raw('<g transform="rotate(-90 %g %g)"><circle class="%s" cx="%g" cy="%g" r="24" fill="none" stroke="%s" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="100"/></g>' % (rx, ry, arc, rx, ry, P))
    stops = [0] + ticks[1:] + [RESET]
    for k in range(4):
        sp = [(stops[k], stops[k + 1])] + ([(RESET + 2, 100)] if k == 0 else [])
        cls = A.track("opacity:1", "opacity:0", sp, "out", "fast")
        p.raw(g(cls, '<text x="%g" y="%g" font-family="%s" font-size="11" font-weight="650" fill="%s" text-anchor="middle">%d of 4</text>' % (rx, ry + 4, SANS, T, k + 1)))
    head_a = A.track("opacity:1", "opacity:0", [(0, 74), (RESET + 2, 100)])
    head_b = A.track("opacity:1", "opacity:0", [(74, RESET)])
    p.raw(g(head_a, '<text x="%g" y="%g" font-family="%s" font-size="15" font-weight="650" fill="%s">Get your first parcel out</text>' % (x + 90, y + 100, SANS, T), "left"))
    p.raw(g(head_b, '<text x="%g" y="%g" font-family="%s" font-size="15" font-weight="650" fill="%s">You’re set up</text>' % (x + 90, y + 100, SANS, T), "left"))
    p.text(x + 90, y + 120, "About 5 minutes", 12, M)
    tasks = ["Connect your shop", "Add a pickup address", "Connect a carrier", "Print a test label"]
    for i, t in enumerate(tasks):
        cy = y + 158 + i * 40
        p.rect(x + 24, cy - 20, 336, 1, B)
        cx_ = x + 36
        p.raw('<circle cx="%g" cy="%g" r="10" fill="none" stroke="%s" stroke-width="2"/>' % (cx_, cy, BS))
        S_ = p.col("success")
        if ticks[i] is None:
            p.raw('<circle cx="%g" cy="%g" r="11" fill="%s"/>' % (cx_, cy, S_))
            p.raw(check(cx_, cy, p.col("on-success"), "", 0.75))
            p.text(x + 58, cy + 5, t, 14, M, 500)
            p.text(x + 360, cy + 5, "Done", 12, S, 500, anchor="end")
            continue
        cls = A.track("opacity:1", "opacity:0", [(ticks[i], RESET)])
        p.raw(g(cls, '<circle cx="%g" cy="%g" r="11" fill="%s"/>' % (cx_, cy, S_)))
        p.raw(check(cx_, cy, p.col("on-success"), draw_on(ticks[i]), 0.75))
        dim = A.track("fill:%s" % M, "fill:%s" % T, [(ticks[i], RESET)])
        p.raw('<text class="%s" x="%g" y="%g" font-family="%s" font-size="14" font-weight="500" fill="%s">%s</text>' % (dim, x + 58, cy + 5, SANS, T, t))
        btn = A.track("opacity:1", "opacity:0", [(0, ticks[i]), (RESET + 2, 100)], "out", "fast")
        dn = A.track("opacity:1", "opacity:0", [(ticks[i], RESET)], "out", "fast")
        p.raw(g(btn, '<rect x="%g" y="%g" width="58" height="26" rx="8" fill="%s" stroke="%s"/><text x="%g" y="%g" font-family="%s" font-size="12" font-weight="500" fill="%s" text-anchor="middle">Do it</text>'
                % (x + 302, cy - 13, SURF, BS, x + 331, cy + 4, SANS, T)))
        p.raw(g(dn, '<text x="%g" y="%g" font-family="%s" font-size="12" font-weight="500" fill="%s" text-anchor="end">Done</text>' % (x + 360, cy + 5, SANS, S), "right"))

    # 5. Progress ring
    x, y = cols[1], rows[1]
    card(x, y, "Progress ring", "<ProgressRing value max valueText>")
    for j, (val, tone, words) in enumerate([(64, "primary", "storage used"), (96, "danger", "labels this month"), (40, "primary", "2 of 5 done")]):
        r = 44 if j < 2 else 26
        cx_, cy_ = x + 92 + j * 112 - (24 if j == 2 else 0), y + 150
        if j == 2:
            cx_, cy_ = x + 316, y + 150
        p.raw('<circle cx="%g" cy="%g" r="%g" fill="none" stroke="%s" stroke-width="%g"/>' % (cx_, cy_, r, B, 6 if j < 2 else 4))
        cls = A.frames([(0, "stroke-dashoffset:100", None), (8 + j * 3, "stroke-dashoffset:100", A.ease["spring"]), (8 + j * 3 + A.pct(A.ms["spring"]) * 1.6, "stroke-dashoffset:%d" % (100 - val), None),
                        (RESET, "stroke-dashoffset:%d" % (100 - val), A.ease["in"]), (RESET + 3, "stroke-dashoffset:100", None), (100, "stroke-dashoffset:100", None)])
        p.raw('<g transform="rotate(-90 %g %g)"><circle class="%s" cx="%g" cy="%g" r="%g" fill="none" stroke="%s" stroke-width="%g" stroke-linecap="round" pathLength="100" stroke-dasharray="100"/></g>'
              % (cx_, cy_, cls, cx_, cy_, r, p.col(tone), 6 if j < 2 else 4))
        p.text(cx_, cy_ + (6 if j < 2 else 4), "%d%%" % val if j < 2 else "2 of 5", 17 if j < 2 else 11, T, 650, anchor="middle")
        p.text(cx_, cy_ + r + 24, words, 12, M, anchor="middle")
    p.text(x + 24, y + 262, "role=\"progressbar\", read out in words.", 12, S, 400, MONO)
    p.text(x + 24, y + 282, "Red above a limit that matters. Never spins.", 12, S, 400, MONO)

    # 6. Task flow
    x, y = cols[2], rows[1]
    card(x, y, "Task flow", "<TaskFlow stages={…} onRetry>")
    DONE1, FAIL2 = 26, 56
    stages = [("Upload the file", "Uploading 2.1 MB", "Took 2 s"), ("Check the rows", "Checking 120 of 312 rows", "Row 41 has no postcode."), ("Create the orders", "Waiting", None)]
    ox, oy = x + 38, y + 100
    D, OND = p.col("danger"), p.col("on-danger")
    for i, (title, during, after) in enumerate(stages):
        cy = oy + i * 62
        if i < 2:
            p.rect(ox - 1, cy + 16, 2, 30, B, 1)
        if i == 0:
            cls = A.track("transform:scaleY(1)", "transform:scaleY(0)", [(DONE1, RESET)], "spring", "spring")
            p.raw(g(cls, '<rect x="%g" y="%g" width="2" height="30" rx="1" fill="%s"/>' % (ox - 1, cy + 16, P), "top"))
        p.raw('<circle cx="%g" cy="%g" r="11" fill="%s" stroke="%s" stroke-width="2"/>' % (ox, cy, SURF, BS))
        run = [(0, DONE1), (RESET + 2, 100)] if i == 0 else [(DONE1, FAIL2)] if i == 1 else []
        if run:
            vis = A.track("opacity:1", "opacity:0", run, "out", "fast")
            p.raw(g(vis, '<g class="spin" style="transform-box:fill-box"><circle cx="%g" cy="%g" r="6" fill="none" stroke="%s" stroke-width="2" stroke-dasharray="28 10" stroke-linecap="round"/></g>' % (ox, cy, P)))
        if i == 0:
            cls = A.track("opacity:1", "opacity:0", [(DONE1, RESET)])
            p.raw(g(cls, '<circle cx="%g" cy="%g" r="12" fill="%s"/>' % (ox, cy, P)))
            p.raw(check(ox, cy, ON, draw_on(DONE1), 0.75))
        if i == 1:
            cls = A.track("opacity:1", "opacity:0", [(FAIL2, RESET)])
            p.raw(g(cls, '<circle cx="%g" cy="%g" r="12" fill="%s"/><text x="%g" y="%g" font-family="%s" font-size="13" font-weight="650" fill="%s" text-anchor="middle">!</text>' % (ox, cy, D, ox, cy + 5, SANS, OND)))
        active = {0: [(0, 100)], 1: [(DONE1, RESET)], 2: []}[i]
        tc = A.track("fill:%s" % (p.col("danger-text") if i == 1 else T), "fill:%s" % S, [(FAIL2, RESET)] if i == 1 else active) if active else ""
        if i == 1:
            tc = A.frames([(0, "fill:%s" % S, None), (DONE1, "fill:%s" % S, A.ease["out"]), (DONE1 + 2, "fill:%s" % T, None), (FAIL2, "fill:%s" % T, A.ease["out"]),
                           (FAIL2 + 2, "fill:%s" % p.col("danger-text"), None), (RESET, "fill:%s" % p.col("danger-text"), None), (RESET + 2, "fill:%s" % S, None), (100, "fill:%s" % S, None)])
        p.raw('<text class="%s" x="%g" y="%g" font-family="%s" font-size="15" font-weight="500" fill="%s">%s</text>' % (tc, ox + 26, cy + 1, SANS, S if i else T, title))
        if after is None:
            p.text(ox + 26, cy + 20, during, 12, S)
            continue
        first_span = [(0, DONE1), (RESET + 2, 100)] if i == 0 else [(DONE1, FAIL2)]
        a = A.track("opacity:1", "opacity:0", first_span, "out", "fast")
        b = A.track("opacity:1", "opacity:0", [(DONE1 if i == 0 else FAIL2, RESET)], "out", "fast")
        if i == 1:
            w0 = A.track("opacity:1", "opacity:0", [(0, DONE1), (RESET + 2, 100)], "out", "fast")
            p.raw(g(w0, '<text x="%g" y="%g" font-family="%s" font-size="12" fill="%s">Waiting</text>' % (ox + 26, cy + 20, SANS, S), "left"))
        p.raw(g(a, '<text x="%g" y="%g" font-family="%s" font-size="12" fill="%s">%s</text>' % (ox + 26, cy + 20, SANS, M, during), "left"))
        p.raw(g(b, '<text x="%g" y="%g" font-family="%s" font-size="12" fill="%s">%s</text>' % (ox + 26, cy + 20, SANS, p.col("danger-text") if i == 1 else S, after), "left"))
        if i == 1:
            rb = A.track("opacity:1;transform:translateY(0)", "opacity:0;transform:translateY(4px)", [(FAIL2 + 1, RESET)], "spring-snappy", "spring-snappy")
            p.raw(g(rb, '<rect x="%g" y="%g" width="64" height="30" rx="8" fill="%s" stroke="%s"/><text x="%g" y="%g" font-family="%s" font-size="13" font-weight="500" fill="%s" text-anchor="middle">Retry</text>'
                    % (x + 296, cy - 15, SURF, BS, x + 328, cy + 5, SANS, T)))
    p.text(x + 24, y + 296, "Each change is read out politely.", 12, S, 400, MONO)

    p.raw(A.style())
    return p.svg(1280, 840, "hyperdesign flows, animated, %s theme: steps, timeline, step flow, onboarding checklist, progress ring, task flow" % theme)


# ---------------------------------------------------------------------------- Effects
# The showy layer, drawn with the same CSS keyframes as the flows. In a product the loops pause off screen
# and everything stands still under reduced motion; here the reduced-motion freeze is the Anim default.

def effects(c, theme, tok):
    p = Pen(c)
    A = Anim(8, tok)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")
    P, SURF, B = p.col("primary"), p.col("surface"), p.col("border")
    RESET = 92
    defs = []

    def card(x, y, w, h, title, sub):
        p.rect(x, y, w, h, SURF, 16, B)
        p.text(x + 24, y + 34, title, 16, T, 650)
        p.text(x + 24, y + 54, sub, 12, S, 400, MONO)

    def g(cls, inner, origin="center"):
        return '<g class="a %s" style="transform-origin:%s">%s</g>' % (cls, origin, inner)

    p.text(48, 58, "EFFECTS, NEW IN 1.5.0", 12.5, S, 500, MONO, track=1.4)
    p.text(48, 96, "The layer for landing pages, built from the same tokens", 28, T, 650, track=-0.6)
    p.text(48, 124, "Text that arrives, light that drifts, numbers that roll, cards lit by the pointer. Loops pause off screen; reduced motion stills them.", 14, M)

    cols, rows, W, H = (48, 448, 848), (150, 476), 384, 302

    # 1. Text reveal: words rise in out of a blur, two of them painted.
    x, y = cols[0], rows[0]
    card(x, y, W, H, "Text reveal", '<TextReveal highlight="every order">')
    defs.append('<linearGradient id="fxpaint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>'
                % (P, p.col("chart-4")))
    k = 0
    for li, words in enumerate([["Ship", "every", "order"], ["the", "day", "it", "comes", "in."]]):
        wx = x + 24
        for w in words:
            at = 6 + k * 3.2
            hidden = "opacity:0;transform:translateY(16px);filter:blur(6px)"
            shown = "opacity:1;transform:translateY(0);filter:blur(0)"
            cls = A.frames([(0, hidden, None), (at, hidden, A.ease["spring"]), (at + A.pct(A.ms["spring"]), shown, None),
                            (RESET, shown, A.ease["in"]), (RESET + 3, "opacity:0;transform:translateY(0);filter:blur(0)", None),
                            (100, "opacity:0;transform:translateY(0);filter:blur(0)", None)])
            fill = "url(#fxpaint)" if w in ("every", "order") else T
            p.raw(g(cls, '<text x="%g" y="%g" font-family="%s" font-size="32" font-weight="650" letter-spacing="-1" fill="%s">%s</text>'
                    % (wx, y + 140 + li * 46, SANS, fill, w)))
            wx += len(w) * 17 + 11
            k += 1
    p.text(x + 24, y + 260, "Screen readers hear the sentence once, whole.", 13, M)

    # 2. Aurora: three blurred lights drifting behind a headline.
    x, y = cols[1], rows[0]
    p.rect(x, y, W, H, p.col("background"), 16, B)
    defs.append('<clipPath id="fxclip2"><rect x="%g" y="%g" width="%g" height="%g" rx="16"/></clipPath>' % (x, y, W, H))
    defs.append('<filter id="fxblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>')
    inner = []
    for i, (role, cx, cy, dx, dy) in enumerate([("primary", x + 90, y + 90, 60, 40), ("accent", x + 300, y + 120, -70, 30), ("chart-3", x + 190, y + 270, 50, -60)]):
        defs.append('<radialGradient id="fxa%d"><stop offset="0" stop-color="%s" stop-opacity=".75"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>'
                    % (i, p.col(role), p.col(role)))
        e = A.ease["in-out"]
        cls = A.frames([(0, "transform:translate(0,0) scale(1)", e), (50, "transform:translate(%dpx,%dpx) scale(1.2)" % (dx, dy), e),
                        (100, "transform:translate(0,0) scale(1)", None)])
        inner.append(g(cls, '<circle cx="%g" cy="%g" r="120" fill="url(#fxa%d)"/>' % (cx, cy, i)))
    p.raw('<g clip-path="url(#fxclip2)"><g filter="url(#fxblur)">%s</g></g>' % "".join(inner))
    p.text(x + 24, y + 34, "Aurora", 16, T, 650)
    p.text(x + 24, y + 54, "<Aurora /> <Grain />", 12, S, 400, MONO)
    p.text(x + W / 2, y + 170, "Orders in, labels out", 26, T, 650, anchor="middle", track=-0.6)
    p.text(x + W / 2, y + 198, "Colour roles, blurred, 22 s a cycle", 13, M, anchor="middle")

    # 3. Rolling number and word cycle.
    x, y = cols[2], rows[0]
    card(x, y, W, H, "Rolling number", "<RollingNumber value={12840} />")
    dy0, step = y + 112, 46
    defs.append('<clipPath id="fxroll"><rect x="%g" y="%g" width="%g" height="%g"/></clipPath>' % (x + 24, dy0 - 4, W - 48, step + 8))
    cx = x + 40
    roll = []
    for i, ch in enumerate("12,840"):
        if ch == ",":
            p.text(cx, dy0 + 38, ",", 48, T, 650)
            cx += 16
            continue
        d = int(ch)
        col = "".join('<text x="%g" y="%g" font-family="%s" font-size="48" font-weight="650" fill="%s">%d</text>' % (cx, dy0 + 38 + n * step, SANS, T, n) for n in range(10))
        at = 8 + i * 2
        to = "transform:translateY(-%dpx)" % (d * step)
        cls = A.frames([(0, "transform:translateY(0)", None), (at, "transform:translateY(0)", A.ease["spring"]),
                        (at + A.pct(A.ms["spring"]) * 1.4, to, None), (RESET, to, A.ease["in-out"]),
                        (99, "transform:translateY(0)", None), (100, "transform:translateY(0)", None)])
        roll.append(g(cls, col))
        cx += 30
    p.raw('<g clip-path="url(#fxroll)">%s</g>' % "".join(roll))
    p.text(x + 40, y + 196, "orders shipped this month", 14, M)
    p.rect(x + 24, y + 226, W - 48, 1, B)
    p.text(x + 24, y + 260, "Word cycle: Shipping for", 15, M)
    for i, w in enumerate(["shops", "brands", "makers"]):
        a, b = i * 33.3, (i + 1) * 33.3
        fr = [(0, "opacity:%d;transform:translateY(%dpx)" % ((1, 0) if i == 0 else (0, 14)), None)]
        if i > 0:
            fr += [(a, "opacity:0;transform:translateY(14px)", A.ease["spring"]), (a + 6, "opacity:1;transform:translateY(0)", None)]
        if b < 100:
            fr += [(b, "opacity:1;transform:translateY(0)", A.ease["in"]), (b + 3, "opacity:0;transform:translateY(-14px)", None)]
        fr.append((100, "opacity:%d;transform:translateY(%dpx)" % ((1, 0) if i == 0 else (0, -14)), None))
        p.raw(g(A.frames(fr), '<text x="%g" y="%g" font-family="%s" font-size="15" font-weight="650" fill="%s">%s</text>' % (x + 202, y + 260, SANS, P, w)))

    # 4. Spotlight cards: one light carries across the group and lights the borders near it.
    x, y = cols[0], rows[1]
    card(x, y, W, H, "Spotlight cards", "<SpotlightGroup>")
    defs.append('<radialGradient id="fxspot"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>'
                % (p.col("primary-tint"), p.col("primary-tint")))
    defs.append('<radialGradient id="fxlit"><stop offset="0" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>')
    io = A.ease["in-out"]
    path = A.frames([(0, "transform:translate(0,0)", io), (35, "transform:translate(250px,30px)", io),
                     (70, "transform:translate(120px,-20px)", io), (100, "transform:translate(0,0)", None)])
    cards = [(x + 24 + i * 116, y + 80, 104, 180) for i in range(3)]
    p.raw("".join('<rect x="%g" y="%g" width="%g" height="%g" rx="12" fill="%s" stroke="%s"/>' % (r + (SURF, B)) for r in cards))
    defs.append('<clipPath id="fxcards">%s</clipPath>' % "".join('<rect x="%g" y="%g" width="%g" height="%g" rx="12"/>' % r for r in cards))
    p.raw('<g clip-path="url(#fxcards)">%s</g>' % g(path, '<circle cx="%g" cy="%g" r="110" fill="url(#fxspot)"/>' % (x + 70, y + 160)))
    defs.append('<mask id="fxmask" maskUnits="userSpaceOnUse">%s</mask>' % g(path, '<circle cx="%g" cy="%g" r="90" fill="url(#fxlit)"/>' % (x + 70, y + 160)))
    p.raw('<g mask="url(#fxmask)">%s</g>' % "".join('<rect x="%g" y="%g" width="%g" height="%g" rx="12" fill="none" stroke="%s" stroke-width="1.5"/>' % (r + (P,)) for r in cards))
    for (cx_, cy_, cw, ch), (t, s) in zip(cards, [("Labels", "A day's at once"), ("Pickups", "Booked for you"), ("Tracking", "One page")]):
        p.raw('<circle cx="%g" cy="%g" r="14" fill="%s"/><circle cx="%g" cy="%g" r="5" fill="%s"/>' % (cx_ + 26, cy_ + 32, p.col("primary-tint"), cx_ + 26, cy_ + 32, P))
        p.text(cx_ + 14, cy_ + 82, t, 14, T, 650)
        p.text(cx_ + 14, cy_ + 102, s, 11.5, M)
    p.raw(g(path, '<path d="M%g %g l0 18 l5 -5 l4 8 l3 -1.5 l-4 -8 l7 0 z" fill="%s" stroke="%s" stroke-width="1.2"/>' % (x + 70, y + 160, T, SURF)))

    # 5. Glow border: a light laps the edge of the one thing to look at.
    x, y = cols[1], rows[1]
    card(x, y, W, H, "Glow border", "<GlowBorder> around a plan")
    bx, by, bw, bh = x + 48, y + 80, W - 96, 186
    p.rect(bx, by, bw, bh, SURF, 16, B)
    rect = '<rect x="%g" y="%g" width="%g" height="%g" rx="16" pathLength="100" fill="none" stroke-dasharray="22 78" stroke-linecap="round"' % (bx, by, bw, bh)
    lap = A.frames([(0, "stroke-dashoffset:0", None), (100, "stroke-dashoffset:-200", None)])
    defs.append('<linearGradient id="fxglow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>'
                % (P, p.col("accent")))
    defs.append('<filter id="fxsoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>')
    p.raw('<g filter="url(#fxsoft)" opacity=".7">%s class="%s" stroke="url(#fxglow)" stroke-width="6"/></g>' % (rect, lap))
    p.raw('%s class="%s" stroke="url(#fxglow)" stroke-width="2"/>' % (rect, lap))
    p.text(bx + 24, by + 40, "Growth", 18, T, 650)
    p.text(bx + 24, by + 64, "Unlimited labels and live tracking", 13, M)
    p.text(bx + 24, by + 114, "$49", 32, T, 650, track=-0.8)
    p.text(bx + 90, by + 114, "a month", 13, M)
    p.rect(bx + 24, by + 134, bw - 48, 32, P, 10)
    p.text(bx + bw / 2, by + 155, "Choose Growth", 13.5, p.col("on-primary"), 500, anchor="middle")

    # 6. Marquee: rows that scroll without end, with a Pause button.
    x, y = cols[2], rows[1]
    card(x, y, W, H, "Marquee", '<Marquee label="Shops on Waybill">')
    names = ["Northwind", "Field & Fern", "Lumen", "Oakline", "Parcelry", "Tidewater"]
    slot = 118
    gw = slot * len(names)
    defs.append('<linearGradient id="fxfade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="white" stop-opacity="0"/><stop offset=".14" stop-color="white"/>'
                '<stop offset=".86" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>')
    defs.append('<mask id="fxrow" maskUnits="userSpaceOnUse"><rect x="%g" y="%g" width="%g" height="140" fill="url(#fxfade)"/></mask>' % (x + 24, y + 88, W - 48))
    for ri, (ry, rev, nm) in enumerate([(y + 128, False, names), (y + 188, True, names[::-1])]):
        inner = "".join('<text x="%g" y="%g" font-family="%s" font-size="17" font-weight="650" fill="%s">%s</text>'
                        % (x + 24 + j * slot + k_ * gw, ry, SANS, S if ri == 0 else M, escape(n)) for k_ in (0, 1) for j, n in enumerate(nm))
        fr = [(0, "transform:translateX(%dpx)" % (-gw if rev else 0), None), (100, "transform:translateX(%dpx)" % (0 if rev else -gw), None)]
        p.raw('<g mask="url(#fxrow)">%s</g>' % g(A.frames(fr), inner))
    p.rect(x + W - 24 - 84, y + 236, 84, 32, SURF, 10, p.col("border-strong"))
    p.raw('<rect x="%g" y="%g" width="3" height="11" rx="1" fill="%s"/><rect x="%g" y="%g" width="3" height="11" rx="1" fill="%s"/>'
          % (x + W - 96, y + 246.5, T, x + W - 90, y + 246.5, T))
    p.text(x + W - 80, y + 256.5, "Pause", 13, T, 500)
    p.text(x + 24, y + 256.5, "Stops on hover and off screen", 13, M)

    body = p.svg(1280, rows[1] + H + 40, "hyperdesign effects, animated, %s theme: text reveal, aurora, rolling number and word cycle, spotlight cards, glow border, marquee" % theme)
    return body.replace("</title>", "</title><defs>%s</defs>%s" % ("".join(defs), A.style()), 1)


# ---------------------------------------------------------------------------- More components
def catalog(c, theme):
    p = Pen(c)
    T, M, S = p.col("text"), p.col("text-muted"), p.col("text-subtle")
    P, ON, SURF, RAISED, SUNK = p.col("primary"), p.col("on-primary"), p.col("surface"), p.col("surface-raised"), p.col("surface-sunken")
    B, BS = p.col("border"), p.col("border-strong")
    W, H, G, X0, Y0 = 284, 200, 16, 48, 152

    def tile(i, name):
        x, y = X0 + (i % 4) * (W + G), Y0 + (i // 4) * (H + G)
        p.rect(x, y, W, H, SURF, 14, B)
        p.text(x + 18, y + 28, name.upper(), 11, S, 500, MONO, track=1.2)
        return x + 18, y + 48

    def circ(cx, cy, r, fill, stroke=None, sw=1.5):
        p.raw('<circle cx="%g" cy="%g" r="%g" fill="%s"%s/>' % (cx, cy, r, fill, ' stroke="%s" stroke-width="%g"' % (stroke, sw) if stroke else ""))

    def line(x1, y1, x2, y2, col, sw=1.5):
        p.raw('<path d="M %g %g L %g %g" stroke="%s" stroke-width="%g" stroke-linecap="round" fill="none"/>' % (x1, y1, x2, y2, col, sw))

    p.text(48, 58, "MORE COMPONENTS, 50 IN ALL", 12.5, S, 500, MONO, track=1.4)
    p.text(48, 96, "Navigation, overlays, dates and content", 28, T, 650, track=-0.6)
    p.text(48, 124, "Every one has its states, keyboard map and words written down in components.md, and a React version.", 14, M)

    # 1 Top bar
    x, y = tile(0, "Top bar")
    p.rect(x, y, 248, 44, RAISED, 10, B)
    p.rect(x + 12, y + 14, 16, 16, P, 5)
    p.text(x + 36, y + 27, "Waybill", 14, T, 650)
    for k, t in enumerate(("Orders", "Rates")):
        p.text(x + 112 + k * 56, y + 27, t, 13, T if k == 0 else M, 500 if k == 0 else 400)
    circ(x + 228, y + 22, 11, p.col("primary-tint"))
    p.text(x + 228, y + 26, "AL", 9, p.col("primary-text"), 650, anchor="middle")
    p.rect(x, y + 60, 248, 36, SUNK, 10)
    p.text(x + 14, y + 83, "Search orders", 13, S)
    p.rect(x + 206, y + 68, 30, 20, SURF, 6, B)
    p.text(x + 221, y + 82, "⌘K", 10, M, 500, MONO, "middle")
    p.text(x, y + 140, "Sticks, shrinks to a menu on phones", 11.5, S, 400, MONO)

    # 2 Sidebar
    x, y = tile(1, "Sidebar")
    p.rect(x, y - 6, 248, 130, RAISED, 10, B)
    for k, (t, n) in enumerate((("Inbox", "12"), ("Orders", None), ("Returns", "3"), ("Settings", None))):
        yy = y + 6 + k * 30
        if k == 1:
            p.rect(x + 8, yy - 2, 232, 28, p.col("primary-tint"), 8)
            p.rect(x + 8, yy + 4, 3, 16, P, 2)
        p.rect(x + 22, yy + 6, 12, 12, p.col("primary-text") if k == 1 else S, 3, opacity=0.9)
        p.text(x + 44, yy + 17, t, 13.5, p.col("primary-text") if k == 1 else T, 500 if k == 1 else 400)
        if n:
            p.rect(x + 208, yy + 4, 24, 18, SUNK, 999)
            p.text(x + 220, yy + 17, n, 11, M, 500, anchor="middle")
    p.text(x, y + 140, "Current page is not colour alone", 11.5, S, 400, MONO)

    # 3 Breadcrumbs
    x, y = tile(2, "Breadcrumbs")
    cx = x
    for k, t in enumerate(("Orders", "March", "#4821")):
        last = k == 2
        p.text(cx, y + 18, t, 14, T if last else p.col("primary-text"), 500 if last else 400)
        cx += 8.2 * len(t) + 8
        if not last:
            p.raw('<path d="M %g %g l 4 4 l -4 4" fill="none" stroke="%s" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' % (cx, y + 9, S))
            cx += 16
    p.text(x, y + 52, "PAGINATION", 11, S, 500, MONO, track=1.2)
    bx = x
    for k, t in enumerate(("‹", "1", "2", "3", "…", "9", "›")):
        cur = t == "2"
        p.rect(bx, y + 66, 30, 30, P if cur else SURF, 8, None if cur else B)
        p.text(bx + 15, y + 86, t, 13, ON if cur else T, 500, anchor="middle")
        bx += 34
    p.text(x, y + 140, "Page 2 of 9, 212 orders", 11.5, S, 400, MONO)

    # 4 Tabs with counts (segmented sizes)
    x, y = tile(3, "Toolbar and filters")
    for k, (t, on) in enumerate((("Paid", True), ("Due soon", False), ("This week", True))):
        w = 7.4 * len(t) + (40 if on else 26)
        bx = x + sum(7.4 * len(tt) + (40 if o else 26) + 8 for tt, o in (("Paid", True), ("Due soon", False), ("This week", True))[:k])
        p.rect(bx, y, w, 30, p.col("primary-tint") if on else SURF, 999, None if on else BS)
        p.text(bx + 13, y + 20, t, 12.5, p.col("primary-text") if on else T, 500)
        if on:
            line(bx + w - 20, y + 11, bx + w - 12, y + 19, p.col("primary-text"))
            line(bx + w - 12, y + 11, bx + w - 20, y + 19, p.col("primary-text"))
    p.rect(x, y + 46, 248, 40, SURF, 10, BS)
    p.text(x + 14, y + 71, "Sort: newest first", 13.5, T)
    p.raw('<path d="M %g %g l 5 5 l 5 -5" fill="none" stroke="%s" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' % (x + 222, y + 63, M))
    p.text(x, y + 140, "Two filters on. Clear all", 11.5, S, 400, MONO)

    # 5 Slider
    x, y = tile(4, "Slider")
    p.text(x, y + 10, "Insure parcels above", 13, M)
    p.text(x + 248, y + 10, "₹2,500", 13, T, 650, anchor="end")
    p.rect(x, y + 38, 248, 6, SUNK, 3)
    p.rect(x, y + 38, 150, 6, P, 3)
    circ(x + 150, y + 41, 11, SURF, P, 2.5)
    p.raw('<circle cx="%g" cy="%g" r="17" fill="none" stroke="%s" stroke-width="2" opacity="0.9"/>' % (x + 150, y + 41, p.col("focus")))
    p.text(x, y + 70, "RANGE", 11, S, 500, MONO, track=1.2)
    p.rect(x, y + 88, 248, 6, SUNK, 3)
    p.rect(x + 50, y + 88, 120, 6, P, 3)
    circ(x + 50, y + 91, 9, SURF, P, 2.5)
    circ(x + 170, y + 91, 9, SURF, P, 2.5)
    p.text(x, y + 140, "Arrow keys step, Page keys jump", 11.5, S, 400, MONO)

    # 6 File upload
    x, y = tile(5, "File upload")
    p.raw('<rect x="%g" y="%g" width="248" height="72" rx="10" fill="%s" stroke="%s" stroke-width="1.5" stroke-dasharray="6 5"/>' % (x, y, SUNK, BS))
    p.raw('<path d="M %g %g v -14 m -6 6 l 6 -6 l 6 6" fill="none" stroke="%s" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' % (x + 124, y + 30, M))
    p.text(x + 124, y + 52, "Drop a CSV or choose a file", 13, T, 500, anchor="middle")
    p.rect(x, y + 84, 248, 36, RAISED, 8, B)
    p.text(x + 12, y + 106, "orders-march.csv", 12.5, T, 500)
    p.rect(x + 132, y + 99, 84, 6, SUNK, 3)
    p.rect(x + 132, y + 99, 58, 6, P, 3)
    p.text(x + 236, y + 107, "×", 15, M, 400, anchor="middle")
    p.text(x, y + 140, "Up to 10 MB. Keyboard opens it", 11.5, S, 400, MONO)

    # 7 Date picker
    x, y = tile(6, "Date picker")
    p.text(x, y + 6, "March 2027", 13.5, T, 650)
    for k, d in enumerate("MTWTFSS"):
        p.text(x + 14 + k * 34, y + 30, d, 10.5, S, 500, anchor="middle")
    for r in range(3):
        for k in range(7):
            day = 8 + r * 7 + k
            cx, cy = x + 14 + k * 34, y + 52 + r * 28
            if 10 <= day <= 13:
                p.rect(cx - 17, cy - 12, 34, 24, p.col("primary-tint"), 0 if 10 < day < 13 else 12)
            if day in (10, 13):
                circ(cx, cy, 12, P)
            if day == 16:
                circ(cx, cy, 12, "none", BS, 1.2)
            col = ON if day in (10, 13) else (p.col("primary-text") if 10 < day < 13 else T)
            p.text(cx, cy + 4, str(day), 12, col, 500 if day in (10, 13) else 400, anchor="middle")
    p.text(x, y + 140, "Range picked; today outlined", 11.5, S, 400, MONO)

    # 8 Dropdown menu
    x, y = tile(7, "Dropdown menu")
    p.rect(x, y - 4, 96, 32, SURF, 8, BS)
    p.text(x + 14, y + 16, "Actions", 13, T, 500)
    p.raw('<path d="M %g %g l 4 4 l 4 -4" fill="none" stroke="%s" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' % (x + 74, y + 9, M))
    p.rect(x, y + 36, 200, 112, "#000000", 12, opacity=0.08 if theme == "light" else 0.4)
    p.rect(x, y + 34, 200, 108, RAISED, 12, B)
    for k, (t, kb, danger) in enumerate((("Print label", "P", False), ("Duplicate", "D", False), ("Cancel order", None, True))):
        yy = y + 42 + k * 32
        if k == 0:
            p.rect(x + 6, yy, 188, 28, SUNK, 7)
        if k == 2:
            p.rect(x + 12, yy - 3, 176, 1, B)
        p.text(x + 16, yy + 19, t, 13, p.col("danger-text") if danger else T)
        if kb:
            p.text(x + 184, yy + 19, kb, 11, S, 500, MONO, "end")
    p.text(x + 212, y + 70, "Arrows,", 11, S, 400, MONO)
    p.text(x + 212, y + 86, "Esc", 11, S, 400, MONO)

    # 9 Tooltip and popover
    x, y = tile(8, "Tooltip and popover")
    p.rect(x + 20, y, 152, 30, T, 7)
    p.raw('<path d="M %g %g l 6 6 l 6 -6 z" fill="%s"/>' % (x + 52, y + 30, T))
    p.text(x + 96, y + 20, "Copied to clipboard", 12, p.col("background"), 500, anchor="middle")
    p.rect(x + 40, y + 42, 32, 32, SURF, 8, BS)
    p.raw('<rect x="%g" y="%g" width="12" height="14" rx="2" fill="none" stroke="%s" stroke-width="1.5"/>' % (x + 50, y + 51, M))
    p.rect(x + 96, y + 54, 152, 68, RAISED, 10, B)
    p.text(x + 110, y + 76, "Rate locked", 13, T, 650)
    p.text(x + 110, y + 95, "Until 18:00 today,", 12, M)
    p.text(x + 110, y + 111, "then it may change.", 12, M)
    p.text(x, y + 140, "Hover or focus. Never hides a task", 11.5, S, 400, MONO)

    # 10 Command palette
    x, y = tile(9, "Command palette")
    p.rect(x, y - 4, 248, 130, RAISED, 12, B)
    p.raw('<circle cx="%g" cy="%g" r="5" fill="none" stroke="%s" stroke-width="1.6"/><path d="M %g %g l 4 4" stroke="%s" stroke-width="1.6" stroke-linecap="round"/>' % (x + 18, y + 16, M, x + 22, y + 20, M))
    p.text(x + 32, y + 21, "print", 13.5, T)
    p.rect(x + 68, y + 9, 1.5, 16, P)
    p.rect(x, y + 34, 248, 1, B)
    for k, (t, hint) in enumerate((("Print labels for selected", "↵"), ("Print packing slip", None), ("Printer settings", None))):
        yy = y + 40 + k * 28
        if k == 0:
            p.rect(x + 6, yy, 236, 26, p.col("primary-tint"), 7)
        p.text(x + 16, yy + 18, t, 12.5, p.col("primary-text") if k == 0 else T, 500 if k == 0 else 400)
        if hint:
            p.text(x + 232, yy + 18, hint, 12, p.col("primary-text"), 500, MONO, "end")
    p.text(x, y + 140, "⌘K anywhere; results as you type", 11.5, S, 400, MONO)

    # 11 Avatars and chips
    x, y = tile(10, "Avatars and chips")
    tints = [("primary-tint", "primary-text", "AL"), ("success-tint", "success-text", "RS"), ("warning-tint", "warning-text", "MK"), ("info-tint", "info-text", "JD")]
    for k, (bg, fg, ini) in enumerate(tints):
        circ(x + 18 + k * 26, y + 18, 18, p.col(bg), SURF, 2.5)
        p.text(x + 18 + k * 26, y + 23, ini, 11.5, p.col(fg), 650, anchor="middle")
    circ(x + 18 + 4 * 26, y + 18, 18, SUNK, SURF, 2.5)
    p.text(x + 122, y + 23, "+5", 11.5, M, 600, anchor="middle")
    cx = x
    for t in ("Fragile", "Express", "COD"):
        w = 7.4 * len(t) + 40
        p.rect(cx, y + 54, w, 30, SUNK, 999, B)
        p.text(cx + 12, y + 74, t, 12.5, T, 500)
        line(cx + w - 20, y + 64, cx + w - 12, y + 72, M)
        line(cx + w - 12, y + 64, cx + w - 20, y + 72, M)
        cx += w + 6
    p.text(x, y + 140, "Initials fall back from photos", 11.5, S, 400, MONO)

    # 12 Banners
    x, y = tile(11, "Banners")
    for k, (bg, fg, dot, t) in enumerate((("warning-tint", "warning-text", "warning", "Card expires on 31 March."), ("info-tint", "info-text", "info", "New rates start on Monday."))):
        yy = y + k * 52
        p.rect(x, yy, 248, 44, p.col(bg), 10)
        circ(x + 18, yy + 22, 5, p.col(dot))
        p.text(x + 32, yy + 27, t, 12.5, p.col(fg), 500)
    p.text(x, y + 140, "Page-wide news; can be dismissed", 11.5, S, 400, MONO)

    # 13 Pricing card
    x, y = tile(12, "Pricing card")
    p.rect(x, y - 4, 248, 140, RAISED, 12, P, 1.5)
    p.rect(x + 160, y + 6, 78, 22, p.col("primary-tint"), 999)
    p.text(x + 199, y + 21, "Popular", 11.5, p.col("primary-text"), 600, anchor="middle")
    p.text(x + 16, y + 22, "Growth", 14, T, 650)
    p.text(x + 16, y + 58, "₹1,499", 26, T, 650, track=-0.6)
    p.text(x + 118, y + 58, "/ month", 12.5, M)
    for k, t in enumerate(("500 labels a month", "All carriers")):
        p.raw('<path d="M %g %g l 3 3 l 6 -6" fill="none" stroke="%s" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' % (x + 16, y + 78 + k * 20, p.col("success")))
        p.text(x + 32, y + 82 + k * 20, t, 12, T)
    p.rect(x + 16, y + 106, 216, 24, P, 8)
    p.text(x + 124, y + 122, "Start free trial", 12, ON, 500, anchor="middle")

    # 14 Accordion
    x, y = tile(13, "Accordion")
    for k, (t, openq) in enumerate((("Which carriers?", True), ("Can I cancel?", False), ("Do you store cards?", False))):
        yy = y + (0 if k == 0 else 56 + (k - 1) * 36)
        p.text(x, yy + 14, t, 13.5, T, 500)
        d = "M %g %g l 4 4 l 4 -4" if not openq else "M %g %g l 4 -4 l 4 4"
        p.raw('<path d="%s" fill="none" stroke="%s" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' % (d % (x + 234, yy + (8 if not openq else 12)), M))
        if openq:
            p.text(x, yy + 36, "Delhivery, Blue Dart, DTDC and India", 12, M)
            p.text(x, yy + 52, "Post, more on the way.", 12, M)
        p.rect(x, yy + (60 if openq else 24), 248, 1, B)
    p.text(x, y + 140, "One or many open; Enter and Space", 11.5, S, 400, MONO)

    # 15 Data table
    x, y = tile(14, "Data table")
    p.rect(x, y - 4, 248, 128, RAISED, 10, B)
    p.rect(x, y - 4, 248, 28, SUNK, 10)
    p.rect(x, y + 14, 248, 10, SUNK)
    for cx, t in ((x + 12, "Order"), (x + 92, "To"), (x + 236, "Total")):
        p.text(cx, y + 14, t, 11, M, 600, anchor="end" if t == "Total" else "start")
    rows = (("#4821", "Pune", "₹840", "Paid", "success"), ("#4820", "Agra", "₹312", "Due", "warning"), ("#4819", "Kochi", "₹1,920", "Paid", "success"))
    for k, (o, to, tot, st, tone) in enumerate(rows):
        yy = y + 46 + k * 30
        if k:
            p.rect(x, yy - 20, 248, 1, B)
        p.text(x + 12, yy, o, 12.5, T, 500, MONO)
        p.text(x + 92, yy, to, 12.5, T)
        p.rect(x + 140, yy - 13, 42, 18, p.col(tone + "-tint"), 999)
        p.text(x + 161, yy, st, 10.5, p.col(tone + "-text"), 600, anchor="middle")
        p.text(x + 236, yy, tot, 12.5, T, 500, anchor="end")
    p.text(x, y + 140, "Sort, select, numbers line up", 11.5, S, 400, MONO)

    # 16 Keys and empty state
    x, y = tile(15, "Empty state and keys")
    p.rect(x + 104, y - 2, 40, 40, SUNK, 12)
    p.raw('<rect x="%g" y="%g" width="18" height="14" rx="3" fill="none" stroke="%s" stroke-width="1.6"/><path d="M %g %g h 18" stroke="%s" stroke-width="1.6"/>' % (x + 115, y + 11, M, x + 115, y + 16, M))
    p.text(x + 124, y + 58, "No returns yet", 14, T, 650, anchor="middle")
    p.text(x + 124, y + 76, "They show up here when a buyer asks.", 11.5, M, anchor="middle")
    kx = x + 62
    for t in ("⌘", "Shift", "P"):
        w = 12 + 8 * len(t)
        p.rect(kx, y + 94, w, 24, SURF, 6, BS)
        p.rect(kx, y + 115, w, 3, BS, 2)
        p.text(kx + w / 2, y + 111, t, 11.5, T, 500, MONO, "middle")
        kx += w + 6
    p.text(kx + 2, y + 111, "print", 11.5, M)
    p.text(x, y + 140, "Says what goes here and the next step", 11.5, S, 400, MONO)

    return p.svg(1280, Y0 + 4 * H + 3 * G + 48, "hyperdesign components: navigation, overlays, dates and content, %s theme" % theme)


# ---------------------------------------------------------------------------- Icons
def icons_sheet(c, theme):
    import json as _json
    with open(os.path.join(os.path.dirname(ASSETS), "skills", "hyperdesign", "icons", "icons.json"), encoding="utf-8") as f:
        data = _json.load(f)
    p = Pen(c)
    T, M, S, B = p.col("text"), p.col("text-muted"), p.col("text-subtle"), p.col("border")

    def glyph(name, x, y, px, stroke, color):
        k = px / 24.0
        inner = "".join("<%s %s/>" % (tag, " ".join('%s="%s"' % kv for kv in attrs.items())) for tag, attrs in data["icons"][name])
        p.raw('<g transform="translate(%g %g) scale(%g)" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round">%s</g>'
              % (x, y, k, color, stroke, inner))

    n = len(data["icons"])
    p.text(48, 58, "ICONS, NEW IN 1.3.0", 12.5, S, 500, MONO, track=1.4)
    p.text(48, 96, "%d icons, one weight at three sizes" % n, 28, T, 650, track=-0.6)
    p.text(48, 124, "Lucide shapes on a 24 grid. Smaller sizes get a heavier stroke, so all three read the same.", 14, M)
    sx = 900
    for label, px, stroke in (("sm 16", 16, "2"), ("md 20", 20, "1.75"), ("lg 24", 24, "1.5")):
        glyph("truck", sx, 84 - px / 2.0, px, stroke, T)
        p.text(sx + px / 2.0, 118, label, 11, S, 400, MONO, "middle")
        sx += 96
    p.rect(48, 148, 1184, 1, B)
    cols, cw, rh = 11, 1184 / 11.0, 84
    y = 186
    for group, names in data["groups"].items():
        p.text(48, y, group.upper(), 11, S, 500, MONO, track=1.2)
        y += 20
        for i, name in enumerate(names):
            cx = 48 + (i % cols) * cw + cw / 2
            cy = y + (i // cols) * rh
            glyph(name, cx - 14, cy, 28, "1.6", T)
            p.text(cx, cy + 52, name, 9.5, M, 400, MONO, "middle")
        y += ((len(names) - 1) // cols + 1) * rh + 22
    return p.svg(1280, int(y + 14), "hyperdesign icon set, %d icons, %s theme" % (n, theme))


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
        files["flows-%s.svg" % theme] = flows(c, theme, tok)
        files["effects-%s.svg" % theme] = effects(c, theme, tok)
        files["catalog-%s.svg" % theme] = catalog(c, theme)
        files["icons-%s.svg" % theme] = icons_sheet(c, theme)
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
