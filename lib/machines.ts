import toys from "./toys.json";

/** The baked pictures and where their parts go. tools/oven writes toys.json. */
export type Layer = { w: number; h: number; glow?: number };
export const sheet = toys as unknown as Record<string, Record<string, Layer>>;

/** Each machine's own size in its own units, without the room baked round it for shadow and light. */
export const size = {
  "letter-s": [270, 400], "letter-h": [270, 400], "letter-a": [270, 400], "letter-r": [270, 400], "letter-d": [270, 400],
  funnel: [600, 800], tower: [384, 790], galton: [592, 720], delta: [892, 510], abacus: [690, 440], spring: [176, 470], toggle: [220, 104], pit: [900, 176],
} as const;
export type MachineName = keyof typeof size;
/** The big picture's name in each set. */
export const body = (n: MachineName) => sheet[n].body;
export { toys };
