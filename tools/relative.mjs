// Makes a copy of ./out that works from any folder, with no server settings: node tools/relative.mjs <folder>
import { cpSync, readdirSync, readFileSync, writeFileSync, rmSync, renameSync } from "node:fs";
import { join } from "node:path";
const to = process.argv[2];
if (!to) throw new Error("Say which folder to write to");
cpSync("out", to, { recursive: true });
for (const f of readdirSync(to, { recursive: true }).filter((f) => /\.(html|js|css)$/.test(f))) {
  const p = join(to, f), s = readFileSync(p, "utf8"), up = f.endsWith(".css") ? null : "./";
  if (!up) continue;
  const n = s.replaceAll('"/_next/', '"./_next/').replaceAll('\\"/_next/', '\\"./_next/').replace(/(["'(`]|\\")\/(toys|me|icon|og)([./])/g, "$1./$2$3");
  if (n !== s) writeFileSync(p, n);
}
for (const f of ["404.html", "404", "_not-found"]) rmSync(join(to, f), { recursive: true, force: true });
// some hosts keep names that start with _ for themselves
renameSync(join(to, "_next"), join(to, "next"));
for (const f of readdirSync(to, { recursive: true }).filter((f) => /\.(html|js|css)$/.test(f))) writeFileSync(join(to, f), readFileSync(join(to, f), "utf8").replaceAll("_next/", "next/"));
rmSync(join(to, "_not-found.html"), { force: true });
