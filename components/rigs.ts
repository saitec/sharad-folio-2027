import { toys, type MachineName } from "@/lib/machines";
import { Tub, type Bit } from "./tub";

/** What a machine is told each step: where the pointer is in its own units (y goes up), and what the page is doing. */
export type World = { mx: number; my: number; dx: number; dy: number; near: boolean; held: boolean; over: boolean; on: boolean; dark: number; jolt: number; calm: boolean; time: number; /** it has the orange ball */ has: boolean };
export type Pen = (set: string, layer: string, x?: number, y?: number, o?: { turn?: number; sx?: number; sy?: number; alpha?: number; light?: number }) => void;
export type Say = (what: "wait" | "soon" | "go" | "missed" | "caught" | "ready" | "up", n?: number) => void;
export type Rig = {
  /** Sets of pictures it borrows. */
  uses: string[];
  /** Moves time on. Says whether anything is still going. */
  step(dt: number, w: World): boolean;
  draw(pen: Pen, w: World): void;
  press(w: World): void;
  release?(w: World, launch: () => void): void;
  /** One number that moves when the machine does. The checks read it. */
  p(): number;
  /** Where the orange ball is, or where it goes in, and its radius. */
  spot?(w: World): [number, number, number];
  take?(x: number, y: number): void;
  drop?(): void;
  /** Presses itself once when you first see it. */
  shows?: boolean;
};

const { sin, abs, min, max, hypot, PI, exp, floor, random } = Math;
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

class Spring {
  v = 0;
  constructor(public x: number, private k: number, private c: number, public to = x) {}
  step(dt: number) { for (let i = 0; i < 4; i++) { this.v += (this.k * (this.to - this.x) - this.c * this.v) * (dt / 4); this.x += this.v * (dt / 4); } return abs(this.v) > 0.02 || abs(this.to - this.x) > 0.01; }
  set(x: number) { this.x = this.to = x; this.v = 0; }
}
/** How bright the threads in the glass are. Off by day, on at night, and they flare when you press. */
class Lamp {
  flare = 0;
  constructor(private night = 0.44, private fade = 1.5) {}
  step(dt: number) { this.flare *= exp(-dt * this.fade * 2); if (this.flare < 0.004) this.flare = 0; return this.flare > 0; }
  level(w: World) { return this.night * w.dark + this.flare * (0.22 + 0.4 * w.dark); }
}
const HOT = (w: World) => 0.3 * w.dark, PALE = (w: World) => 0.06 * w.dark;
const balls = (pen: Pen, w: World, list: Bit[], set = "ball") => { for (const b of list) { const s = b.born < 1 ? b.born : undefined; pen(set, b.hot ? "orange" : "white", b.x, b.y, { light: b.hot ? HOT(w) : PALE(w), sx: s, sy: s }); } };

/** A letter of his name, half full. */
function letter(id: "letter-s" | "letter-h" | "letter-a" | "letter-r" | "letter-d"): () => Rig {
  return () => {
    const { room, r } = toys[id].info as unknown as { room: number[][][]; r: number }, t = new Tub(room, r), lamp = new Lamp();
    t.fill(Math.round((t.area * 0.47) / (PI * r * r))); for (let i = 0; i < 90; i++) t.step(0.016, 1500, undefined, 2);
    let boost = 0;
    return {
      uses: ["ball"],
      step(dt, w) {
        lamp.step(dt); if (w.calm) return lamp.flare > 0;
        const j = clamp(w.jolt, -26, 26), mv = clamp(hypot(w.dx, w.dy) / 14); boost = max(0, boost - dt);
        const life = t.step(dt, 1500, (b, q) => {
          b.vy += j * 46 * q * 4; // the page moves, they get left behind
          if (w.over && mv > 0.02) { const dx = b.x - w.mx, dy = b.y - w.my, d = hypot(dx, dy) || 1; if (d < 74) { const f = (1 - d / 74) * mv; b.vx += ((dx / d) * 5200 + w.dx * 190) * f * q; b.vy += ((dy / d) * 5200 + w.dy * 190) * f * q; } }
        });
        return life > 9 || lamp.flare > 0 || boost > 0;
      },
      press(w) { lamp.flare = 1; if (w.calm) return; boost = 1; const x = w.over ? w.mx : 0; for (const b of t.bits) { b.vy += 620 + random() * 620; b.vx += (b.x - x) * 2.4 + (random() - 0.5) * 420; } },
      draw(pen, w) { pen(id, "body", 0, 0, { light: lamp.level(w) }); balls(pen, w, t.sorted()); },
      p: () => t.bits.reduce((n, b) => n + b.y, 0) / t.bits.length / 20,
      spot() { const b = t.bits.find((b) => b.hot); return b ? [b.x, b.y, r] : [id === "letter-h" ? -80 : 0, id === "letter-h" ? 120 : 145, r]; },
      take(x, y) { if (Number.isNaN(x)) { t.bits[t.bits.length >> 1].hot = true; return; } t.bits.push({ x, y, vx: 0, vy: -200, hot: true, born: 1 }); boost = 0.5; },
      drop() { const i = t.bits.findIndex((b) => b.hot); if (i >= 0) t.bits.splice(i, 1); },
    };
  };
}

