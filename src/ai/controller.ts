import type { AiLevel, AiLevelSpec, GameConfig } from '../config';
import { createRng, type Rng } from '../sim/rng';
import { totalShips } from '../sim/state';
import { capOf, rateOf } from '../sim/upgrade';
import type { BuildableType, Command, Faction, GameState, Planet, SimEvent } from '../sim/types';
import { committed, expectedGarrison, strikePotential, targetNeed, threats, type Threat } from './estimate';
import { Builder } from './builder';
import { defend } from './defend';
import { forecast, forecastThreats, surplus, type PlanetForecast } from './forecast';
import { cutPlanets, hostileOnWay, spaceAllowed } from './network';
import { planOf, towerLoss, travelSeconds } from './paths';
import { plannedTransfers } from './redistribute';
import { hostileBorder, situation, terrain, type Situation } from './situation';
import { affordableBuilds, emptyUpgradeView, type UpgradeOrder, upgradeKeep, upgradeTargetValue, type UpgradeView } from './upgrade-plan';

/** Everything one decision works with; built once per decision. */
interface Decision {
  state: GameState;
  own: Planet[];
  threatened: Map<string, Threat>;
  reserved: Map<string, number>;
  sit: Situation;
  /** Own planets bordering a hostile planet (E17). */
  border: Set<string>;
  fc: Map<string, PlanetForecast> | null;
  /** Hostile planets whose loss splits the hostile network (Hard). */
  cuts: Set<string>;
  /** Strike potential per planet, memoised for this decision. */
  strike: Map<string, number>;
}

/** What the AI currently plans; shown by the debug view (REQ-N2.07). */
export interface AiIntent {
  targetId: string | null;
  planned: number;
  expected: number;
  threatIds: string[];
  /** Front planets of the last decision (REQ-N3.12). */
  frontIds: string[];
  /** Redistributions of the last decision (REQ-N3.07, N3.12). */
  transfers: { from: string; to: string; ships: number }[];
  /** Upgrade and capital candidates of the last decision (REQ-N4.13). */
  upgrade: UpgradeView;
  /** Hostile fortresses on the ways of the last decision's attacks (avoided or counted, REQ-N5.20). */
  towers: string[];
}

interface TargetOption {
  planet: Planet;
  need: number;
  /** Need without the hold surcharge; used when the full need cannot be raised. */
  baseNeed: number;
  expected: number;
  score: number;
}

/**
 * Heuristic opponent (REQ-N2.05). Decides at jittered intervals, sends only through commands
 * (applied via send()), and uses its own seeded generator for every random choice.
 */
export class AiController {
  intent: AiIntent = { targetId: null, planned: 0, expected: 0, threatIds: [], frontIds: [], transfers: [], upgrade: emptyUpgradeView(), towers: [] };
  private readonly spec: AiLevelSpec;
  private readonly rng: Rng;
  private readonly builder: Builder;
  private readonly everOwned = new Set<string>();
  private nextDecision: number;
  private orderTicks: number[] = [];
  private weakenedAt = new Map<string, number>();
  /** Hard gathers for this target on this front planet until the given tick (REQ-N3.08). */
  private gather: { targetId: string; stagingId: string; until: number } | null = null;

  constructor(
    readonly faction: Faction,
    readonly level: AiLevel,
    seed: number,
    private readonly config: GameConfig,
    /** Whether this AI may upgrade and build a capital (REQ-N4.14 compares with and without). */
    readonly upgrades = true,
    /** Types this AI may build; null = all (REQ-N5.16 compares with shipyards only). */
    readonly allowedTypes: readonly BuildableType[] | null = null,
    /** Tall profile (REQ-N5.19): conquers only up to this many own planets, then builds; null = no limit. */
    readonly maxPlanets: number | null = null,
  ) {
    this.spec = config.ai.levels[level];
    this.rng = createRng(seed);
    this.builder = new Builder(faction, this.spec, config, this.rng, allowedTypes, maxPlanets);
    this.nextDecision = Math.round(this.spec.startDelay * config.tickRate);
  }

