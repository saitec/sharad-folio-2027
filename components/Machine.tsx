"use client";

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";
import { asset } from "@/lib/asset";
import { body, sheet, size, type MachineName } from "@/lib/machines";
import { join, launch, send, type Dock } from "./ball";
import { rigs, type Pen, type Say, type World } from "./rigs";

export type MachineHandle = { press(): void; release(): void; tap(): void; fetch(): void };
type Props = {
  name: MachineName; label: string; className?: string; style?: CSSProperties; sound?: string; row?: string;
  on?: boolean; eager?: boolean; shy?: boolean; ref?: Ref<MachineHandle>; onPress?: (e: { x: number; y: number }) => void; onSay?: Say;
};

/** One clear machine: a pile of baked pictures, moved about by its rig. The page shows through by itself. */
export function Machine({ name, label, className = "", style, sound, row, on, eager, shy, ref, onPress, onSay }: Props) {
  const root = useRef<HTMLButtonElement>(null), canvas = useRef<HTMLCanvasElement>(null), m = useRef<ReturnType<typeof run> | null>(null), say = useRef(onSay);
  const [w, h] = size[name], b = body(name), box = { width: `${(b.w / w) * 100}%`, height: `${(b.h / h) * 100}%` };
  useEffect(() => { say.current = onSay; });
  useEffect(() => { const r = (m.current = run(name, canvas.current!, root.current!, !!shy, (...a) => say.current?.(...a))); return () => { r.dispose(); m.current = null; }; }, [name, shy]);
  useEffect(() => { m.current?.turn(!!on); }, [on]);
  const act = { press: () => m.current?.press(), release: () => m.current?.release(), tap: () => m.current?.tap(), fetch: () => m.current?.fetch() };
  useImperativeHandle(ref, () => act);
  return (
    <button
      ref={root} type="button" aria-label={label} aria-pressed={on} className={`machine ${className}`} style={{ aspectRatio: `${w} / ${h}`, ...style }} data-machine={name} data-row={row} data-sound={sound ?? name}
      onPointerDown={(e) => { if (e.button === 0) { if (name === "spring") e.currentTarget.setPointerCapture(e.pointerId); act.press(); onPress?.({ x: e.clientX, y: e.clientY }); } }}
      onPointerUp={act.release} onPointerCancel={act.release}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") m.current?.over(true); }} onPointerLeave={() => { m.current?.over(false); act.release(); }}
      onClick={(e) => { if (e.detail === 0) { act.tap(); const r = e.currentTarget.getBoundingClientRect(); onPress?.({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); } }}
    >
      <img src={asset(`/toys/${name}.webp`)} alt="" draggable={false} style={box} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
      <canvas ref={canvas} width={2} height={2} style={box} aria-hidden />
    </button>
  );
}

const mouse = { x: 0, y: 0, here: false };
if (typeof window !== "undefined") {
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.here = e.pointerType !== "touch"; }, { passive: true });
  addEventListener("pointerdown", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
}
const pics: Record<string, Promise<HTMLImageElement>> = {}, got: Record<string, HTMLImageElement> = {};
// A busy browser may refuse to decode early. It can still draw the picture, so that is no reason to stop.
const picture = (f: string) => (pics[f] ??= (async () => { const i = new Image(); await new Promise((yes, no) => { i.onload = yes; i.onerror = no; i.src = asset(`/toys/${f}.webp`); }); await i.decode().catch(() => {}); return (got[f] = i); })());