/** AiStudio. A crowd at the top, a gate, then single file. */
function funnel(): Rig {
  const { room, r, inlet, outlet, gate } = toys.funnel.info, t = new Tub(room, r), lamp = new Lamp(); let wait = 0.5, out = 0, inn = 0, hand = 0;
  t.fill(38, 500);
  const add = (hot = false, x = inlet[0] + (random() - 0.5) * 130) => t.bits.push({ x, y: inlet[1] - 28, vx: (random() - 0.5) * 160, vy: -120, hot, born: hot ? 1 : 0.2 });
  const step = (dt: number, w?: World) => {
    const next = (wait -= dt) < 0 ? t.bits.filter((b) => !b.free && abs(b.x - gate[0]) < 17 && b.y < gate[1] + r + 16).sort((a, b) => a.y - b.y)[0] : undefined;
    if (next) { next.free = true; wait = hand > 0 ? 0.14 : 0.42; }
    t.step(dt, 1500, (b, q) => {
      if (!b.free) { // stand behind the gate; a nudge keeps them from locking arms above it
        if (b.y < gate[1] + r && b.y > gate[1] - 40 && abs(b.x) < 40) { b.y = gate[1] + r; if (b.vy < 0) b.vy = 0; }
        if (b.y < gate[1] + 150 && b.y > gate[1] + 24) b.vx += (random() - 0.5) * 2600 * q * 4;
      } else if (b.y < gate[1] - 30) { const s = hypot(b.vx, b.vy); if (s > 430) { b.vx *= 430 / s; b.vy *= 430 / s; } }
      if (w) { b.vy += clamp(w.jolt, -26, 26) * 90 * q; if (w.over && !b.free) { const dx = b.x - w.mx, dy = b.y - w.my, d = hypot(dx, dy) || 1, mv = clamp(hypot(w.dx, w.dy) / 14); if (d < 84) { b.vx += (dx / d) * 5000 * (1 - d / 84) * mv * q; b.vy += (dy / d) * 5000 * (1 - d / 84) * mv * q; } } }
    }, 0.12);
    for (let i = t.bits.length; i--;) { const b = t.bits[i]; if (b.free && b.y < outlet[1] + 34 && abs(b.x - outlet[0]) < 30) { t.bits.splice(i, 1); out++; add(b.hot); } }
  };
  for (let i = 0; i < 420; i++) step(0.016);
  return {
    uses: ["ball"], shows: true,
    step(dt, w) { lamp.step(dt); if (w.calm) return lamp.flare > 0; hand = max(0, hand - dt); inn += dt; step(dt, w); return true; },
    press(w) { lamp.flare = 1; if (w.calm) return; hand = 1.6; for (const b of t.bits) if (!b.free) { b.vy += 500 + random() * 500; b.vx += (random() - 0.5) * 900; } },
    draw(pen, w) { pen("funnel", "body", 0, 0, { light: lamp.level(w) }); balls(pen, w, t.sorted()); pen("funnel", "ports"); },
    p: () => t.bits.reduce((n, b) => n + b.x, 0) / 100 + out + hand,
    spot() { const b = t.bits.find((b) => b.hot); return b ? [b.x, b.y, r] : [inlet[0], inlet[1] - 24, r]; },
    take(x, y) { if (Number.isNaN(x)) { t.bits[5].hot = true; return; } add(true, clamp(x, -90, 90)); },
    drop() { const i = t.bits.findIndex((b) => b.hot); if (i >= 0) t.bits.splice(i, 1); },
  };
}