  /** Records foreign captures for opportunism. Call with each tick's events. */
  observe(events: readonly SimEvent[], tick: number): void {
    for (const e of events) {
      if (e.type === 'battle-end' && e.outcome === 'captured' && e.owner !== this.faction) this.weakenedAt.set(e.planetId, tick);
    }
  }

  /** Commands for the coming tick. */
  tick(state: GameState): Command[] {
    if (state.status !== 'playing') return [];
    if (this.upgrades) this.builder.sample(state);
    if (state.tick < this.nextDecision) return [];
    const { interval, jitter } = this.spec;
    this.nextDecision = state.tick + Math.max(1, Math.round(interval * (1 + this.rng.range(-jitter, jitter)) * this.config.tickRate));
    return this.decide(state);
  }

  private ticks(seconds: number): number {
    return Math.round(seconds * this.config.tickRate);
  }

  private orderBudget(tick: number): number {
    this.orderTicks = this.orderTicks.filter((t) => tick - t < this.ticks(60));
    return Math.min(this.spec.ordersPerDecision, this.spec.ordersPerMinute - this.orderTicks.length);
  }

  private command(planet: Planet, targetId: string, ships: number): Command | null {
    if (ships <= 0 || planet.ships <= 0) return null;
    const share = Math.min(1, Math.max(this.config.charge.min, ships / planet.ships));
    return { type: 'send', owner: this.faction, sources: [planet.id], target: targetId, share };
  }

  private strikeOf(d: Decision, planet: Planet): number {
    let v = d.strike.get(planet.id);
    if (v === undefined) {
      v = strikePotential(d.state, this.config, this.faction, planet);
      d.strike.set(planet.id, v);
    }
    return v;
  }

  /** Ships a source may give away now. */
  private available(d: Decision, planet: Planet): number {
    const threat = d.threatened.get(planet.id);
    if (threat && this.spec.defense !== 'none') return 0;
    let keep = Math.ceil(planet.ships * this.spec.reserve);
    if (this.spec.threatKeep > 0) {
      const potential = this.strikeOf(d, planet) * this.spec.threatKeep;
      keep = Math.max(keep, Math.ceil(potential) + 1);
    }
    if (this.spec.terrain === 'full' && d.sit.front.has(planet.id)) {
      // Hard keeps its own front chokepoints strong.
      const i = d.state.planets.indexOf(planet);
      if (terrain(d.state).chokepoints.has(i)) keep = Math.max(keep, Math.ceil(planet.ships * this.config.ai.chokeReserve));
    }
    keep = Math.min(keep, Math.floor(capOf(planet, this.config) * this.config.ai.maxKeepOfCap));
    if ((this.spec.upgradeReserve > 0 || this.spec.capitalReserve > 0) && d.border.has(planet.id)) keep += upgradeKeep(planet, this.spec);
    let give = planet.ships - keep - (d.reserved.get(planet.id) ?? 0);
    // With a forecast: never give away more than the planet can spare without falling.
    const f = d.fc?.get(planet.id);
    if (f) give = Math.min(give, surplus(f, d.reserved.get(planet.id) ?? 0));
    return Math.max(0, give);
  }

  /** Builds of one phase (REQ-N4.10, N5.13); each build is one order. */
  private upgrade(d: Decision, phase: 'early' | 'late', maxOrders: number, out: UpgradeOrder[]): number {
    if (!this.upgrades) return 0;
    if (phase === 'early') this.builder.observe(d);
    const orders = this.builder.run({ ...d, strikeOf: (p) => this.strikeOf(d, p) }, phase, maxOrders, this.intent.upgrade);
    for (const o of orders) {
      out.push(o);
      this.orderTicks.push(d.state.tick);
    }
    return orders.length;
  }

