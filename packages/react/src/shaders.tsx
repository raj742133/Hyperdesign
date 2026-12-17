import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { cx, prefersReducedMotion } from "./utils.js";

/*
 * Backgrounds drawn on the GPU: a mesh gradient, light rays, flowing lines, and a dot field drawn on a
 * 2D canvas. Written from scratch on WebGL 1 with no library. Like the other effects they take colour
 * roles, never hex; they start only once on screen, stop off screen and while the tab is hidden, draw
 * one still frame under reduced motion, and fall back to a CSS gradient of the same roles where WebGL
 * is missing. Each one is a single absolutely placed layer that sits behind the content after it.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type RGB = [number, number, number];

/* ------------------------------------------------------------ colour roles */

let probe: CanvasRenderingContext2D | null = null;

/** Reads a colour role off an element as 0 to 1 RGB, whatever format the token is written in. */
export function readRole(el: Element, role: string, fallback: RGB = [0.5, 0.5, 0.5]): RGB {
  const raw = getComputedStyle(el).getPropertyValue(`--color-${role}`).trim();
  if (!raw) return fallback;
  return parseColor(raw) ?? fallback;
}

/** Parses #rgb, #rrggbb and rgb()/rgba(); anything else goes through a canvas to become one of those. */
export function parseColor(input: string): RGB | null {
  let s = input.trim();
  const hex = (h: string): RGB | null => {
    if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
    else if (h.length === 8) h = h.slice(0, 6);
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    const n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  if (s.startsWith("#")) return hex(s.slice(1));
  const m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (m) return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
  if (typeof document === "undefined") return null;
  probe ||= document.createElement("canvas").getContext("2d");
  if (!probe) return null;
  probe.fillStyle = "#000";
  probe.fillStyle = s;
  s = String(probe.fillStyle);
  if (s.startsWith("#")) return hex(s.slice(1));
  const m2 = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  return m2 ? [Number(m2[1]) / 255, Number(m2[2]) / 255, Number(m2[3]) / 255] : null;
}

/* ------------------------------------------------------------ the runner */

interface Pointer { x: number; y: number; inside: boolean }
interface Surface {
  w: number;
  h: number;
  dpr: number;
  pointer: Pointer;
}
interface Painter {
  /** Called once the canvas is on screen for the first time. Return false when it can't draw here. */
  start(canvas: HTMLCanvasElement): boolean;
  /** Fit the drawing buffer to the new size. */
  resize(s: Surface): void;
  /** Draw a frame at t seconds. Return false when nothing is moving, to sleep until the pointer or a click wakes it. */
  draw(t: number, s: Surface): boolean | void;
  /** Re-read colour roles (theme changes). */
  colors(): void;
  click?(x: number, y: number, t: number): void;
  stop(): void;
}

/**
 * Runs a painter on a canvas: sizes it to its box at up to 2x, follows the pointer over the parent,
 * draws only while on screen and the tab is visible, re-reads colours every second for theme changes,
 * and with reduced motion draws one still frame at `stillAt` seconds.
 */
function useCanvasPainter(ref: RefObject<HTMLCanvasElement | null>, make: () => Painter, deps: unknown[], { stillAt = 6, maxDpr = 2 } = {}) {
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof IntersectionObserver === "undefined") return;
    // The canvas sits in a layer that takes no pointer events; the pointer is followed over what it's behind.
    const layer = canvas.closest(".hd-fx-bg");
    const host = (layer ?? canvas).parentElement;
    const still = prefersReducedMotion();
    const painter = make();
    const s: Surface = { w: 0, h: 0, dpr: 1, pointer: { x: 0.5, y: 0.5, inside: false } };
    let started = false, failed = false, onScreen = false, raf = 0, lastColor = 0, t0 = 0, asleep = false;

    const fail = () => {
      failed = true;
      canvas.parentElement?.setAttribute("data-fallback", "true");
    };
    const size = () => {
      const r = canvas.getBoundingClientRect();
      s.dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      s.w = Math.max(1, r.width);
      s.h = Math.max(1, r.height);
      canvas.width = Math.round(s.w * s.dpr);
      canvas.height = Math.round(s.h * s.dpr);
      if (started) painter.resize(s);
    };
    const now = () => (still ? stillAt : (performance.now() - t0) / 1000);
    const frame = () => {
      raf = 0;
      if (!onScreen || document.hidden || failed) return;
      const t = now();
      if (performance.now() - lastColor > 1000) {
        painter.colors();
        lastColor = performance.now();
      }
      const moving = painter.draw(t, s);
      asleep = moving === false;
      if (!still && !asleep) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf && onScreen && !document.hidden && started && !failed) raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!onScreen || document.hidden || failed) return;
      if (!started) {
        size();
        if (!painter.start(canvas)) return fail();
        started = true;
        t0 = performance.now() - Math.random() * 8000;
        painter.colors();
        lastColor = performance.now();
        painter.resize(s);
      }
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      sync();
    });
    io.observe(canvas);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { size(); wake(); }) : null;
    ro?.observe(canvas);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      s.pointer.x = (e.clientX - r.left) / Math.max(1, r.width);
      s.pointer.y = (e.clientY - r.top) / Math.max(1, r.height);
      s.pointer.inside = true;
      if (asleep) wake();
    };
    const onLeave = () => {
      s.pointer.inside = false;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if (!painter.click || still) return;
      const r = canvas.getBoundingClientRect();
      painter.click(e.clientX - r.left, e.clientY - r.top, now());
      wake();
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      fail();
    };
    if (!still) {
      host?.addEventListener("pointermove", onMove);
      host?.addEventListener("pointerleave", onLeave);
      host?.addEventListener("pointerdown", onDown);
    }
    canvas.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro?.disconnect();
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
      host?.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", sync);
      if (started) painter.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* ----------------------------------------------------------------- WebGL */

