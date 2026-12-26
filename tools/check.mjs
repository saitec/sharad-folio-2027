// Opens the built site like a visitor and tries things. `npm run build` first.
// node tools/check.mjs          everything
// node tools/check.mjs theme    only the checks whose name contains "theme"
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.env.NEXT_PUBLIC_BASE ?? "", only = process.argv[2] ?? "";
const words = readFileSync("content/site.ts", "utf8");
const s = await serve(base), b = await chromium.launch();
const ok = (v, why) => { if (!v) throw new Error(why); };
const until = async (p, f, why, arg) => { try { await p.waitForFunction(f, arg, { timeout: 12000 }); } catch { throw new Error(why); } };
const go = (p, sel) => p.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), sel);

const live = (p, m) => until(p, (q) => document.querySelector(q + " canvas").dataset.live !== undefined, `${m} never loaded`, `[data-machine="${m}"]`);
const num = (p, m) => p.evaluate((m) => +document.querySelector(`[data-machine="${m}"]`).dataset.p, m);
const swing = async (p, m, ms, was) => { const seen = was === undefined ? [] : [was]; // `was` is from before the press
  for (let t = 0; t < ms; t += 50) { seen.push(await num(p, m)); await p.waitForTimeout(50); } return Math.max(...seen) - Math.min(...seen); };
const JOBS = [["aistudio", "funnel"], ["tower", "tower"], ["vegah", "galton"], ["optiver", "delta"], ["goldman", "abacus"]], LOOSE = [...JOBS, ["about", "pit"]];
const LETTERS = ["s", "h", "a", "r", "a", "d"];

