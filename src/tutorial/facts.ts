import { topology } from '../sim/routes';
import type { Command, GameState } from '../sim/types';
import { capitalOf } from '../sim/upgrade';
import type { Condition } from './types';

/** Input events the simulation does not see (REQ-N7.05, principle 6). */
export type InputEvent = { type: 'menu-opened'; planetId: string } | { type: 'box-drawn'; count: number } | { type: 'click' };

/**
 * What has happened in a mission so far, gathered from accepted commands, `state.events`, input events
 * and the public state. Facts only grow; conditions read them.
 */
export class Facts {
  sends = 0;
  maxShare = 0;
  maxSources = 0;
  /** Planets the player captured: id → previous owner. */
  captured = new Map<string, string>();
  enemyCapitalTaken = false;
  menuOpened = new Set<string>();
  capitalMax = 0;
  relocated = false;
  /** Highest level reached per planet and type, as "id:type" → level. */
  built = new Map<string, number>();
  towerHits = 0;
  relayFlight = false;
  /** Waves of the mission script already launched. */
  waves = new Set<number>();
  clicks = 0;
  /** Route hops from the player's start planet, for "two routes away" (mission 1). */
  private hops: Map<string, number> | null = null;
  private capitalId: string | null = null;

  constructor(state: GameState) {
    this.capitalId = capitalOf(state, 'player')?.id ?? null;
    const start = state.planets.findIndex((p) => p.owner === 'player');
    if (start >= 0) this.hops = hopsFrom(state, start);
  }

  /** Records the player's accepted commands of a tick. */
  onCommands(commands: readonly Command[]): void {
    for (const c of commands) {
      if (c.type !== 'send' || c.owner !== 'player') continue;
      this.sends += 1;
      this.maxShare = Math.max(this.maxShare, c.share);
      this.maxSources = Math.max(this.maxSources, c.sources.length);
    }
  }

  /** Reads one tick's events and the state after it. */
  onTick(state: GameState): void {
    for (const e of state.events) {
      if (e.type === 'type-capture' && e.to === 'player') {
        this.captured.set(e.planetId, e.from);
        if (e.from === 'enemy' && e.planetType === 'capital') this.enemyCapitalTaken = true;
      } else if (e.type === 'tower-hit' && e.owner === 'player') {
        this.towerHits += 1;
      }
    }
    const capital = capitalOf(state, 'player');
    if (capital) {
      if (this.capitalId !== null && capital.id !== this.capitalId && capital.level === 0 && state.relocation.player === 'used') this.relocated = true;
      this.capitalId = capital.id;
      this.capitalMax = Math.max(this.capitalMax, capital.level);
    }
    for (const p of state.planets) {
      if (p.owner !== 'player' || p.type === 'none' || p.type === 'capital') continue;
      const key = `${p.id}:${p.type}`;
      this.built.set(key, Math.max(this.built.get(key) ?? 0, p.level));
    }
    if (state.flown.player.boosted + state.flown.player.staging > 0) this.relayFlight = true;
  }

  onInput(e: InputEvent): void {
    if (e.type === 'menu-opened') this.menuOpened.add(e.planetId);
    else if (e.type === 'click') this.clicks += 1;
  }

  /** Whether a condition holds (REQ-N7.05). */
  holds(c: Condition, state: GameState): boolean {
    switch (c.kind) {
      case 'sent':
        return this.sends > 0;
      case 'sent-share':
        return this.maxShare >= c.min - 1e-9;
      case 'sent-multi':
        return this.maxSources >= c.min;
      case 'captured':
        return [...this.captured].some(
          ([id, from]) => (c.from === undefined || from === c.from) && (c.planet === undefined || id === c.planet) && (c.minHops === undefined || (this.hops?.get(id) ?? 0) >= c.minHops),
        );
      case 'enemy-capital-taken':
        return this.enemyCapitalTaken;
      case 'enemy-out':
        return !state.planets.some((p) => p.owner === 'enemy') && !state.fleets.some((f) => f.owner === 'enemy');
      case 'menu-opened':
        return c.planet === 'capital' ? this.capitalId !== null && this.menuOpened.has(this.capitalId) : this.menuOpened.size > 0;
      case 'capital-level':
        return this.capitalMax >= c.level;
      case 'relocated':
        return this.relocated;
      case 'wave':
        return this.waves.has(c.index);
      case 'built':
        return [...this.built].some(([key, level]) => {
          const [id, type] = key.split(':');
          return type === c.type && level >= (c.level ?? 1) && (c.planet === undefined || id === c.planet);
        });
      case 'tower-hits':
        return this.towerHits >= c.min;
      case 'relay-flight':
        return this.relayFlight;
      case 'all':
        return c.of.every((x) => this.holds(x, state));
    }
  }
}

/** Route hops from planet index `start` to every planet, by planet id. */
function hopsFrom(state: GameState, start: number): Map<string, number> {
  const { adjacency } = topology(state);
  const dist = new Map<number, number>([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const u = queue.shift()!;
    for (const v of adjacency[u]) {
      if (dist.has(v)) continue;
      dist.set(v, dist.get(u)! + 1);
      queue.push(v);
    }
  }
  return new Map([...dist].map(([i, d]) => [state.planets[i].id, d]));
}
