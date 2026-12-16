// Copies the stylesheet and the design tokens into dist, so the package ships both.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
mkdirSync(join(root, "dist"), { recursive: true });
copyFileSync(join(root, "src/styles.css"), join(root, "dist/styles.css"));
copyFileSync(join(root, "../../skills/hyperdesign/tokens/tokens.css"), join(root, "dist/tokens.css"));