  private decide(state: GameState): Command[] {
    let budget = this.orderBudget(state.tick);
    if (budget <= 0) return [];
    const fc = this.spec.forecastHorizon > 0 ? forecast(state, this.config, this.spec.forecastHorizon) : null;
    // With a forecast, a planet is threatened when the forecast sees it fall (REQ-N3.06).
    const threatList = this.spec.defense === 'none' ? [] : fc ? forecastThreats(state, fc, this.faction, this.config.tickRate) : threats(state, this.config, this.faction);
    const d: Decision = {
      state,
      own: state.planets.filter((p) => p.owner === this.faction),
      threatened: new Map(threatList.map((t) => [t.planet.id, t])),
      reserved: new Map(),
      sit: situation(state, this.config, this.faction),
      border: hostileBorder(state, this.faction),
      fc,
      cuts: new Set(),
      strike: new Map(),
    };
    if (this.spec.terrain === 'full') {
      for (const f of state.factions) if (f !== this.faction) for (const id of cutPlanets(state, f)) d.cuts.add(id);
    }
    const commands: Command[] = [];
    const order = (cmds: Command[]) => {
      if (cmds.length === 0) return;
      commands.push(...cmds);
      this.orderTicks.push(state.tick);
      budget -= 1;
    };
    // The last target stays in the intent while own ships are still on the way or fighting there.
    const keep = this.intent.targetId !== null && committed(state, this.faction, this.intent.targetId) > 0;
    const base = { threatIds: threatList.map((t) => t.planet.id), frontIds: [...d.sit.front], transfers: [], upgrade: emptyUpgradeView(), towers: [] };
    this.intent = keep ? { ...this.intent, ...base } : { targetId: null, planned: 0, expected: 0, ...base };
    let newTarget = false;

    for (const t of threatList) {
      if (budget <= 0) break;
      order(defend({ ...d, config: this.config, spec: this.spec, faction: this.faction, available: (p) => this.available(d, p), command: (p, id, n) => this.command(p, id, n) }, t));
    }
    // Builds come after sends in the command list, so the sends see the stock they were planned with.
    const builds: UpgradeOrder[] = [];
    budget -= this.upgrade(d, 'early', budget, builds);

    // Full hinterland planets waste production: redistribute them before attacking.
    const wasting = d.own.some((p) => d.sit.hinterland.has(p.id) && p.ships >= capOf(p, this.config) * this.config.ai.waveFullShare);
    if (wasting && budget > 0) order(this.redistribute(d));

    const options = this.rankTargets(d);
    for (let i = 0; i < options.length && budget > 0; ) {
      let pick = i;
      if (pick + 1 < options.length && this.rng.next() < this.spec.errorRate) pick += 1;
      const [option] = options.splice(pick, 1);
      const cmds = this.attack(d, option);
      if (cmds.length > 0 && !newTarget) {
        newTarget = true;
        this.intent = { ...this.intent, targetId: option.planet.id, planned: option.need, expected: option.expected };
      }
      order(cmds);
    }
    budget -= this.upgrade(d, 'late', budget, builds);
    if (!wasting && budget > 0) order(this.redistribute(d));
    return [...commands, ...affordableBuilds(this.faction, commands, builds)];
  }

  private redistribute(d: Decision): Command[] {
    const transfers = plannedTransfers(d.state, this.config, this.spec, this.faction, d.sit, (p) => this.available(d, p));
    const commands: Command[] = [];
    for (const t of transfers) {
      const cmd = this.command(t.from, t.to.id, t.ships);
      if (!cmd) continue;
      d.reserved.set(t.from.id, (d.reserved.get(t.from.id) ?? 0) + t.ships);
      commands.push(cmd);
      this.intent.transfers.push({ from: t.from.id, to: t.to.id, ships: t.ships });
    }
    return commands;
  }

