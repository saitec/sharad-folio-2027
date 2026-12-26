// A tiny file server for ./out, so the checks open the same files visitors get. Pass a folder name to serve it from there.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".txt": "text/plain", ".xml": "application/xml" };
export const serve = (base = "", dir = "out") => new Promise((done) => {
  const s = createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (!p.startsWith(base)) return r.writeHead(404).end();
    p = normalize(p.slice(base.length)) || "/";
    if (p.endsWith("/")) p += "index.html";
    try { const f = await readFile(join(dir, p)); r.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(f); }
    catch { r.writeHead(404).end("not found"); }
  }).listen(0, "127.0.0.1", () => done({ url: `http://127.0.0.1:${s.address().port}${base}/`, close: () => s.close() }));
});
