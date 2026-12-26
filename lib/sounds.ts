import type { SoundSet } from "tonette";

/** The sounds that are ours. Everything not listed here is Tonette's own. */
const letter = (pitch: number) => ({ material: "glass", strike: 0.55, pitch, notes: 3, interval: 2, gap: 40, decay: 110, click: 0.3, clickTone: 4200, clickLength: 5, clicks: 3, vary: 40, room: 0.08, volume: 0.36 }) as const;

export const sounds = {
  s: letter(420), h: letter(471), a: letter(529), r: letter(629), a2: letter(706), d: letter(840),
  funnel: { material: "glass", strike: 0.5, pitch: 706, notes: 6, interval: -3, gap: 60, decay: 90, click: 0.35, clickTone: 3600, clickLength: 5, clicks: 2, room: 0.1, volume: 0.34 }, // a handful going down a pipe
  load: { real: "key tap", material: "steel", strike: 0.5, tone: 0.6, pitch: 236, click: 0.8, clickTone: 1800, clickLength: 8, decay: 90, volume: 0.5 }, // the ball clicks into place
  catch: { material: "steel", strike: 0.9, pitch: 942, decay: 160, click: 1, clickTone: 3800, clickLength: 6, room: 0.08, volume: 0.45 }, // jaws
  galton: { material: "steel", strike: 0.6, pitch: 1259, notes: 8, interval: 0, gap: 45, decay: 60, click: 0.3, clickTone: 5200, clickLength: 4, clicks: 2, vary: 90, volume: 0.3 }, // rain on pins
  delta: { material: "glass", strike: 0.4, pitch: 529, notes: 2, interval: -12, gap: 90, decay: 260, room: 0.12, volume: 0.36 }, // one, and its copy
  abacus: { material: "wood", strike: 0.7, pitch: 353, notes: 6, interval: 1, gap: 38, decay: 60, click: 0.6, clickTone: 1500, clickLength: 7, vary: 30, volume: 0.5 }, // beads
  pit: { material: "glass", strike: 0.4, pitch: 353, notes: 7, interval: 2, gap: 32, decay: 80, click: 0.4, clickTone: 2600, clickLength: 6, clicks: 3, vary: 80, room: 0.1, volume: 0.34 }, // a tank of balls, shoved
  pick: { material: "glass", strike: 0.5, pitch: 629, decay: 340, room: 0.15, volume: 0.36 }, // a marble set down
  wind: { pitch: 118, bend: 5, bendTime: 260, attack: 20, hold: 60, decay: 200, metal: 0.6, ratio: 1.4, volume: 0.24 }, // the spring, pulled
  launch: { pitch: 236, bend: 24, bendTime: 260, attack: 4, decay: 320, metal: 0.4, click: 0.6, clickTone: 1400, clickLength: 14, volume: 0.42 }, // and let go
} satisfies SoundSet;