  private rankTargets(d: Decision): TargetOption[] {
    const { state } = d;
    const sources = this.sourcesOf(d).filter((p) => this.available(d, p) > 0);
    if (sources.length === 0) return [];
    const options: TargetOption[] = [];
    const mine = totalShips(state, this.faction);
    const hostile = state.factions.filter((f) => f !== this.faction).reduce((s, f) => s + totalShips(state, f), 0);
    const neutralsLeft = state.planets.some((p) => p.owner === 'neutral');
    // Stalemate breaker: when most own planets are full, production is being wasted; attack anyway.
    const full = d.own.filter((p) => p.ships >= capOf(p, this.config) * this.config.ai.waveFullShare).length;
    const stalled = d.own.length > 0 && full / d.own.length >= this.config.ai.stalemateFullShare;
    const mayAttackHostile = !neutralsLeft || stalled || mine >= hostile * this.spec.superiority;
    // Tall: at the limit only planets it held before (recapture) remain targets (REQ-N5.19).
    for (const p of d.own) this.everOwned.add(p.id);
    const capped = this.maxPlanets !== null && d.own.length >= this.maxPlanets;
    for (const planet of state.planets) {
      if (planet.owner === this.faction || (capped && !this.everOwned.has(planet.id))) continue;
      if (planet.owner !== 'neutral' && !mayAttackHostile) continue;
      const times = sources.map((s) => travelSeconds(state, this.config, this.faction, s, planet));
      const nearest = Math.min(...times);
      const nearestSource = sources[times.indexOf(nearest)];
      let expected = expectedGarrison(state, this.config, this.spec, this.faction, planet, nearest);
      if (this.spec.terrain !== 'none') {
        // Hostile fleets on the planned route will fight the attack on its way (REQ-N3.08).
        const plan = planOf(state, this.config, this.faction, nearestSource, planet);
        if (plan) expected += hostileOnWay(state, this.faction, nearestSource.id, plan);
      }
      // A producing garrison grows during the siege; upgraded planets produce a lot (REQ-N4.12).
      if (this.spec.estimate !== 'current') expected = targetNeed(planet, expected, this.config, this.spec.towerAware);
      // Threat-aware levels bring enough to hold the planet against a counter-strike.
      const hold = this.spec.holdFactor > 0 ? Math.ceil(this.strikeOf(d, planet) * this.spec.holdFactor) : 0;
      const baseNeed = Math.ceil(expected * (1 + this.spec.margin)) + 1 - committed(state, this.faction, planet.id);
      const need = baseNeed + hold;
      if (need <= 0) continue;
      let value = this.spec.targetUpgrades ? upgradeTargetValue(planet, this.config, state) : rateOf(planet, this.config);
      if (planet.owner !== 'neutral') value *= 2;
      const since = this.weakenedAt.get(planet.id);
      if (this.spec.opportunism && since !== undefined && state.tick - since < this.ticks(this.config.ai.opportunityTime)) value *= 2;
      value *= this.terrainValue(d, planet);
      options.push({ planet, need, baseNeed, expected, score: value / (need + 2 * nearest + 1) });
    }
    return options.sort((a, b) => b.score - a.score || a.planet.id.localeCompare(b.planet.id));
  }

  /** Value multiplier from the terrain picture (REQ-N3.05). */
  private terrainValue(d: Decision, planet: Planet): number {
    if (this.spec.terrain === 'none') return 1;
    const { ai } = this.config;
    let factor = 1 + ai.linkBonus * Math.max(0, (d.sit.links.get(planet.id) ?? 0) - 1);
    if (this.spec.terrain === 'full') {
      const { choke } = terrain(d.state);
      const top = Math.max(...choke, 1e-9);
      factor *= 1 + ai.chokeWeight * (choke[d.state.planets.indexOf(planet)] / top);
      if (d.cuts.has(planet.id)) factor *= 1 + ai.cutBonus;
      if (this.gather && this.gather.targetId === planet.id && this.gather.until > d.state.tick) factor *= 2;
    }
    return factor;
  }

  /** Planets that may attack: with terrain use only front planets (the hinterland redistributes). */
  private sourcesOf(d: Decision): Planet[] {
    if (this.spec.terrain === 'none') return d.own;
    const front = d.own.filter((p) => d.sit.front.has(p.id));
    return front.length > 0 ? front : d.own;
  }

  private attack(d: Decision, option: TargetOption): Command[] {
    const { own } = d;
    const planned = this.attackWith(d, option, option.need);
    if (planned.length > 0 || option.baseNeed >= option.need) return planned;
    // Stalemate breaker: when every own planet is full, production is being wasted, so attack
    // without the hold surcharge rather than not at all.
    const allFull = own.every((p) => p.ships >= capOf(p, this.config) * this.config.ai.waveFullShare);
    return allFull ? this.attackWith(d, option, option.baseNeed) : [];
  }

