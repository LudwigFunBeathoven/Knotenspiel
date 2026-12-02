import type { AiLevelSpec, GameConfig } from '../config';
import type { Rng } from '../sim/rng';
import type { BuildableType, Faction, GameState, Planet } from '../sim/types';
import type { PlanetForecast } from './forecast';
import { surplus } from './forecast';
import type { Situation } from './situation';
import { TrafficLog } from './traffic';
import { planUpgrades, type UpgradeOrder, type UpgradeView } from './upgrade-plan';

/** The parts of a controller decision the builds need. */
export interface BuildDecision {
  state: GameState;
  own: Planet[];
  sit: Situation;
  border: Set<string>;
  threatened: ReadonlyMap<string, unknown>;
  reserved: Map<string, number>;
  fc: Map<string, PlanetForecast> | null;
  /** Hostile strike potential at a planet (memoised by the controller). */
  strikeOf: (p: Planet) => number;
}

/**
 * The AI's builds (REQ-N4.10, N5.13, N5.14): ties the build plan to a decision, pays from the
 * planets' spare ships, reserves what it orders, and remembers how long planets lie in the
 * hinterland (Medium's type change).
 */
export class Builder {
  private readonly hinterlandSince = new Map<string, number>();
  /** Hard watches the traffic for its type valuation (REQ-N6.06). */
  private readonly traffic: TrafficLog | null;

  constructor(
    private readonly faction: Faction,
    private readonly spec: AiLevelSpec,
    private readonly config: GameConfig,
    private readonly rng: Rng,
    private readonly allowed: readonly BuildableType[] | null,
    /** Tall profile: at this many own planets the builds go to every own planet (REQ-N5.19). */
    private readonly maxPlanets: number | null = null,
  ) {
    this.traffic = spec.typeChoice === 'value' ? new TrafficLog(faction, config.types.fortress.towerRange) : null;
  }

  /** Call every tick: samples the traffic once a second. */
  sample(state: GameState): void {
    this.traffic?.sample(state, this.config);
  }

  /** Call once per decision before `run`. */
  observe(d: Omit<BuildDecision, 'strikeOf'>): void {
    for (const p of d.own) {
      if (!d.sit.hinterland.has(p.id)) this.hinterlandSince.delete(p.id);
      else if (!this.hinterlandSince.has(p.id)) this.hinterlandSince.set(p.id, d.state.tick);
    }
    for (const id of [...this.hinterlandSince.keys()]) if (!d.own.some((p) => p.id === id)) this.hinterlandSince.delete(id);
  }

  /**
   * Ships a planet can pay for a build: its stock minus reservations, with a forecast at most its
   * surplus (REQ-N4.10). No threat keep: the forecast covers real attacks, and a build raises the cap.
   */
  private spare(d: BuildDecision, p: Planet): number {
    if (d.threatened.has(p.id) && this.spec.defense !== 'none') return 0;
    const reserved = d.reserved.get(p.id) ?? 0;
    const f = d.fc?.get(p.id);
    return Math.max(0, f ? Math.min(p.ships - reserved, surplus(f, reserved)) : p.ships - reserved);
  }

  /** Foreign planets the forecast sees in own hands within the capital wait time (REQ-N4.11). */
  private soonOwned(d: BuildDecision): Planet[] {
    if (!d.fc || !this.spec.capitalWait) return [];
    const k = Math.min(this.config.ai.capitalWaitTime, this.spec.forecastHorizon) - 1;
    return d.state.planets.filter((p) => p.owner !== this.faction && d.fc!.get(p.id)?.ownerBySecond[k] === this.faction);
  }

  /** Builds of one phase; paid ships count as reserved. Returns the orders (each one order of the budget). */
  run(d: BuildDecision, phase: 'early' | 'late', maxOrders: number, view: UpgradeView): UpgradeOrder[] {
    if (maxOrders <= 0) return [];
    const tall = this.maxPlanets !== null && d.own.length >= this.maxPlanets;
    const ctx = {
      state: d.state,
      config: this.config,
      spec: tall ? { ...this.spec, upgradeWhere: 'all' as const } : this.spec,
      faction: this.faction,
      rng: this.rng,
      own: d.own,
      front: d.sit.front,
      hinterland: d.sit.hinterland,
      border: d.border,
      threatened: new Set(d.threatened.keys()),
      spare: (p: Planet) => this.spare(d, p),
      maxOrders,
      soon: this.soonOwned(d),
      strike: d.strikeOf,
      allowed: this.allowed,
      hinterlandSince: this.hinterlandSince,
      traffic: this.traffic,
    };
    const { orders, save } = planUpgrades(ctx, phase, view);
    const reserve = (id: string, ships: number) => d.reserved.set(id, (d.reserved.get(id) ?? 0) + ships);
    if (save) reserve(save.planet.id, save.ships);
    for (const o of orders) reserve(o.planet.id, o.cost);
    return orders;
  }
}