const checks = {
  async "every baked picture is there"() {
    let n = 0; const there = (f) => { n++; ok(existsSync(`out/toys/${f}.webp`), `missing ${f}.webp`); };
    for (const [toy, parts] of Object.entries(JSON.parse(readFileSync("lib/toys.json", "utf8")))) for (const [part, l] of Object.entries(parts)) if (part !== "info") { if (part === "body") { if (toy !== "rail") there(toy); } there(`${toy}-${part}`); if (l.glow) there(`${toy}-${part}-glow`); }
    ok(n > 50, `only ${n} pictures listed`);
  },
  async "words: no long dashes, no guessed pronouns"() {
    const said = words.replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, "");
    ok(!/\u2014|\u2013/.test(said), "there is a long dash in content/site.ts"); ok(!/\b(he|him|his|she|her|hers)\b/i.test(said), "a pronoun Sharad has not told us");
  },
  async "opens in light, with no errors, even when the computer is dark"(open) {
    const p = await open({ colorScheme: "dark" });
    ok((await p.evaluate(() => document.documentElement.dataset.theme)) === "light", "did not start in light");
    for (const q of ["#aistudio", "#tower", "#vegah", "#optiver", "#goldman", "#paper", "#about", "#contact"]) { await go(p, q); await p.waitForTimeout(250); }
  },
  async "typing sharad works, dahras does not"(open) {
    const p = await open(), hint = () => p.textContent(".hero .how"); await live(p, "letter-d");
    await p.keyboard.type("dahras", { delay: 60 }); await p.waitForTimeout(400); ok((await hint()).startsWith("There's one"), "it accepted dahras");
    await p.keyboard.type("sharad", { delay: 90 }); await until(p, () => document.querySelector(".hero .how").textContent.startsWith("That's the name"), "typing the name got no answer");
  },
  async "there is never more than one orange ball, and it follows you down"(open) {
    const p = await open(), where = () => p.evaluate(() => {
      const fly = getComputedStyle(document.querySelector(".ball")).visibility === "visible", held = [...document.querySelectorAll(".machine")].filter((m) => m.dataset.ball === "").map((m) => m.dataset.machine), stops = [...document.querySelectorAll(".stop[data-on]")].map((e) => e.closest("section").id);
      return { n: (fly ? 1 : 0) + held.length + stops.length, at: held[0] ?? stops[0] ?? "air" }; });
    await live(p, "letter-a"); await until(p, () => document.querySelector('[data-ball]')?.dataset.machine === "letter-a", "it never got into the name");
    for (const [id, m] of [...JOBS, ["paper .big", "paper"], ["about", "pit"], ["contact", "spring"], ["tower", "tower"]]) {
      await p.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "smooth" }), `#${id}`);
      let at; for (let t = 0; t < 7000; t += 100) { const w = await where(); ok(w.n <= 1, `${w.n} orange balls on the way to ${id}`); at = w.at; if (at === m && t > 1500) break; await p.waitForTimeout(100); }
      ok(at === m, `at ${id} it is in ${at}`);
    }
  },
  async "pressing a letter sends the ball there"(open) {
    const p = await open(); await live(p, "letter-s"); await until(p, () => document.querySelector('[data-ball]'), "it never landed");
    await p.click('[data-machine="letter-s"]'); await until(p, () => document.querySelector('[data-ball]')?.dataset.machine === "letter-s", "it did not go to the S");
  },
  async "theme switch works and is remembered"(open) {
    const p = await open(); await p.click('[data-machine="toggle"]');
    await until(p, () => document.documentElement.dataset.theme === "dark", "did not go dark"); await p.reload();
    ok((await p.evaluate(() => document.documentElement.dataset.theme)) === "dark", "forgot the theme");
  },
  async "the machines answer"(open) {
    const p = await open();
    for (const [, m] of LOOSE) {
      const sel = `[data-machine="${m}"]`; await go(p, sel); await live(p, m); await p.waitForTimeout(500);
      if (m !== "tower" && m !== "pit") ok((await swing(p, m, 1300)) > 0.02, `${m} just sits there`);
      await p.focus(sel); const was = await num(p, m); await p.keyboard.press("Enter"); ok((await swing(p, m, 1200, was)) > 0.3, `${m} did nothing when pressed`);
    }
    await go(p, '[data-machine="spring"]'); await live(p, "spring"); await p.hover('[data-machine="spring"]'); await p.mouse.down(); await p.waitForTimeout(600); ok((await num(p, "spring")) < -6, "the spring did not go down"); await p.mouse.up();
    await until(p, () => scrollY < 60, "it did not take us to the top");
  },
  async "the reaction test tells the truth"(open) {
    const p = await open(), out = () => p.textContent(".score output"); await go(p, '[data-machine="tower"]'); await live(p, "tower"); await p.waitForTimeout(400);
    await p.focus('[data-machine="tower"]'); await p.keyboard.press("Enter"); ok((await out()) === "Wait for it", "it did not start"); await p.waitForTimeout(250); await p.keyboard.press("Enter"); ok((await out()) === "Too soon", "it let us cheat");
    await p.keyboard.press("Enter"); const ms = await p.evaluate(() => new Promise((r) => { const o = document.querySelector(".score output"), b = document.querySelector('[data-machine="tower"]'); const look = () => { if (o.textContent !== "Now") return requestAnimationFrame(look); const t = performance.now(); setTimeout(() => { b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); r(performance.now() - t); }, 150); }; look(); }));
    await p.waitForTimeout(200); const said = parseInt(await out()); ok(Math.abs(said - ms) < 60, `waited ${Math.round(ms)}, it said ${said}`);
    await p.keyboard.press("Enter"); await until(p, () => document.querySelector(".score output").textContent === "Gone", "it never fell past");
  },
  async "the abacus tells the time"(open) {
    const p = await open({ timezoneId: "Asia/Dubai" }); await go(p, '[data-machine="abacus"]'); await live(p, "abacus"); await p.waitForTimeout(3500);
    const [a, b2] = [await num(p, "abacus"), (await p.waitForTimeout(1300), await num(p, "abacus"))]; ok(a !== b2, "the seconds stand still");
  },
  async "seven choices make a ranking, and it is the right one"(open) {
    const p = await open(), taste = ["teal", "pink", "lemon", "jade", "sky", "violet", "lime", "cobalt"]; await go(p, ".game");
    for (let i = 0; i < 7; i++) {
      const names = await p.$$eval(".beam button", (b) => b.map((e) => e.getAttribute("aria-label"))), side = taste.indexOf(names[0]) < taste.indexOf(names[1]) ? 0 : 1;
      await p.locator(".beam button").nth(side).press("Enter"); await p.waitForTimeout(760);
    }
    await until(p, () => document.querySelector(".verdict").textContent.startsWith("You're a teal person"), "it did not find the favourite");
    const order = (await p.getAttribute(".rail", "aria-label")).replace("Your order: ", "").split(", "); ok(order[0] === "teal" && order.length === 8, `the rail says ${order}`);
    await p.waitForTimeout(1200); const [r, g, b1] = await p.evaluate(() => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = getComputedStyle(document.querySelector("#paper")).backgroundColor; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; });
    ok(Math.abs(r - 95) + Math.abs(g - 214) + Math.abs(b1 - 207) < 12, `the room is ${r},${g},${b1}`);
    await p.click(".verdict .go"); await until(p, () => document.querySelector(".verdict").textContent.startsWith("7 more"), "it did not start again");
  },
  async "each moment has its own sound, and scrolling has none"(open) {
    const p = await open({ ears: true }), heard = () => p.evaluate(() => window.__heard.map((h) => h.join())), seen = new Map();
    const one = async (what, act, wait = 500, same) => { const n = (await heard()).length; await act(); await p.waitForTimeout(wait); const h = (await heard()).slice(n); ok(h.length === 1, `${what} made ${h.length} sounds`); if (!same) ok(!seen.has(h[0]), `${what} sounds the same as ${seen.get(h[0])}`); seen.set(h[0], what); };
    for (const q of [...JOBS.map((j) => "#" + j[0]), "#paper", "#about", "#contact", "#top"]) { await go(p, q); await p.waitForTimeout(1300); }
    ok((await heard()).length === 0, "it made a sound by itself");
    for (const i of [5, 4, 3, 2, 1, 0]) await one(`letter ${LETTERS[i]}`, () => p.click(`.letters .machine >> nth=${i}`));
    for (const [id, m] of LOOSE) { await go(p, `#${id} .machine`); await p.waitForTimeout(1200); await one(m, () => p.click(`[data-machine="${m}"]`)); }
    await go(p, ".scales"); await p.waitForTimeout(300); await one("a marble", () => p.click(".beam button >> nth=0"));
    await go(p, '[data-machine="spring"]'); await p.waitForTimeout(300); await one("the spring", () => p.click('[data-machine="spring"]'), 1500);
    await p.waitForTimeout(1500); await one("the light switch", () => p.click('[data-machine="toggle"]'), 1200);
  },
  async "sound can be turned off, and stays off"(open) {
    const p = await open({ ears: true }), n = () => p.evaluate(() => window.__heard.length); await p.click(".hush"); await p.waitForTimeout(400); ok((await n()) === 0, "turning it off was loud");
    for (let i = 0; i < 2; i++) { await p.click('[data-machine="letter-h"]'); await p.keyboard.type("sh"); await p.waitForTimeout(400); ok((await n()) === 0, "it still sounds"); ok((await p.getAttribute(".hush", "aria-pressed")) === "false", "the button does not show it"); if (!i) await p.reload({ waitUntil: "load" }); }
  },
  async "nothing pushes the page sideways, and no words are cut off"(open) {
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
      const p = await open({ viewport: { width, height } });
      const bad = await p.evaluate(() => { scrollTo(999, 0); const o = Math.max(scrollX, document.documentElement.scrollWidth - innerWidth); if (o > 0) return `${o}px too wide`; for (const e of document.querySelectorAll("h2, .line, p, .button, .top > :not(.switch)")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 2 || r.left < -12)) return `"${e.textContent.slice(0, 20)}" runs off the side`; } });
      ok(!bad, `${bad} at ${width}`); await p.context().close();
    }
  },
  async "less motion means it holds still"(open) {
    const p = await open({ reducedMotion: "reduce" });
    for (const m of ["letter-s", "funnel", "galton", "delta", "abacus"]) { await go(p, `[data-machine="${m}"]`); await live(p, m); await p.waitForTimeout(300); ok((await swing(p, m, 1300)) === 0, `${m} kept moving`); }
  },
  async "still readable without JavaScript"(open) {
    const p = await open({ javaScriptEnabled: false }); ok(await p.isVisible(".line"), "no headline"); ok(await p.isVisible("text=Message Sharad"), "no way to reach Sharad"); ok(await p.isVisible('[data-machine="letter-s"] img'), "no letters");
  },
};