/** Tower. It falls the way things fall, so where you catch it is how long you took. */
function tower(say: Say): Rig {
  const { top, drop, r } = toys.tower.info, lamp = new Lamp(), jaw = new Spring(1, 700, 30);
  type S = "rest" | "wait" | "fall" | "held" | "gone"; let s: S = "rest", y = top, due = 0, t0 = 0, red = 0, back = 0, bob = 0;
  const rest = () => { s = "rest"; };
  return {
    uses: ["ball"],
    step(dt, w) {
      const now = performance.now(); lamp.step(dt); jaw.to = s === "held" ? 0 : 1; const a = w.calm ? (jaw.set(jaw.to), false) : jaw.step(dt); red += ((s === "fall" ? 1 : 0) - red) * (1 - exp(-dt * (s === "fall" ? 60 : 5)));
      if (s === "wait" && now >= due) { s = "fall"; t0 = now; red = 1; say("go"); }
      if (s === "fall") { const ms = now - t0; y = top - drop * (ms / 400) ** 2; if (ms > 400) { y = top - drop; s = "gone"; back = now + 900; say("missed"); } }
      if (s === "gone" && now > back) rest();
      if (s === "rest" || s === "wait") { bob += dt; const to = top + (s === "wait" ? (w.calm ? 0 : 1.6 * sin(bob * 34)) : 0); y += (to - y) * (1 - exp(-dt * 9)); }
      return a || lamp.flare > 0 || s === "wait" || s === "fall" || s === "gone" || abs(y - top) > 0.3 && s === "rest" || red > 0.02;
    },
    press() {
      const now = performance.now();
      if (s === "fall") { const ms = min(400, now - t0); y = top - drop * (ms / 400) ** 2; s = "held"; lamp.flare = 1.2; say("caught", Math.round(ms)); return; }
      if (s === "wait") { rest(); say("soon"); return; }
      s = "wait"; due = now + 1100 + random() * 2000; lamp.flare = 0.5; say("wait");
    },
    draw(pen, w) {
      pen("tower", "body", 0, 0, { light: lamp.level(w) }); pen("tower", "lamp", 0, 0, { light: red * 1.5 + 0.08 * w.dark });
      if (jaw.x < 0.96) pen("tower", "catch", 0, y, { alpha: clamp(1.1 - jaw.x), sx: 1 + jaw.x * 0.5 });
      pen("ball", w.has ? "orange" : "white", 0, y, { light: w.has ? HOT(w) : PALE(w) });
    },
    p: () => y / 40 + red + (s === "wait" ? 5 : 0),
    spot: () => [0, y, r],
  };
}

