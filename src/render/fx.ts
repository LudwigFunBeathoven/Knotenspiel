import type { GameConfig } from '../config';
import { findPlanet } from '../sim/state';
import type { GameState, Owner, SimEvent } from '../sim/types';
import { theme } from './theme';

/** Effect durations in milliseconds; all at most 300 ms (REQ-N2.02). */
export const FX_DURATION = {
  recoil: 220,
  eject: 300,
  flash: 260,
  jump: 220,
  wave: 300,
  pulse: 200,
  clash: 260,
  beam: 200,
} as const;

interface PointEffect {
  x: number;
  y: number;
  owners: Owner[];
  startMs: number;
}

interface PlanetEffect {
  kind: 'recoil' | 'flash' | 'jump' | 'wave';
  planetId: string;
  owner: Owner;
  startMs: number;
  /** Overrides the owner colour. */
  color?: string;
}

const ease = (t: number) => 1 - (1 - t) * (1 - t);

/**
 * Transient visual effects driven by simulation events. Holds wall-clock timestamps only;
 * it never reads or writes simulation state beyond positions for drawing.
 */
export class FxSystem {
  private effects: PlanetEffect[] = [];
  private launches = new Map<number, number>();
  private clashes: PointEffect[] = [];
  /** Tower shots (REQ-N5.12): from the fortress to the hit. */
  private beams: { planetId: string; x: number; y: number; owner: Owner; startMs: number }[] = [];

  constructor(readonly enabled: boolean) {}

  consume(events: readonly SimEvent[], nowMs: number, state: GameState): void {
    if (!this.enabled) return;
    const add = (kind: PlanetEffect['kind'], planetId: string, owner: Owner) =>
      this.effects.push({ kind, planetId, owner, startMs: nowMs });
    for (const e of events) {
      switch (e.type) {
        case 'launch':
          this.launches.set(e.fleetId, nowMs);
          add('recoil', e.sourceId, e.owner);
          break;
        case 'arrival':
          // Impact: flash in the attacker's colour; reinforcements only bump the number.
          if (e.outcome === 'engage') add('flash', e.planetId, e.owner);
          add('jump', e.planetId, e.owner);
          break;
        case 'battle-loss':
          // Throttled: at most one number bump per planet while one is still playing.
          if (this.progress('jump', e.planetId, nowMs) === null) {
            add('jump', e.planetId, findPlanet(state, e.planetId)?.owner ?? 'neutral');
          }
          break;
        case 'route-battle':
          // Start: burst in both colours; end: burst in the winner's colour (none on a tie).
          if (e.phase === 'start') this.clashes.push({ x: e.x, y: e.y, owners: e.owners, startMs: nowMs });
          else if (e.winner) this.clashes.push({ x: e.x, y: e.y, owners: [e.winner], startMs: nowMs });
          break;
        case 'route-battle-loss':
          break;
        case 'build-end':
          // Build finished: a gold wave; aborted builds only flash (REQ-N4.08).
          this.effects.push({ kind: 'wave', planetId: e.planetId, owner: e.owner, startMs: nowMs, color: theme.upgrade });
          break;
        case 'build-abort':
          this.effects.push({ kind: 'flash', planetId: e.planetId, owner: e.owner, startMs: nowMs, color: theme.label });
          break;
        case 'tower-hit':
          this.beams.push({ planetId: e.planetId, x: e.x, y: e.y, owner: e.owner, startMs: nowMs });
          break;
        case 'battle-end':
          add('flash', e.planetId, e.owner);
          if (e.outcome === 'captured') add('wave', e.planetId, e.owner);
          break;
      }
    }
  }

  /** Drops finished effects. */
  prune(nowMs: number): void {
    this.effects = this.effects.filter((e) => nowMs - e.startMs < FX_DURATION[e.kind]);
    this.clashes = this.clashes.filter((c) => nowMs - c.startMs < FX_DURATION.clash);
    this.beams = this.beams.filter((b) => nowMs - b.startMs < FX_DURATION.beam);
    for (const [id, start] of this.launches) {
      if (nowMs - start >= FX_DURATION.eject) this.launches.delete(id);
    }
  }

  reset(): void {
    this.effects = [];
    this.clashes = [];
    this.beams = [];
    this.launches.clear();
  }

  progress(kind: PlanetEffect['kind'], planetId: string, nowMs: number): number | null {
    let best: number | null = null;
    for (const e of this.effects) {
      if (e.kind !== kind || e.planetId !== planetId) continue;
      const t = (nowMs - e.startMs) / FX_DURATION[kind];
      if (t >= 0 && t < 1 && (best === null || t < best)) best = t;
    }
    return best;
  }

  /** Scale of the planet body: a short dip after a launch (recoil). */
  planetScale(planetId: string, nowMs: number): number {
    const t = this.progress('recoil', planetId, nowMs);
    return t === null ? 1 : 1 - 0.12 * Math.sin(Math.PI * t);
  }

  /** Scale of the stock number: jumps on arrival and settles. */
  numberScale(planetId: string, nowMs: number): number {
    const t = this.progress('jump', planetId, nowMs);
    return t === null ? 1 : 1 + 0.4 * (1 - ease(t));
  }

  /** Swarm spread multiplier: ships burst out after launch, then close into formation. */
  fleetSpread(fleetId: number, nowMs: number): number {
    const start = this.launches.get(fleetId);
    if (start === undefined) return 1;
    const t = (nowMs - start) / FX_DURATION.eject;
    return t >= 1 ? 1 : 1 + 2.2 * (1 - ease(t));
  }

  /** Flashes and capture waves, drawn above planets. */
  draw(ctx: CanvasRenderingContext2D, state: GameState, config: GameConfig, nowMs: number): void {
    for (const e of this.effects) {
      const p = findPlanet(state, e.planetId);
      if (!p) continue;
      const t = (nowMs - e.startMs) / FX_DURATION[e.kind];
      if (t < 0 || t >= 1) continue;
      const r = config.radiusBySize[p.size];
      const color = e.color ?? theme.owner[e.owner];
      if (e.kind === 'flash') {
        ctx.globalAlpha = 0.55 * (1 - t);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (1 + 0.35 * ease(t)), 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'wave') {
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = color;
        ctx.lineWidth = 6 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (1 + 1.6 * ease(t)), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Route battles: bursts at the point where fleets met or where the battle ended.
    for (const c of this.clashes) {
      const t = (nowMs - c.startMs) / FX_DURATION.clash;
      if (t < 0 || t >= 1) continue;
      c.owners.forEach((owner, i) => {
        ctx.globalAlpha = 0.8 * (1 - t);
        ctx.strokeStyle = theme.owner[owner];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 6 + (14 + i * 6) * ease(t), 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    for (const b of this.beams) {
      const t = (nowMs - b.startMs) / FX_DURATION.beam;
      const p = findPlanet(state, b.planetId);
      if (!p || t < 0 || t >= 1) continue;
      ctx.globalAlpha = 0.9 * (1 - t);
      ctx.strokeStyle = b.owner === 'neutral' ? theme.upgrade : theme.owner[b.owner];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
