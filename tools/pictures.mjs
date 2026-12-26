// Retakes the share picture and everything in docs/: npm run build && node tools/pictures.mjs
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const s = await serve(), b = await chromium.launch();
const parts = { top: "The top", aistudio: "AiStudio", tower: "Tower", vegah: "Vegah", optiver: "Optiver", goldman: "Goldman", paper: "This or that", about: "About", contact: "Say hello" };
const looks = { light: [{ width: 1440, height: 900 }, "light"], dark: [{ width: 1440, height: 900 }, "dark"], phone: [{ width: 390, height: 844 }, "light"] };
rmSync("docs", { recursive: true, force: true }); mkdirSync("docs/screens", { recursive: true });
for (const [look, [viewport, theme]] of Object.entries(looks)) {
  const p = await b.newPage({ viewport, deviceScaleFactor: 2 }); await p.addInitScript((t) => localStorage.setItem("theme", t), theme); await p.goto(s.url, { waitUntil: "load" });
  for (const id of Object.keys(parts)) {
    if (id === "aistudio") await p.addStyleTag({ content: ".top { display: none !important }" }); // the menu slides back in after a jump
    await p.evaluate((q) => document.querySelector(q).scrollIntoView({ behavior: "instant" }), "#" + id); await p.waitForTimeout(3600);
    if (id === "paper") { for (let i = 0; i < 7; i++) { await p.locator(".beam button").nth(i % 2).press("Enter"); await p.waitForTimeout(760); } await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(1500); }
    await p.screenshot({ path: `docs/screens/${id}-${look}.jpg`, type: "jpeg", quality: 80 });
  }
  await p.close(); console.log(look);
}
copyFileSync("docs/screens/top-light.jpg", "docs/top-light.jpg"); copyFileSync("docs/screens/top-dark.jpg", "docs/top-dark.jpg");
writeFileSync("docs/gallery.md", "# Every part of the page\n\nMade by `node tools/pictures.mjs`. Don't edit this by hand.\n\n" + Object.entries(parts).map(([id, n]) => `## ${n}\n\n| Light | Dark | Phone |\n| --- | --- | --- |\n| ![${n}, light](screens/${id}-light.jpg) | ![${n}, dark](screens/${id}-dark.jpg) | ![${n}, on a phone](screens/${id}-phone.jpg) |\n`).join("\n"));
const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(s.url, { waitUntil: "load" });
await p.addStyleTag({ content: ".top, .hero .words { display: none !important } .hero { min-height: 630px !important; height: 630px; padding: 50px 56px 44px !important; grid-template: 1fr auto / 1fr !important } .letters { width: 1080px !important } .line { max-width: none !important; font-size: 118px !important; text-align: center }" });
await p.waitForTimeout(4200); await p.screenshot({ path: "public/og.jpg", type: "jpeg", quality: 88 });
await b.close(); s.close();