/** Vegah. Ten rows of pins, left or right at each, and nobody decides. */
function galton(): Rig {
  const { rows, dx, dy, y0, floor: base, r } = toys.galton.info, lamp = new Lamp(), FULL = 118;
  type Drop = { t: number; row: number; k: number; x: number; y: number; x1: number; y1: number; hot: boolean; bin?: number; n?: number };
  let air: Drop[] = [], lying: Drop[] = [], bins = new Array(rows + 1).fill(0) as number[], wait = 0.2, queue = 0, empty = 0, made = 0;
  const T = 0.115, home = (k: number, n: number) => [(k - rows / 2) * dx + (n % 2 ? 9.6 : -9.6), base + r + 1 + floor(n / 2) * 18.2] as const;
  const add = (hot = false) => { made++; air.push({ t: 0, row: -1, k: 0, x: (random() - 0.5) * 8, y: 322, x1: 0, y1: y0 + 15, hot }); };
  const land = (hot = false) => { let k = 0; for (let i = 0; i < rows; i++) if (random() < 0.5) k++; const [x, y] = home(k, bins[k]++); lying.push({ t: 0, row: rows, k, x, y, x1: x, y1: y, hot }); };
  for (let i = 0; i < 58; i++) land();
  return {
    uses: [], shows: true,
    step(dt, w) {
      lamp.step(dt); if (w.calm) return lamp.flare > 0;
      if (empty > 0) { empty -= dt; for (const d of lying) { d.t += dt; d.y -= (300 + d.t * 1500) * dt; } if (empty <= 0) { const hot = lying.some((d) => d.hot); lying = []; bins = bins.map(() => 0); if (hot) add(true); } }
      else if ((wait -= dt) < 0) { wait = queue > 0 ? 0.1 : 0.3; if (queue > 0) queue--; if (lying.length + air.length < FULL) add(); }
      for (const d of air) {
        d.t += dt / (d.row < 0 ? 0.2 : d.row >= rows - 1 ? 0.36 : T);
        while (d.t >= 1) {
          d.t -= 1; d.x = d.x1; d.y = d.y1; d.row++;
          if (d.bin !== undefined) { d.t = 0; d.row = 99; break; }
          const right = random() < 0.5; if (right) d.k++; d.x1 = (d.k - (d.row + 1) / 2) * dx; d.y1 = y0 - (d.row + 1) * dy + 15;
          if (d.row >= rows - 1) { d.bin = d.k; d.n = bins[d.k]++; [d.x1, d.y1] = home(d.k, d.n); }
        }
      }
      for (const d of air) if (d.row === 99) { d.t = 0; lying.push(d); } air = air.filter((d) => d.row !== 99);
      if (!empty || empty <= 0) if (lying.length >= FULL && !air.length || max(...bins) > 23) { if (!air.length) empty = 1; else queue = 0, wait = 1; }
      return true;
    },
    press(w) { lamp.flare = 1; if (!w.calm) queue = 24; },
    draw(pen, w) {
      pen("galton", "body", 0, 0, { light: lamp.level(w) });
      const at = (d: Drop) => { const u = d.t, up = d.row < 0 ? 0 : d.bin !== undefined ? 10 : 9; return [d.x + (d.x1 - d.x) * (d.bin !== undefined ? min(1, u * 1.8) : u), d.y + (d.y1 - d.y) * u * u + up * 4 * u * (1 - u) * (1 - u)] as const; };
      const one = (d: Drop, x: number, y: number, a = 1) => pen("galton", d.hot ? "orange" : "white", x, y, { alpha: a, light: d.hot ? HOT(w) : PALE(w) });
      for (const d of [...lying].sort((a, b) => a.x - a.y - b.x + b.y)) { const a = empty > 0 ? clamp((d.y - base + 14) / 30) : 1; if (a > 0) one(d, d.x, d.y, a); }
      for (const [d, x, y] of air.map((d) => [d, ...at(d)] as const).sort((a, b) => a[1] - a[2] - b[1] + b[2])) one(d, x, y);
    },
    p: () => made / 2 + (air[0]?.y ?? 0) / 90,
    spot() { const d = air.find((d) => d.hot); if (d) { const u = d.t; return [d.x + (d.x1 - d.x) * u, d.y + (d.y1 - d.y) * u, r]; } const l = lying.find((d) => d.hot); return l ? [l.x, max(base, l.y), r] : [0, 318, r]; },
    take(x) { if (Number.isNaN(x)) lying[lying.length >> 1].hot = true; else add(true); },
    drop() { air = air.filter((d) => !d.hot); const l = lying.find((d) => d.hot); if (l) l.hot = false; },
  };
}

/** Optiver. Each pair is one steel rod with a ball at both ends, so whatever the top one does, the bottom one does. */
function delta(): Rig {
  const { xs, mid, reach, r } = toys.delta.info, lamp = new Lamp(), b = xs.map(() => new Spring(0, 210, 17)), M = xs.length >> 1; let kick = 0;
  return {
    uses: ["big"], shows: true,
    step(dt, w) {
      lamp.step(dt); kick = max(0, kick - dt * 0.7);
      if (w.calm) { b.forEach((s, i) => s.set(reach * 0.55 * sin(i * 0.8 + 0.6))); return lamp.flare > 0; }
      const hand = w.over ? clamp(w.my > 0 ? w.my - mid : w.my + mid, -reach, reach) : 0, t = w.time;
      b.forEach((s, i) => {
        const live = 34 * sin(t * 0.9 + i * 0.55) + 20 * sin(t * 1.7 - i * 0.9) + 11 * sin(t * 3.1 + i * 1.7), near = w.over ? exp(-(((xs[i] - w.mx) / 118) ** 2)) : 0;
        s.to = clamp(live * (1 - near) * (w.over ? 0.35 : 1) + hand * near + kick * 92 * sin(kick * 26 - abs(i - M) * 0.9), -reach, reach); s.step(dt); if (abs(s.x) > reach) { s.x = clamp(s.x, -reach, reach); s.v *= -0.3; }
      }); return true;
    },
    press(w) { lamp.flare = 1; if (!w.calm) kick = 1; },
    draw(pen, w) { pen("delta", "body", 0, 0, { light: lamp.level(w) }); const k = r / 60; b.forEach((s, i) => pen("delta", "link", xs[i], s.x)); pen("delta", "bar"); b.forEach((s, i) => { const hot = w.has && i === M; pen("big", hot ? "orange" : "white", xs[i], mid + s.x, { sx: k, sy: k, light: hot ? HOT(w) : PALE(w) }); pen("big", "steel", xs[i], -mid + s.x, { sx: k, sy: k }); }); },
    p: () => b[2].x / 20,
    spot: () => [xs[M], mid + b[M].x, r],
  };
}

