// Pictures of every section: node tools/shots.mjs [laptop|phone|small|wide] [light|dark] [css selector ...]
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [size = "laptop", theme = "light", ...only] = process.argv.slice(2);
const view = { laptop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, tablet: { width: 820, height: 1180 }, wide: { width: 1920, height: 1080 } }[size];
const s = await serve(), b = await chromium.launch(), p = await b.newPage({ viewport: view, deviceScaleFactor: +(process.env.DPR ?? 1), hasTouch: size === "phone" || size === "small" });
p.on("pageerror", (e) => console.log("ERROR", e.message));
await p.addInitScript((t) => localStorage.setItem("theme", t), theme);
await p.goto(s.url, { waitUntil: "load" }); const dir = process.env.SHOTS ?? "shots"; mkdirSync(dir, { recursive: true });
for (const q of only.length ? only : ["#top", "#aistudio", "#tower", "#vegah", "#optiver", "#goldman", "#paper", "#about", "#contact"]) {
  const box = await p.locator(q).first().evaluate((e) => ({ y: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight })), n = Math.max(1, Math.ceil((box.h - view.height * 0.12) / view.height));
  for (let i = 0; i < n; i++) {
    await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), n === 1 ? box.y : box.y + (i * (box.h - view.height)) / (n - 1));
    await p.waitForTimeout(+(process.env.WAIT ?? 2600));
    await p.screenshot({ path: `${dir}/${size}-${theme}-${q.replace(/\W/g, "")}${n > 1 ? i : ""}.jpg`, quality: 88, type: "jpeg" });
  }
}
await b.close(); s.close();
