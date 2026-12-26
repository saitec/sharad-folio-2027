/**
 * The one orange ball. There is only ever one of it on the page.
 * A machine that can hold it signs up here. As you scroll, the ball leaves one and goes to the next.
 */
export type Dock = {
  el: HTMLElement;
  /** Where the ball sits, or where it should go in, and how big it is. In pixels of the window. */
  spot(): { x: number; y: number; r: number };
  take(x: number, y: number): void;
  drop(): void;
  /** It only comes here when asked, not because you scrolled past. */
  shy?: boolean;
};

const docks = new Set<Dock>();
let owner: Dock | null = null, going: Dock | null = null, flying = false, chosen: Dock | null = null;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const join = (d: Dock) => { docks.add(d); if (typeof window !== "undefined" && calm() && !d.shy) d.take(NaN, NaN); return () => { docks.delete(d); if (owner === d) owner = null; if (going === d) going = null; if (chosen === d) chosen = null; }; };
/** Send it somewhere in particular: a letter that was pressed. */
export const send = (d: Dock) => { chosen = d; };
/** Off to the top of the page, past everything. */
export const launch = () => { flying = true; chosen = null; };

/** Which one should have it: the one nearest the middle of the window. */
function wanted(): Dock | null {
  const mid = innerHeight * 0.5; let best: Dock | null = null, d0 = Infinity;
  if (flying) { if (scrollY > 40) return null; flying = false; }
  for (const d of docks) {
    if (d.shy && d !== chosen) continue;
    const b = d.el.getBoundingClientRect(), d1 = Math.max(0, b.top - mid, mid - b.bottom) + Math.abs(b.top + b.height / 2 - mid) * 0.001;
    if (d1 < d0) { d0 = d1; best = d; }
  }
  // A letter keeps the ball for as long as the letters are what you are looking at
  if (chosen && chosen.shy && best && !best.shy) { const b = chosen.el.getBoundingClientRect(); if (b.bottom > innerHeight * 0.12 && best.el.dataset.row === chosen.el.dataset.row) return chosen; if (b.bottom < 0) chosen = null; }
  return best;
}

export function run(el: HTMLElement) {
  if (calm()) return () => {};
  let raf = 0, last = 0, x = innerWidth / 2, y = -60, r = 12, vx = 0, vy = 0, sy = scrollY, seen = false, hang = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
    const by = scrollY - sy; sy = scrollY;
    const to = wanted();
    if (to !== (owner ?? going)) {
      if (owner) { const s = owner.spot(); x = s.x; y = s.y; r = s.r; vx = 0; vy = -260; owner.drop(); owner = null; show(true); }
      going = to; hang = 0;
    }
    if (owner) return;
    if (!going && !flying) return;
    y -= by * 0.55; // it half belongs to the page, half to the window
    const s = going ? going.spot() : { x: innerWidth / 2, y: innerHeight * 0.3, r }; hang += dt;
    // Keep it in sight while the next stop is still off the screen
    const far = s.y < 4 || s.y > innerHeight - 4, ty = far ? Math.min(innerHeight * 0.86, Math.max(innerHeight * 0.14, s.y)) : s.y;
    const k = 70 + Math.min(1, hang) * 150, c = 2 * Math.sqrt(k) * 0.74;
    vx += ((s.x - x) * k - vx * c) * dt; vy += ((ty - y) * k - vy * c) * dt; x += vx * dt; y += vy * dt; r += (s.r - r) * (1 - Math.exp(-dt * 7));
    place();
    if (going && !far && Math.hypot(s.x - x, s.y - y) < Math.max(10, s.r * 0.9) && hang > 0.12) { owner = going; going = null; show(false); owner.take(x, y); }
  };
  const show = (v: boolean) => { if (v !== seen) { seen = v; el.style.visibility = v ? "visible" : "hidden"; } };
  const place = () => { show(true); const f = Math.min(0.22, Math.hypot(vx, vy) / 9000), a = Math.atan2(vy, vx); el.style.transform = `translate(${x}px, ${y}px) rotate(${a}rad) scale(${(r / 60) * (1 + f)}, ${(r / 60) * (1 - f * 0.7)}) rotate(${-a}rad)`; };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
