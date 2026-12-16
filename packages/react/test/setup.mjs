// A browser-like page for the tests: jsdom plus the globals React DOM expects.
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
const { window } = dom;
for (const key of [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "Node",
  "Event",
  "KeyboardEvent",
  "MouseEvent",
  "localStorage",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "CSS",
]) {
  if (key === "navigator") Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
  else globalThis[key] = window[key] ?? globalThis[key];
}
if (!window.CSS || !window.CSS.escape) {
  globalThis.CSS = { escape: (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, (c) => "\\" + c) };
}
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { act } = React;

/** Renders an element into a fresh container and returns helpers. */
export function render(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(element));
  return {
    container,
    rerender: (el) => act(() => root.render(el)),
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

export function key(target, k, opts = {}) {
  act(() => {
    target.dispatchEvent(new window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...opts }));
  });
}

export function keyUp(target, k) {
  act(() => {
    target.dispatchEvent(new window.KeyboardEvent("keyup", { key: k, bubbles: true, cancelable: true }));
  });
}

export function click(target) {
  act(() => target.click());
}

/** Types into a React-controlled input by setting the value the way the browser does. */
export function type(input, value) {
  const proto = input.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

export function focus(el) {
  act(() => el.focus());
}

export function blur(el) {
  act(() => el.blur());
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export { React, act };
export const h = React.createElement;