const VERTEX = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

/** Shared GLSL: value noise, fbm and a hash for dithering, so gradients don't band. */
const COMMON = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_mouse;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
  return v;
}
float dither() { return (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0; }
`;

interface GLSetup {
  frag: string;
  /** Uniform names this shader reads; vec3 colours are set from roles, floats from props. */
  colors: Record<string, () => string>;
  floats: Record<string, () => number>;
  /** Smooths the pointer before it reaches the shader; 1 follows at once. */
  follow?: number;
  /** Return false from here to let the loop sleep (nothing moving). */
  moving?: () => boolean;
}

function glPainter(canvas: () => HTMLCanvasElement | null, setup: GLSetup): Painter {
  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  const loc: Record<string, WebGLUniformLocation | null> = {};
  const rgb: Record<string, RGB> = {};
  const mouse = { x: 0.5, y: 0.5, a: 0 };
  return {
    start(c) {
      gl = c.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "low-power" }) as WebGLRenderingContext | null;
      if (!gl) return false;
      const compile = (type: number, src: string) => {
        const sh = gl!.createShader(type)!;
        gl!.shaderSource(sh, src);
        gl!.compileShader(sh);
        if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
          console.warn("hyperdesign shader:", gl!.getShaderInfoLog(sh));
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, VERTEX);
      const fs = compile(gl.FRAGMENT_SHADER, COMMON + setup.frag);
      if (!vs || !fs) return false;
      prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      // One triangle that covers the screen.
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const n of ["u_res", "u_time", "u_mouse", ...Object.keys(setup.colors), ...Object.keys(setup.floats)]) loc[n] = gl.getUniformLocation(prog, n);
      return true;
    },
    resize(s) {
      gl?.viewport(0, 0, Math.round(s.w * s.dpr), Math.round(s.h * s.dpr));
    },
    colors() {
      const c = canvas();
      if (!c) return;
      for (const [n, role] of Object.entries(setup.colors)) rgb[n] = readRole(c, role());
    },
    draw(t, s) {
      if (!gl || !prog) return false;
      const k = setup.follow ?? 0.08;
      const tx = s.pointer.inside ? s.pointer.x : 0.5, ty = s.pointer.inside ? s.pointer.y : 0.5;
      mouse.x += (tx - mouse.x) * k;
      mouse.y += (ty - mouse.y) * k;
      mouse.a += ((s.pointer.inside ? 1 : 0) - mouse.a) * k;
      gl.uniform2f(loc.u_res, s.w * s.dpr, s.h * s.dpr);
      gl.uniform1f(loc.u_time, t);
      gl.uniform3f(loc.u_mouse, mouse.x, 1 - mouse.y, mouse.a);
      for (const n of Object.keys(setup.colors)) gl.uniform3fv(loc[n], rgb[n] ?? [0.5, 0.5, 0.5]);
      for (const [n, f] of Object.entries(setup.floats)) gl.uniform1f(loc[n], f());
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return setup.moving ? setup.moving() : true;
    },
    stop() {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      gl = null;
    },
  };
}

/** The layer every shader background renders: a box for the fallback gradient and the canvas in it. */
function ShaderLayer({ name, canvasRef, colors, className, style }: { name: string; canvasRef: RefObject<HTMLCanvasElement | null>; colors: string[]; className?: string; style?: Vars }) {
  const vars: Vars = { ...style };
  colors.forEach((c, i) => (vars[`--hd-fx-c${i}`] = `var(--color-${c})`));
  return (
    <div aria-hidden="true" className={cx("hd-fx-bg", "hd-fx-shader", `hd-fx-${name}`, className)} style={vars}>
      <canvas ref={canvasRef} className="hd-fx-shader-canvas" />
    </div>
  );
}

/* ---------------------------------------------------------- Mesh gradient */

export interface MeshGradientProps {
  /** Up to four colour roles, laid out from the top-left corner clockwise. */
  colors?: string[];
  /** 1 is a slow drift; 0 holds still. */
  speed?: number;
  /** How far the colours fold into each other: 0 is a plain four-corner blend, 1 is silky folds. */
  warp?: number;
  /** How much of the page background shows through, 0 to 1. Lower is bolder. */
  softness?: number;
  /** Lean the folds towards the pointer. */
  interactive?: boolean;
  className?: string;
}

const MESH = `
uniform vec3 u_c0; uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3; uniform vec3 u_bg;
uniform float u_speed; uniform float u_warp; uniform float u_soft;
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  float t = u_time * 0.05 * u_speed;
  p += (u_mouse.xy - 0.5) * 0.35 * u_mouse.z;
  vec2 q = vec2(fbm(p * 1.1 + vec2(0.0, t)), fbm(p * 1.1 + vec2(5.2, -t)));
  vec2 r = vec2(fbm(p * 1.3 + 3.0 * q + vec2(1.7, 9.2) + t), fbm(p * 1.3 + 3.0 * q + vec2(8.3, 2.8) - t));
  vec2 s = clamp(uv + (r - 0.5) * 1.6 * u_warp, 0.0, 1.0);
  s = s * s * (3.0 - 2.0 * s);
  vec3 top = mix(u_c0, u_c1, s.x);
  vec3 bottom = mix(u_c3, u_c2, s.x);
  vec3 col = mix(bottom, top, s.y);
  float shade = fbm(p * 2.0 + 4.0 * r);
  col *= 0.86 + 0.28 * shade;
  col = mix(col, u_bg, u_soft * (0.55 + 0.45 * (1.0 - shade)));
  gl_FragColor = vec4(col + dither(), 1.0);
}`;

/**
 * Four colour roles folded into each other like silk, drifting slowly. A full background for a hero or
 * a band; with softness it fades into the page.
 */
export function MeshGradient({ colors = ["primary", "chart-4", "chart-3", "background"], speed = 1, warp = 1, softness = 0.35, interactive = true, className }: MeshGradientProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const roles = [0, 1, 2, 3].map((i) => colors[i % colors.length]);
  const props = useRef({ speed, warp, softness, interactive });
  props.current = { speed, warp, softness, interactive };
  useCanvasPainter(ref, () => glPainter(() => ref.current, {
    frag: MESH,
    colors: { u_c0: () => roles[0], u_c1: () => roles[1], u_c2: () => roles[2], u_c3: () => roles[3], u_bg: () => "background" },
    floats: { u_speed: () => props.current.speed, u_warp: () => props.current.warp, u_soft: () => Math.min(1, Math.max(0, props.current.softness)) },
    follow: interactive ? 0.04 : 0,
    moving: () => props.current.speed > 0,
  }), [roles.join(), interactive], { maxDpr: 1 });
  return <ShaderLayer name="mesh" canvasRef={ref} colors={roles} className={className} style={{ "--hd-fx-soft": softness }} />;
}

/* -------------------------------------------------------------- Light rays */

export interface LightRaysProps {
  /** The colour role of the light. */
  color?: string;
  /** Where the light comes from. */
  origin?: "top" | "top-left" | "top-right";
  /** 0 to 1. */
  intensity?: number;
  /** How far down the rays reach, as a share of the height. */
  reach?: number;
  /** 1 is a slow shimmer. */
  speed?: number;
  /** The source leans towards the pointer. */
  follow?: boolean;
  className?: string;
}

const RAYS = `
uniform vec3 u_c0; uniform float u_ox; uniform float u_intensity; uniform float u_reach; uniform float u_speed; uniform float u_follow;
void main() {
  vec2 frag = gl_FragCoord.xy;
  float ox = mix(u_ox, u_mouse.x, 0.45 * u_follow * u_mouse.z);
  vec2 o = vec2(ox * u_res.x, u_res.y * 1.12);
  vec2 d = frag - o;
  float ang = atan(d.x, -d.y);
  float dist = length(d) / u_res.y;
  float t = u_time * 0.12 * u_speed;
  float rays = 0.0;
  rays += pow(noise(vec2(ang * 9.0, t)), 3.0) * 0.9;
  rays += pow(noise(vec2(ang * 23.0 + 4.0, t * 1.7)), 4.0) * 0.6;
  rays += 0.5 + 0.5 * sin(ang * 31.0 + t * 2.0) * 0.25;
  float cone = smoothstep(1.25, 0.15, abs(ang));
  float fall = smoothstep(u_reach + 0.1, 0.0, dist) * smoothstep(0.0, 0.08, dist + 0.02);
  float glow = exp(-dist * 5.0) * 0.6;
  float a = clamp((rays * cone * fall + glow * cone) * u_intensity, 0.0, 1.0);
  a = clamp(a + dither() * 2.0, 0.0, 1.0);
  gl_FragColor = vec4(u_c0 * a, a);
}`;

/** Shafts of light falling from the top of the box, slowly shimmering. Over a dark band they glow; over light, they tint. */
export function LightRays({ color = "primary", origin = "top", intensity = 0.6, reach = 1, speed = 1, follow = true, className }: LightRaysProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ origin, intensity, reach, speed, follow });
  props.current = { origin, intensity, reach, speed, follow };
  useCanvasPainter(ref, () => glPainter(() => ref.current, {
    frag: RAYS,
    colors: { u_c0: () => color },
    floats: {
      u_ox: () => (props.current.origin === "top-left" ? 0.12 : props.current.origin === "top-right" ? 0.88 : 0.5),
      u_intensity: () => props.current.intensity,
      u_reach: () => props.current.reach,
      u_speed: () => props.current.speed,
      u_follow: () => (props.current.follow ? 1 : 0),
    },
    follow: 0.05,
  }), [color], { maxDpr: 1 });
  return <ShaderLayer name="rays" canvasRef={ref} colors={[color]} className={className} />;
}

/* -------------------------------------------------------------- Flow lines */

export interface FlowLinesProps {
  /** Two or three colour roles the lines run through, from the first line to the last. */
  colors?: string[];
  /** How many lines, up to 32. */
  lines?: number;
  /** How far the lines swing, as a share of the height. */
  amplitude?: number;
  /** Line width in CSS pixels. */
  width?: number;
  /** 1 is a slow flow. */
  speed?: number;
  /** The lines bend towards the pointer. */
  interactive?: boolean;
  className?: string;
}

const FLOW = `
uniform vec3 u_c0; uniform vec3 u_c1; uniform vec3 u_c2;
uniform float u_count; uniform float u_amp; uniform float u_width; uniform float u_speed; uniform float u_dpr;
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time * 0.25 * u_speed;
  vec3 acc = vec3(0.0);
  float alpha = 0.0;
  float edge = smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.82, uv.x);
  for (int i = 0; i < 32; i++) {
    float fi = float(i);
    if (fi >= u_count) break;
    float k = fi / max(1.0, u_count - 1.0);
    float y = mix(0.3, 0.7, k);
    y += u_amp * sin(uv.x * 3.2 + t + k * 2.6) * (0.6 + 0.4 * sin(t * 0.7 + k * 5.0));
    y += u_amp * 0.8 * (noise(vec2(uv.x * 2.2 - t * 0.6, k * 3.0 + t * 0.2)) - 0.5);
    float pull = exp(-pow((uv.x - u_mouse.x) * 4.0, 2.0)) * u_mouse.z;
    y = mix(y, u_mouse.y + (k - 0.5) * 0.12, pull * 0.55);
    float d = abs(uv.y - y) * u_res.y;
    float w = u_width * u_dpr;
    float line = smoothstep(w + 1.0, w * 0.25, d);
    float glow = exp(-d / (w * 6.0)) * 0.18;
    vec3 c = k < 0.5 ? mix(u_c0, u_c1, k * 2.0) : mix(u_c1, u_c2, k * 2.0 - 1.0);
    float a = (line * 0.85 + glow) * edge;
    acc += c * a;
    alpha += a;
  }
  // acc is already premultiplied; where lines overlap past full cover, scale back so nothing blows out.
  gl_FragColor = vec4(acc / max(alpha, 1.0), min(alpha, 1.0));
}`;

/** A bundle of thin lines that flow across the box like threads in a current, and gather where the pointer is. */
export function FlowLines({ colors = ["primary", "chart-5", "chart-3"], lines = 14, amplitude = 0.12, width = 1.2, speed = 1, interactive = true, className }: FlowLinesProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const roles = [0, 1, 2].map((i) => colors[Math.min(i, colors.length - 1)]);
  const props = useRef({ lines, amplitude, width, speed });
  props.current = { lines, amplitude, width, speed };
  useCanvasPainter(ref, () => glPainter(() => ref.current, {
    frag: FLOW,
    colors: { u_c0: () => roles[0], u_c1: () => roles[1], u_c2: () => roles[2] },
    floats: {
      u_count: () => Math.max(1, Math.min(32, Math.round(props.current.lines))),
      u_amp: () => props.current.amplitude,
      u_width: () => props.current.width,
      u_speed: () => props.current.speed,
      u_dpr: () => Math.min(2, window.devicePixelRatio || 1),
    },
    follow: interactive ? 0.06 : 0,
  }), [roles.join(), interactive]);
  return <ShaderLayer name="flow" canvasRef={ref} colors={roles} className={className} />;
}

/* --------------------------------------------------------------- Dot field */

export interface DotFieldProps {
  /** The colour role dots light up in near the pointer. */
  color?: string;
  /** Pixels between dots. */
  gap?: number;
  /** Dot radius at rest, in pixels. */
  size?: number;
  /** How far from the pointer dots grow and light, in pixels. */
  radius?: number;
  /** A click sends a ripple through the field. */
  ripple?: boolean;
  className?: string;
}

interface Ripple { x: number; y: number; t: number }

/**
 * A grid of dots that swell and take a colour around the pointer, and ripple out from a click. Drawn on
 * a 2D canvas; it sleeps whenever nothing is moving, so a still field costs nothing.
 */
export function DotField({ color = "primary", gap = 22, size = 1.4, radius = 140, ripple = true, className }: DotFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ gap, size, radius, ripple });
  props.current = { gap, size, radius, ripple };
  useCanvasPainter(ref, () => {
    let ctx: CanvasRenderingContext2D | null = null;
    let rest: RGB = [0.5, 0.5, 0.5], hot: RGB = [0.2, 0.3, 0.9];
    let ripples: Ripple[] = [];
    const glow = { x: 0, y: 0, a: 0 };
    const css = (c: RGB, a: number) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a.toFixed(3)})`;
    return {
      start(c) {
        ctx = c.getContext("2d");
        return !!ctx;
      },
      resize(s) {
        ctx?.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      },
      colors() {
        const c = ref.current;
        if (!c) return;
        rest = readRole(c, "border-strong");
        hot = readRole(c, color);
      },
      click(x, y, t) {
        if (!props.current.ripple) return;
        ripples.push({ x, y, t });
        if (ripples.length > 4) ripples.shift();
      },
      draw(t, s) {
        if (!ctx) return false;
        const { gap: g, size: r0, radius: R } = props.current;
        const px = s.pointer.x * s.w, py = s.pointer.y * s.h;
        glow.x += (px - glow.x) * 0.25;
        glow.y += (py - glow.y) * 0.25;
        glow.a += ((s.pointer.inside ? 1 : 0) - glow.a) * 0.15;
        ripples = ripples.filter((rp) => t - rp.t < 1.6);
        ctx.clearRect(0, 0, s.w, s.h);
        const ox = ((s.w % g) / 2) + g / 2, oy = ((s.h % g) / 2) + g / 2;
        for (let y = oy - g; y < s.h + g; y += g) {
          for (let x = ox - g; x < s.w + g; x += g) {
            let dx = 0, dy = 0, heat = 0;
            if (glow.a > 0.01) {
              const d = Math.hypot(x - glow.x, y - glow.y);
              if (d < R) heat = (1 - d / R) ** 2 * glow.a;
            }
            for (const rp of ripples) {
              const age = t - rp.t;
              const front = age * 520;
              const d = Math.hypot(x - rp.x, y - rp.y);
              const band = Math.exp(-(((d - front) / 34) ** 2)) * (1 - age / 1.6);
              if (band > 0.01 && d > 0.1) {
                dx += ((x - rp.x) / d) * band * 7;
                dy += ((y - rp.y) / d) * band * 7;
                heat = Math.max(heat, band);
              }
            }
            const rad = r0 * (1 + heat * 1.4);
            ctx.fillStyle = heat > 0.02 ? css([rest[0] + (hot[0] - rest[0]) * heat, rest[1] + (hot[1] - rest[1]) * heat, rest[2] + (hot[2] - rest[2]) * heat], 0.55 + 0.45 * heat) : css(rest, 0.55);
            ctx.beginPath();
            ctx.arc(x + dx, y + dy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return ripples.length > 0 || glow.a > 0.01 || s.pointer.inside;
      },
      stop() {
        ctx = null;
      },
    };
  }, [color]);
  return (
    <div aria-hidden="true" className={cx("hd-fx-bg", "hd-fx-dots", className)} style={{ "--hd-fx-c0": `var(--color-${color})` } as Vars}>
      <canvas ref={ref} className="hd-fx-shader-canvas" />
    </div>
  );
}
