import type { GameConfig } from '../config';
import { progressPerTick } from '../sim/fleet';
import { findPlanet } from '../sim/state';
import { battlePoint } from '../sim/route-battle';
import type { Battle, Fleet, GameState, RouteBattle } from '../sim/types';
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

/**
 * Draws the attackers of a running battle as swarms hugging the planet on the side they came from,
 * with their remaining count. Dots jitter slightly so the fight reads as ongoing.
 */
export function drawBattle(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  config: GameConfig,
  battle: Battle,
  nowMs: number,
): void {
  const planet = findPlanet(state, battle.planetId);
  if (!planet) return;
  const r = config.radiusBySize[planet.size];
  for (const side of battle.attackers) {
    const dots = Math.min(side.ships, theme.maxFleetDots);
    const cx = planet.x + Math.cos(side.angle) * (r + 22);
    const cy = planet.y + Math.sin(side.angle) * (r + 22);
    ctx.fillStyle = theme.owner[side.owner];
    for (let i = 0; i < dots; i++) {
      const spreadAngle = side.angle + (hash(i, 7) - 0.5) * 1.6;
      const dist = r + 12 + hash(7, i) * 18 + Math.sin(nowMs / 90 + i) * 2;
      ctx.beginPath();
      ctx.arc(planet.x + Math.cos(spreadAngle) * dist, planet.y + Math.sin(spreadAngle) * dist, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `bold 14px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.background;
    const lx = cx + Math.cos(side.angle) * 22;
    const ly = cy + Math.sin(side.angle) * 22;
    ctx.strokeText(String(side.ships), lx, ly);
    ctx.fillStyle = theme.owner[side.owner];
    ctx.fillText(String(side.ships), lx, ly);
  }
}

/** A battle on a route: one swarm per side on either side of the route, each with its count. */
export function drawRouteBattle(ctx: CanvasRenderingContext2D, state: GameState, battle: RouteBattle, nowMs: number): void {
  const a = findPlanet(state, battle.a);
  const b = findPlanet(state, battle.b);
  if (!a || !b) return;
  const point = battlePoint(state, battle);
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  battle.sides.forEach((side, i) => {
    const ships = side.fleetIds.reduce((s, id) => s + (state.fleets.find((f) => f.id === id)?.ships ?? 0), 0);
    const dir = i === 0 ? -1 : 1;
    const cx = point.x + nx * dir * 12;
    const cy = point.y + ny * dir * 12;
    const dots = Math.min(ships, theme.maxFleetDots);
    ctx.fillStyle = theme.owner[side.owner];
    for (let k = 0; k < dots; k++) {
      const angle = hash(battle.id + i, k) * Math.PI * 2;
      const r = Math.sqrt(hash(k, battle.id + i)) * (4 + Math.sqrt(dots) * 2.5) + Math.sin(nowMs / 90 + k) * 1.2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `bold 13px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.background;
    const lx = cx + nx * dir * 18;
    const ly = cy + ny * dir * 18;
    ctx.strokeText(String(ships), lx, ly);
    ctx.fillStyle = theme.owner[side.owner];
    ctx.fillText(String(ships), lx, ly);
  });
}
