// Runs in the browser: reads the page's data and renders it over the HTML the build wrote.
import { createRoot } from "react-dom/client";
import { App, type Site } from "./app.js";

const site = JSON.parse(document.getElementById("hd-docs-data")!.textContent!) as Site;
site.search = (window as unknown as { HD_DOCS_SEARCH: Site["search"] }).HD_DOCS_SEARCH || [];
const root = document.getElementById("app")!;
createRoot(root).render(<App site={site} />);
if (location.hash) requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView());