  private attackWith(d: Decision, option: TargetOption, need: number): Command[] {
    const { state, reserved } = d;
    // Tower-aware levels prefer sources whose way avoids hostile tower ranges unless the detour is
    // more than `towerDetour` longer; the expected tower losses are sent on top (REQ-N5.15).
    const detour = 1 + this.config.ai.towerDetour;
    const sources = this.sourcesOf(d)
      .map((p) => ({ p, give: this.available(d, p), plan: planOf(state, this.config, this.faction, p, option.planet) }))
      .filter((s) => s.give > 0 && s.plan && (!this.spec.avoidSpace || spaceAllowed(s.plan, this.config)))
      .map((s) => {
        const loss = this.spec.towerAware ? towerLoss(state, this.config, this.faction, s.p, s.plan!, option.planet.id) : { ships: 0, towers: [] };
        for (const t of loss.towers) if (!this.intent.towers.includes(t)) this.intent.towers.push(t);
        const extra = Math.ceil(loss.ships);
        return { p: s.p, give: Math.max(0, s.give - extra), extra, time: s.plan!.seconds * (extra > 0 ? detour : 1) };
      })
      .filter((s) => s.give > 0)
      .sort((a, b) => a.time - b.time);
    const { minWaveShare, waveFullShare } = this.config.ai;
    const full = (p: Planet) => p.ships >= capOf(p, this.config) * waveFullShare;
    let chosen: typeof sources = [];
    if (this.spec.coordination === 'single') {
      // One source; if none covers the need, a full source may attack as a wave (later waves follow).
      const one = sources.find((s) => s.give >= need);
      const wave = sources.filter((s) => full(s.p)).sort((a, b) => b.give - a.give)[0];
      if (one) chosen = [one];
      else if (wave && wave.give >= need * minWaveShare) chosen = [wave];
    } else {
      let sum = 0;
      for (const s of sources) {
        if (sum >= need) break;
        chosen.push(s);
        sum += s.give;
      }
      const wavesAllowed = chosen.every((s) => full(s.p)) && sum >= need * minWaveShare;
      if (sum < need && !wavesAllowed) chosen = [];
    }
    if (chosen.length === 0) return [];
    if (this.spec.coordination === 'gather' && chosen.length > 1) return this.gatherFor(d, option, chosen);

    const commands: Command[] = [];
    let missing = Math.max(need, this.config.ai.minSend);
    for (const s of chosen) {
      const arriving = Math.min(s.give, missing);
      const ships = arriving + s.extra;
      if (arriving < this.config.ai.minSend) continue;
      missing -= arriving;
      reserved.set(s.p.id, (reserved.get(s.p.id) ?? 0) + ships);
      const cmd = this.command(s.p, option.planet.id, ships);
      if (cmd) commands.push(cmd);
    }
    return commands;
  }

  /**
   * Hard with several sources: if they would arrive within the arrival window, attack at once;
   * otherwise gather on the source nearest to the target (a front planet) and attack from there
   * on a later decision (REQ-N3.08).
   */
  private gatherFor(d: Decision, option: TargetOption, chosen: { p: Planet; give: number; time: number }[]): Command[] {
    const { state, reserved } = d;
    const spread = Math.max(...chosen.map((s) => s.time)) - Math.min(...chosen.map((s) => s.time));
    const commands: Command[] = [];
    const staging = chosen[0];
    const together = spread <= this.config.ai.arrivalWindow;
    if (!together) this.gather = { targetId: option.planet.id, stagingId: staging.p.id, until: state.tick + this.ticks(this.config.ai.gatherTime) };
    let missing = option.need;
    for (const s of chosen) {
      const ships = Math.min(s.give, missing);
      if (ships < this.config.ai.minSend) continue;
      missing -= ships;
      reserved.set(s.p.id, (reserved.get(s.p.id) ?? 0) + ships);
      // Together: everyone attacks. Gathering: the staging planet waits, the others move there.
      if (!together && s === staging) continue;
      const cmd = this.command(s.p, together ? option.planet.id : staging.p.id, ships);
      if (!cmd) continue;
      commands.push(cmd);
      if (!together) this.intent.transfers.push({ from: s.p.id, to: staging.p.id, ships });
    }
    return commands;
  }
}
