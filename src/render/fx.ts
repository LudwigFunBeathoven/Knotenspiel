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
} as const;

interface PlanetEffect {
  kind: 'recoil' | 'flash' | 'jump' | 'wave';
  planetId: string;
  owner: Owner;
  startMs: number;
}

const ease = (t: number) => 1 - (1 - t) * (1 - t);

/**
 * Transient visual effects driven by simulation events. Holds wall-clock timestamps only;
 * it never reads or writes simulation state beyond positions for drawing.
 */
export class FxSystem {
  private effects: PlanetEffect[] = [];
  private launches = new Map<number, number>();

  constructor(readonly enabled: boolean) {}

  consume(events: readonly SimEvent[], nowMs: number): void {
    if (!this.enabled) return;
    for (const e of events) {
      if (e.type === 'launch') {
        this.launches.set(e.fleetId, nowMs);
        this.effects.push({ kind: 'recoil', planetId: e.sourceId, owner: e.owner, startMs: nowMs });
      } else if (e.outcome === 'reinforce') {
        this.effects.push({ kind: 'jump', planetId: e.planetId, owner: e.attacker, startMs: nowMs });
      } else {
        this.effects.push({ kind: 'flash', planetId: e.planetId, owner: e.attacker, startMs: nowMs });
        this.effects.push({ kind: 'jump', planetId: e.planetId, owner: e.attacker, startMs: nowMs });
        if (e.outcome === 'captured') {
          this.effects.push({ kind: 'wave', planetId: e.planetId, owner: e.attacker, startMs: nowMs });
        }
      }
    }
  }

  /** Drops finished effects. */
  prune(nowMs: number): void {
    this.effects = this.effects.filter((e) => nowMs - e.startMs < FX_DURATION[e.kind]);
    for (const [id, start] of this.launches) {
      if (nowMs - start >= FX_DURATION.eject) this.launches.delete(id);
    }
  }

  reset(): void {
    this.effects = [];
    this.launches.clear();
  }

  private progress(kind: PlanetEffect['kind'], planetId: string, nowMs: number): number | null {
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
      const color = theme.owner[e.owner];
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
    ctx.globalAlpha = 1;
  }
}
