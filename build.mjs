import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, "dist");
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(path.join(root, "styles.css"), path.join(dist, "styles.css"));

const html = await readFile(path.join(root, "index.html"), "utf8");
await writeFile(
  path.join(dist, "index.html"),
  html.replace('<script type="module" src="./app.js"></script>', '<script src="./app.js"></script>'),
  "utf8"
);

const coreSource = (await readFile(path.join(root, "dialogue-core.mjs"), "utf8"))
  .replace(/^export\s+/gm, "");
const appSource = (await readFile(path.join(root, "app.js"), "utf8"))
  .replace(/^import\s+\{[^}]+\}\s+from\s+"\.\/dialogue-core\.mjs";\s*/m, "");

await writeFile(
  path.join(dist, "app.js"),
  `(() => {\n"use strict";\n${coreSource}\n${appSource}\n})();\n`,
  "utf8"
);

console.log(`Built file-openable app in ${dist}`);
