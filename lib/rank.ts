/**
 * The method from "Randomized Kaczmarz for Rank Aggregation from Pairwise Comparisons" (arXiv 1605.02470).
 * Every choice says a little about how far apart two things are. Together that is a set of equations, L v = b.
 * Pick one row at random, move the scores until that row is right, and repeat. The order settles first.
 */
export type Pick = [winner: number, loser: number];
const E = 0.35; // so one choice is a hint and not a certainty

export function system(n: number, picks: Pick[]) {
  const wins = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const [a, b] of picks) wins[a][b]++;
  const L: number[][] = wins.map((_, i) => wins.map((_, j) => (i !== j && wins[i][j] + wins[j][i] ? -1 : 0))), b = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (L[i][j] < 0) { const all = wins[i][j] + wins[j][i], p = (wins[i][j] + E) / (all + 2 * E); b[i] += Math.log(p / (1 - p)); }
  for (let i = 0; i < n; i++) { let d = 0; for (let j = 0; j < n; j++) if (j !== i) d -= L[i][j]; L[i][i] = d; }
  return { L, b };
}
/** One step. Returns the row it fixed. */
export function step({ L, b }: ReturnType<typeof system>, x: number[], random = Math.random) {
  const rows = L.map((_, i) => i).filter((i) => L[i][i]); if (!rows.length) return -1;
  const i = rows[Math.floor(random() * rows.length)], a = L[i]; let dot = 0, sq = 0;
  for (let j = 0; j < a.length; j++) { dot += a[j] * x[j]; sq += a[j] * a[j]; }
  const c = (b[i] - dot) / sq; for (let j = 0; j < a.length; j++) x[j] += c * a[j];
  return i;
}
/** Two that tell it the most: a knockout first, so everything is linked, then neighbours it is least sure about. */
export function next(n: number, picks: Pick[], x: number[], random = Math.random): [number, number] {
  if (picks.length < n - 1) {
    let left = Array.from({ length: n }, (_, i) => i), k = 0;
    for (;;) { const on: number[] = []; for (let i = 0; i + 1 < left.length; i += 2) { if (k === picks.length) return [left[i], left[i + 1]]; on.push(picks[k++][0]); } if (left.length % 2) on.push(left[left.length - 1]); left = on; }
  }
  const order = x.map((_, i) => i).sort((a, b) => x[b] - x[a]), seen = (a: number, b: number) => picks.filter(([p, q]) => (p === a && q === b) || (p === b && q === a)).length;
  let best: [number, number] = [order[0], order[1]], s0 = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < Math.min(n, i + 4); j++) { const a = order[i], b = order[j], s = seen(a, b) * 2 + Math.abs(x[a] - x[b]) + i * 0.15 + random() * 0.6; if (s < s0) { s0 = s; best = [a, b]; } }
  return random() < 0.5 ? best : [best[1], best[0]];
}
