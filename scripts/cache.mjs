import fs from "node:fs";
import { createHash } from "node:crypto";
const assets = [
  "/",
  ...fs
    .readdirSync("out", { recursive: true })
    .filter(
      (p) =>
        /\.(woff2|png|svg|css|js|webmanifest)$/.test(p) &&
        !p.includes("404") &&
        p !== "sw.js",
    )
    .map((p) => "/" + p),
];
const hash = createHash("sha256");
for (const p of assets)
  hash
    .update(p)
    .update(fs.readFileSync("out" + (p === "/" ? "/index.html" : p)));
const sw = fs.readFileSync("scripts/worker.js", "utf8");
fs.writeFileSync(
  "out/sw.js",
  "const FILES=" +
    JSON.stringify(assets) +
    ',KEY="sawitplan-' +
    hash.update(sw).digest("hex").slice(0, 14) +
    '";\n' +
    sw,
);