/** Goldman Sachs. Hours, minutes, seconds. One bead above the bar is five, four below are one each. */
function abacus(): Rig {
  const { xs, bar, half, top, low } = toys.abacus.info, lamp = new Lamp(), H = half * 2, hi = [top - half, bar + 7 + half];
  const lo = (j: number, up: boolean) => (up ? bar - 7 - half - j * H : low + half + (3 - j) * H);
  const b = xs.map(() => [new Spring(hi[0], 420, 30), ...[0, 1, 2, 3].map((j) => new Spring(lo(j, false), 420, 30))]); let lose = 0, was = "", first = true;
  return {
    uses: [], shows: true,
    step(dt, w) {
      lamp.step(dt); if (lose > 0) lose -= dt; const d = new Date(), now = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join("");
      if (w.calm && !first) return lamp.flare > 0;
      const read = lose > 0 ? was : now; if (lose > 0 && random() < dt * 9) was = String(floor(random() * 1e6)).padStart(6, "0"); if (lose <= 0) was = now;
      b.forEach((c, i) => { const n = +read[i]; c[0].to = hi[n >= 5 ? 1 : 0]; for (let j = 0; j < 4; j++) c[j + 1].to = lo(j, j < n % 5); for (const s of c) if (first || w.calm) s.set(s.to); else s.step(dt); }); first = false; return true;
    },
    press(w) { lamp.flare = 1; if (!w.calm) { lose = 1.3; was = String(floor(random() * 1e6)).padStart(6, "0"); } },
    draw(pen, w) { pen("abacus", "body", 0, 0, { light: lamp.level(w) }); b.forEach((c, i) => [...c].forEach((s, j) => { const hot = w.has && i === 5 && j === 1; pen("abacus", hot ? "orange" : "white", xs[i], s.x, { light: hot ? HOT(w) : PALE(w) }); })); },
    p: () => b.reduce((n, c, i) => n + c.reduce((m, s) => m + s.x, 0) * (i + 1), 0) / 200,
    spot: () => [xs[5], b[5][1].x, half],
  };
}

/** The end. Pull it back, let it go, and the ball takes you to the top. */
function spring(say: Say): Rig {
  const { foot, rest, r } = toys.spring.info, lamp = new Lamp(), head = new Spring(rest, 900, 16); let y = rest + 8 + r, v = 0, off = false, pulled = 0;
  return {
    uses: [],
    step(dt, w) {
      lamp.step(dt); if (w.held && !off) { pulled = min(1, pulled + dt * 3.2); head.to = rest - 78 * pulled; } else { head.to = rest; }
      if (w.calm) { head.set(rest); y = rest + 8 + r; return lamp.flare > 0; }
      const a = head.step(dt), seat = head.x + 8 + r;
      if (off) { v -= 500 * dt; y += v * dt; if (y > 900) { off = false; y = seat; v = 0; } } else if (y > seat + 0.5) { v -= 2600 * dt; y += v * dt; if (y < seat) { y = seat; v = v < -120 ? -v * 0.35 : 0; } } else y = seat;
      return a || w.held || off || lamp.flare > 0 || y > seat + 0.6;
    },
    press() { pulled = 0; },
    release(w, launch) { if (off) return; if (w.calm) { say("up"); return; } off = true; v = 1500 + pulled * 1500; lamp.flare = 1; if (w.has) launch(); say("up"); },
    draw(pen, w) { pen("spring", "body", 0, 0, { light: lamp.level(w) }); const L = head.x - 6 - foot; pen("spring", "coil", 0, foot + L / 2, { sy: max(0.2, L / 100) }); pen("spring", "head", 0, head.x); if (w.has && y < 210) pen("spring", "ball", 0, y, { light: HOT(w) }); pen("spring", "front"); },
    p: () => head.x / 12,
    spot: () => [0, y, r],
    take() { y = max(y, rest + 60); v = -100; off = false; },
  };
}