const run = async ([name, f]) => {
  const errors = [], pages = [];
  const open = async ({ ears, ...o } = {}) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(); pages.push(c);
    p.setDefaultTimeout(15000);
    if (ears) await p.addInitScript(() => { // one panner per sound, then the pitches and noises it is made of
      window.__heard = []; const pan = BaseAudioContext.prototype.createStereoPanner, set = AudioParam.prototype.setValueAtTime, buf = Object.getOwnPropertyDescriptor(AudioBufferSourceNode.prototype, "buffer");
      BaseAudioContext.prototype.createStereoPanner = function () { window.__heard.push([]); return pan.call(this); };
      AudioParam.prototype.setValueAtTime = function (v, t) { if (v > 20) window.__heard.at(-1)?.push(Math.round(v)); return set.call(this, v, t); };
      Object.defineProperty(AudioBufferSourceNode.prototype, "buffer", { ...buf, set(b) { window.__heard.at(-1)?.push("b" + b.length); buf.set.call(this, b); } });
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await p.goto(s.url, { waitUntil: "load" });
    return p;
  };
  try { await f(open); if (errors.length) throw new Error([...new Set(errors)].slice(0, 3).join(" | ")); console.log("ok   ", name); return 0; }
  catch (e) { console.log("FAIL ", name, "\n      ", e.message.split("\n")[0]); return 1; }
  finally { await Promise.all(pages.map((c) => c.close().catch(() => {}))); } // or they go on playing behind the next check
};

// These watch things move, so they get the computer to themselves
const heavy = ["the machines answer", "there is never more than one orange ball, and it follows you down", "the reaction test tells the truth"];
const all = Object.entries(checks).filter(([n]) => n.includes(only)), queue = all.filter(([n]) => !heavy.includes(n));
let bad = 0;
const work = async (q) => { while (q.length) { const n = await run(q.shift()); bad += n; } };
await Promise.all([queue, queue, queue].map(work));
await work(all.filter(([n]) => heavy.includes(n)));
await b.close(); s.close();
console.log(bad ? `\n${bad} failed` : "\nAll good.");
process.exit(bad ? 1 : 0);
