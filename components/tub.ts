/** Balls loose inside a glass shape of any kind. The walls are a map of how far each point is from the nearest one. */
export type Bit = { x: number; y: number; vx: number; vy: number; hot?: boolean; free?: boolean; born: number };
const CELL = 5;

export class Tub {
  bits: Bit[] = []; private x0 = 0; private y0 = 0; private nx = 0; private ny = 0; private far: Float32Array; area = 0;
  constructor(rings: number[][][], public r: number) {
    let x1 = -1e9, y1 = -1e9, x0 = 1e9, y0 = 1e9;
    for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    this.x0 = x0 - 30; this.y0 = y0 - 30; this.nx = Math.ceil((x1 - x0 + 60) / CELL) + 1; this.ny = Math.ceil((y1 - y0 + 60) / CELL) + 1; this.far = new Float32Array(this.nx * this.ny);
    for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) {
      const px = this.x0 + i * CELL, py = this.y0 + j * CELL; let d = 1e9, inside = false;
      for (const g of rings) for (let a = 0, b = g.length - 1; a < g.length; b = a++) {
        const [ax, ay] = g[a], [bx, by] = g[b], ux = bx - ax, uy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * ux + (py - ay) * uy) / (ux * ux + uy * uy || 1)));
        d = Math.min(d, (px - ax - ux * t) ** 2 + (py - ay - uy * t) ** 2);
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      this.far[j * this.nx + i] = Math.sqrt(d) * (inside ? 1 : -1); if (inside) this.area += CELL * CELL;
    }
  }
  /** How far inside, and which way is further in. */
  wall(x: number, y: number): [number, number, number] {
    const fx = Math.max(0, Math.min(this.nx - 1.001, (x - this.x0) / CELL)), fy = Math.max(0, Math.min(this.ny - 1.001, (y - this.y0) / CELL)), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, n = j * this.nx + i, f = this.far;
    const a = f[n], b = f[n + 1], c = f[n + this.nx], d = f[n + this.nx + 1], gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u, l = Math.hypot(gx, gy) || 1;
    return [(a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v, gx / l, gy / l];
  }
  /** Somewhere it fits, from the top down or the bottom up. */
  fill(n: number, from = 0) {
    const s = this.r * 2 + 0.6; let row = 0;
    for (let y = this.y0 + from; y < this.y0 + this.ny * CELL && this.bits.length < n; y += s * 0.88, row++) for (let x = this.x0 + (row % 2) * this.r; x < this.x0 + this.nx * CELL && this.bits.length < n; x += s) if (this.wall(x, y)[0] >= this.r) this.bits.push({ x, y, vx: 0, vy: 0, born: 1 });
  }
  /** Returns how lively it is in there. */
  step(dt: number, g: number, push?: (b: Bit, q: number) => void, loss = 0.35, N = 4) {
    const { bits, r } = this, q = dt / N, D = r * 2; let life = 0;
    for (let z = 0; z < N; z++) {
      for (const b of bits) { b.vy -= g * q; push?.(b, q); const k = 1 - loss * q; b.vx *= k; b.vy *= k; const s = Math.hypot(b.vx, b.vy); if (s > 1900) { b.vx *= 1900 / s; b.vy *= 1900 / s; } }
      bits.sort((a, b) => a.y - b.y); // lowest first
      for (let i = 0; i < bits.length; i++) for (let j = i + 1; j < bits.length; j++) { // knocks
        const a = bits[i], b = bits[j], dx = b.x - a.x, dy = b.y - a.y; if (dy > D + 1) break; if (dx > D + 1 || dx < -D - 1) continue;
        const d = Math.hypot(dx, dy) || 0.01; if (d >= D + 1) continue;
        const nx = dx / d, ny = dy / d, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 60) { const c = v * 0.66; a.vx -= c * nx; a.vy -= c * ny; b.vx += c * nx; b.vy += c * ny; }
      }
      for (const b of bits) { const [d, nx, ny] = this.wall(b.x, b.y), v = b.vx * nx + b.vy * ny; if (d < r + 1 && v < -70) { b.vx -= 1.32 * v * nx; b.vy -= 1.32 * v * ny; } }
      const was = bits.map((b) => [b.x, b.y, Math.hypot(b.vx, b.vy)]);
      for (const b of bits) { b.x += b.vx * q; b.y += b.vy * q; }
      // Lay them down from the bottom up: each moves off those already lying there, so the bottom never gets squashed
      for (let e = 0; e < 5; e++) for (let i = 0; i < bits.length; i++) {
        const b = bits[i];
        for (let j = 0; j < bits.length; j++) {
          if (j === i) continue; const a = bits[j], dx = b.x - a.x, dy = b.y - a.y; if (dx > D || dx < -D || dy > D || dy < -D) continue;
          const d = Math.hypot(dx, dy) || 0.01, o = D - d; if (o <= 0) continue; const up = j < i ? 0.8 : 0.3; b.x += (dx / d) * o * up; b.y += (dy / d) * o * up; a.x -= (dx / d) * o * (1 - up); a.y -= (dy / d) * o * (1 - up);
        }
        const [d, nx, ny] = this.wall(b.x, b.y); if (d < r) { b.x += nx * (r - d); b.y += ny * (r - d); }
      }
      // How fast it is going is how far it really got, and being pushed apart never makes it faster
      bits.forEach((b, i) => { const [x, y, s0] = was[i]; b.vx = (b.x - x) / q; b.vy = (b.y - y) / q; const s = Math.hypot(b.vx, b.vy); if (s > s0) { const k = s0 / s; b.vx *= k; b.vy *= k; } });
    }
    for (const b of bits) { life = Math.max(life, Math.abs(b.vx) + Math.abs(b.vy)); b.born = Math.min(1, b.born + dt * 5); }
    return life;
  }
  /** Top left first, so nobody's shadow falls on a neighbour's face. */
  sorted() { return [...this.bits].sort((a, b) => a.x - a.y - (b.x - b.y)); }
}
