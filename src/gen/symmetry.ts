import type { World } from '../sim/types';

export interface Point {
  x: number;
  y: number;
}

/** Images of `p` under n-fold rotation about the world centre; index 0 is `p` itself. */
export function rotations(p: Point, world: World, n: number): Point[] {
  const cx = world.width / 2;
  const cy = world.height / 2;
  const result: Point[] = [];
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * k) / n;
    const dx = p.x - cx;
    const dy = p.y - cy;
    result.push({ x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) });
  }
  return result;
}