function run(name: MachineName, canvas: HTMLCanvasElement, root: HTMLElement, shy: boolean, say: Say) {
  const rig = rigs[name](say), [W, H] = size[name], { w: BW, h: BH } = body(name), ctx = canvas.getContext("2d")!;
  const need = [name, ...rig.uses].flatMap((t) => Object.entries(sheet[t]).filter(([k]) => k !== "info").map(([k, l]) => ({ f: `${t}-${k}`, l })));
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), isDark = () => document.documentElement.dataset.theme === "dark";
  const w: World = { mx: 0, my: 0, dx: 0, dy: 0, near: false, held: false, over: false, on: false, dark: isDark() ? 1 : 0, jolt: 0, calm: calm.matches, time: 0, has: false };
  let ready = false, lit = false, raf = 0, last = 0, top = NaN, seen = false, shown = false, dead = false, down = 0, k = 1, quiet = 0;
  const timers = new Set<number>();
  const later = (f: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };

  let loading = false;
  const load = async () => {
    if (loading) return; loading = true;
    try { await Promise.all(need.map((n) => picture(n.f))); } catch { return; } // the plain picture stays up
    if (dead) return;
    ready = true; paint(); canvas.dataset.live = ""; wake(); if (isDark()) light(); else later(light, 1500);
  };
  const light = async () => { // the lamps are pictures of their own, and come second
    if (lit) return; lit = true;
    await Promise.all(need.filter((n) => n.l.glow).map((n) => picture(n.f + "-glow").catch(() => {})));
    if (!dead) { paint(); wake(); }
  };

  const pen: Pen = (set, layer, x = 0, y = 0, o = {}) => {
    const l = sheet[set][layer], f = `${set}-${layer}`, i = got[f], g = got[f + "-glow"]; if (!i) return;
    ctx.setTransform(k, 0, 0, k, (BW / 2 + x) * k, (BH / 2 - y) * k); if (o.turn) ctx.rotate(-o.turn); if (o.sx || o.sy) ctx.scale(o.sx ?? 1, o.sy ?? 1);
    ctx.globalAlpha = o.alpha ?? 1; ctx.drawImage(i, -l.w / 2, -l.h / 2, l.w, l.h);
    if (g && o.light && o.light > 0.01) { ctx.globalCompositeOperation = "lighter"; for (let q = o.light * (o.alpha ?? 1); q > 0.01; q -= 1) { ctx.globalAlpha = Math.min(1, q); ctx.drawImage(g, -l.w / 2, -l.h / 2, l.w, l.h); } ctx.globalCompositeOperation = "source-over"; }
    ctx.globalAlpha = 1;
  };
  const paint = () => {
    if (!ready || canvas.width < 3) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); k = canvas.width / BW; rig.draw(pen, w); root.dataset.p = rig.p().toFixed(3);
  };
  const tick = (now: number) => {
    raf = 0; const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
    const b = root.getBoundingClientRect(), s = W / b.width, mx = (mouse.x - b.left) * s - W / 2, my = H / 2 - (mouse.y - b.top) * s;
    w.near = mouse.here; w.dx = mx - w.mx; w.dy = my - w.my; w.mx = mx; w.my = my;
    const moved = Number.isNaN(top) ? 0 : b.top - top; top = b.top; w.jolt += ((Math.abs(moved) < 300 ? moved : 0) - w.jolt) * 0.5; // scrolling shakes them
    const to = isDark() ? 1 : 0, fading = Math.abs(to - w.dark) > 0.004; w.dark = w.calm || !fading ? to : w.dark + (to - w.dark) * (1 - Math.exp(-dt * 7)); w.time += w.calm ? 0 : dt;
    const busy = rig.step(dt, w); paint();
    quiet = busy || fading || w.over || Math.abs(w.jolt) > 0.2 ? 0 : quiet + dt;
    if (quiet < 0.4 && seen && !dead) raf = requestAnimationFrame(tick);
  };
  const wake = () => { quiet = 0; if (ready && seen && !raf && !dead) { last = 0; top = NaN; raf = requestAnimationFrame(tick); } };

  const fit = new ResizeObserver(() => { const q = Math.min(2 * BW, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2))); if (q > 2 && q !== canvas.width) { canvas.width = q; canvas.height = Math.round((q * BH) / BW); paint(); } });
  fit.observe(canvas);
  // A quick jump down the page can report twice at once. Only the last report is true.
  const near = new IntersectionObserver((all) => { const e = all[all.length - 1]; if (e.isIntersecting) { load(); near.disconnect(); } }, { rootMargin: "1200px" }); near.observe(root);
  const view = new IntersectionObserver((all) => { const e = all[all.length - 1];
    seen = e.isIntersecting; wake();
    if (e.intersectionRatio > 0.6 && !shown && !w.calm && rig.shows) { shown = true; later(() => { if (!w.held && !w.over) act.tap(); }, 900); } // it shows what it does, once
  }, { threshold: [0, 0.65] }); view.observe(root);
  const theme = new MutationObserver(() => { light(); wake(); }); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const scrolled = () => { if (seen) wake(); }; addEventListener("scroll", scrolled, { passive: true });
  const still = () => { w.calm = calm.matches; wake(); }; calm.addEventListener("change", still);

  const dock: Dock | null = rig.spot ? {
    el: root, shy,
    spot() { const b = root.getBoundingClientRect(), s = b.width / W, [x, y, r] = rig.spot!(w); return { x: b.left + b.width / 2 + x * s, y: b.top + b.height / 2 - y * s, r: r * s }; },
    take(x, y) { const b = root.getBoundingClientRect(), s = W / b.width; w.has = true; root.dataset.ball = ""; rig.take?.(...(Number.isNaN(x) ? [NaN, NaN] : [(x - b.left) * s - W / 2, H / 2 - (y - b.top) * s]) as [number, number]); paint(); wake(); },
    drop() { w.has = false; delete root.dataset.ball; rig.drop?.(); paint(); wake(); },
  } : null;
  const leave = dock ? join(dock) : null;

  const act = {
    turn(v: boolean) { w.on = v; wake(); },
    over(v: boolean) { w.over = v; wake(); },
    press() { w.held = true; down = performance.now(); rig.press(w); wake(); },
    release() { if (w.held) later(() => { w.held = false; rig.release?.(w, launch); wake(); }, Math.max(0, 120 - (performance.now() - down))); },
    tap() { act.press(); later(() => act.release(), name === "spring" ? 320 : 150); },
    fetch() { if (dock) send(dock); },
    dispose() { dead = true; leave?.(); cancelAnimationFrame(raf); timers.forEach(clearTimeout); fit.disconnect(); near.disconnect(); view.disconnect(); theme.disconnect(); removeEventListener("scroll", scrolled); calm.removeEventListener("change", still); },
  };
  return act;
}
