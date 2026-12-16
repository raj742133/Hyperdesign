// Runs at build time: renders a page to HTML so it reads before the script loads.
import { renderToString } from "react-dom/server";
import { App, type Site } from "./app.js";

export function render(site: Site): string {
  return renderToString(<App site={site} />);
}
