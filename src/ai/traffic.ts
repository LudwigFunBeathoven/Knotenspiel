import type { GameConfig } from '../config';
import { topology } from '../sim/routes';
import { findPlanet } from '../sim/state';
import { fleetPosition } from '../sim/tower';
import type { Faction, GameState } from '../sim/types';

interface Sample {
  /** Own ship-seconds per route: "i,j" (i < j) between own planets, "i>j" from an own to a foreign planet. */
  flows: Map<string, number>;
  /** Own planets with a hostile fleet within the given range in this second. */
  near: Map<number, Set<string>>;
}

const key = (i: number, j: number) => (i < j ? `${i},${j}` : `${j},${i}`);

/**
 * What Hard has seen over the last `window` seconds (REQ-N6.06): own fleets flying over routes (for
 * relays) and seconds with a hostile fleet near own planets (for fortress towers). Sampled once a
 * second from the public state, like a player watching the map.
 */
export class TrafficLog {
  private samples: Sample[] = [];

  constructor(
    private readonly faction: Faction,
    private readonly ranges: readonly number[],
    private readonly window = 60,
  ) {}

  sample(state: GameState, config: GameConfig): void {
    if (state.tick % config.tickRate !== 0) return;
    const { index } = topology(state);
    const flows = new Map<string, number>();
    const near = new Map<number, Set<string>>(this.ranges.map((r) => [r, new Set<string>()]));
    const own = state.planets.filter((p) => p.owner === this.faction);
    for (const f of state.fleets) {
      if (f.owner === this.faction) {
        if (f.space) continue;
        const from = findPlanet(state, f.fromId);
        const to = findPlanet(state, f.toId);
        if (!from || !to || from.owner !== this.faction) continue;
        const i = index.get(from.id)!;
        const j = index.get(to.id)!;
        const k = to.owner === this.faction ? key(i, j) : `${i}>${j}`;
        flows.set(k, (flows.get(k) ?? 0) + f.ships);
      } else if (f.owner !== 'neutral') {
        const pos = fleetPosition(state, f);
        if (!pos) continue;
        for (const p of own) {
          const d = Math.hypot(pos.x - p.x, pos.y - p.y);
          for (const r of this.ranges) if (d <= r) near.get(r)!.add(p.id);
        }
      }
    }
    // Attackers besieging an own planet are in range of a tower there.
    for (const b of state.battles) {
      const p = findPlanet(state, b.planetId);
      if (p?.owner === this.faction && b.attackers.some((a) => a.owner !== this.faction)) for (const r of this.ranges) near.get(r)!.add(p.id);
    }
    this.samples.push({ flows, near });
    if (this.samples.length > this.window) this.samples.shift();
  }

  /** Seconds observed so far (at most the window). */
  seconds(): number {
    return this.samples.length;
  }

  /** Own ship-seconds on the route between planets i and j (both own), or from own i to foreign j (`directed`). */
  flow(i: number, j: number, directed = false): number {
    const k = directed ? `${i}>${j}` : key(i, j);
    return this.samples.reduce((s, x) => s + (x.flows.get(k) ?? 0), 0);
  }

  /** Seconds in which a hostile fleet was within `range` of the planet. */
  hostileSeconds(planetId: string, range: number): number {
    return this.samples.reduce((s, x) => s + (x.near.get(range)?.has(planetId) ? 1 : 0), 0);
  }
}
