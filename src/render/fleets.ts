import type { GameConfig } from '../config';
import { progressPerTick } from '../sim/fleet';
import { findPlanet } from '../sim/state';
import type { Fleet, GameState } from '../sim/types';
import { theme } from './theme';

/** Deterministic pseudo-random value in [0, 1) so swarm dots keep their place between frames. */
function hash(a: number, b: number): number {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Draws a fleet as a swarm of dots with its ship count.
 * `alpha` (0..1) interpolates between the last and the next simulation tick for smooth motion;
 * `spread` scales the swarm (bursts out after launch, see FxSystem.fleetSpread).
 */
export function drawFleet(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  config: GameConfig,
  fleet: Fleet,
  alpha: number,
  spread: number,
): void {
  const from = findPlanet(state, fleet.fromId);
  const to = findPlanet(state, fleet.toId);
  if (!from || !to) return;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const ux = dx / dist;
  const uy = dy / dist;
  // Travel visually from edge to edge rather than centre to centre.
  const r1 = config.radiusBySize[from.size];
  const r2 = config.radiusBySize[to.size];
  const t = Math.min(1, fleet.progress + alpha * progressPerTick(state, config, fleet));
  const along = r1 + (dist - r1 - r2) * t;
  const cx = from.x + ux * along;
  const cy = from.y + uy * along;

  const dots = Math.min(fleet.ships, theme.maxFleetDots);
  const radius0 = (4 + Math.sqrt(dots) * 3) * spread;
  ctx.fillStyle = theme.owner[fleet.owner];
  for (let i = 0; i < dots; i++) {
    const angle = hash(fleet.id, i) * Math.PI * 2;
    const radius = Math.sqrt(hash(i, fleet.id)) * radius0;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = theme.text;
  ctx.font = `bold 13px ${theme.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(fleet.ships), cx, cy - radius0 - 10);
}