/** Meet Sharad. A tank of the same balls, to stand in. */
function pit(): Rig {
  const { room, r } = toys.pit.info as unknown as { room: number[][][]; r: number }, t = new Tub(room, r), lamp = new Lamp(), k = r / 60; let boost = 0;
  t.fill(44); for (const b of t.bits) { b.vx = (random() - 0.5) * 1800; b.vy = random() * 1500; } for (let i = 0; i < 90; i++) t.step(0.016, 1500, (b, q) => { if (i < 45) b.vx += (random() - 0.4) * 9000 * q * 4; }, 0.35, 2);
  return {
    uses: ["big"],
    step(dt, w) {
      lamp.step(dt); if (w.calm) return lamp.flare > 0;
      const j = clamp(w.jolt, -26, 26), mv = clamp(hypot(w.dx, w.dy) / 14); boost = max(0, boost - dt);
      const life = t.step(dt, 1500, (b, q) => {
        b.vy += j * 150 * q;
        if (w.over && mv > 0.02) { const dx = b.x - w.mx, dy = b.y - w.my, d = hypot(dx, dy) || 1; if (d < 110) { const f = (1 - d / 110) * mv; b.vx += ((dx / d) * 6000 + w.dx * 160) * f * q; b.vy += ((dy / d) * 6000 + w.dy * 160) * f * q; } }
      });
      return life > 9 || lamp.flare > 0 || boost > 0;
    },
    press(w) { lamp.flare = 1; if (w.calm) return; boost = 1; for (const b of t.bits) { b.vy += 420 + random() * 560; b.vx += (random() - 0.5) * 900; } },
    draw(pen, w) { pen("pit", "body", 0, 0, { light: lamp.level(w) }); for (const b of t.sorted()) pen("big", b.hot ? "orange" : "white", b.x, b.y, { sx: k * b.born, sy: k * b.born, light: b.hot ? HOT(w) : PALE(w) }); },
    p: () => t.bits.reduce((n, b) => n + b.x * 0.3 + b.y, 0) / t.bits.length / 6,
    spot() { const b = t.bits.find((b) => b.hot); return b ? [b.x, b.y, r] : [-120, 46, r]; },
    take(x, y) { if (Number.isNaN(x)) { t.bits[t.bits.length >> 1].hot = true; return; } t.bits.push({ x, y, vx: 0, vy: -200, hot: true, born: 1 }); boost = 0.5; },
    drop() { const i = t.bits.findIndex((b) => b.hot); if (i >= 0) t.bits.splice(i, 1); },
  };
}

/** The light switch: a ball on a rail and a spring that pushes back. */
function toggle(): Rig {
  const { at, end } = toys.toggle.info, x = new Spring(at[0], 260, 17); let first = true;
  return {
    uses: ["ball"],
    step(dt, w) { x.to = w.on ? at[1] : at[0]; if (first || w.calm) { x.set(x.to); first = false; } return x.step(dt); },
    press() {},
    draw(pen, w) { const a = x.x + 27, len = max(8, end - a); pen("toggle", "body", 0, 0, { light: 0.5 * w.dark }); pen("toggle", "spring", a + len / 2, 0, { sx: len / 100 }); pen("ball", "white", x.x, 0, { sx: 27 / 12.5, sy: 27 / 12.5, light: 0.5 * w.dark }); },
    p: () => (x.x - at[0]) / (at[1] - at[0]),
  };
}

export const rigs: Record<MachineName, (say: Say) => Rig> = {
  "letter-s": letter("letter-s"), "letter-h": letter("letter-h"), "letter-a": letter("letter-a"), "letter-r": letter("letter-r"), "letter-d": letter("letter-d"),
  funnel, tower, galton, delta, abacus, spring, toggle, pit,
};

