import type { AiLevel, AiLevelSpec, GameConfig } from '../config';
import { createRng, type Rng } from '../sim/rng';
import { findPlanet, totalShips } from '../sim/state';
import type { Command, Faction, GameState, Planet, SimEvent } from '../sim/types';
import { committed, expectedGarrison, strikePotential, threats, type Threat } from './estimate';
import { travelSeconds } from './paths';
import { situation } from './situation';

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
}

interface ScheduledSend {
  tick: number;
  sourceId: string;
  targetId: string;
  ships: number;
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
  intent: AiIntent = { targetId: null, planned: 0, expected: 0, threatIds: [], frontIds: [], transfers: [] };
  private readonly spec: AiLevelSpec;
  private readonly rng: Rng;
  private nextDecision: number;
  private orderTicks: number[] = [];
  private scheduled: ScheduledSend[] = [];
  private weakenedAt = new Map<string, number>();

  constructor(
    readonly faction: Faction,
    readonly level: AiLevel,
    seed: number,
    private readonly config: GameConfig,
  ) {
    this.spec = config.ai.levels[level];
    this.rng = createRng(seed);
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
    const commands = this.runScheduled(state);
    if (state.tick < this.nextDecision) return commands;
    const { interval, jitter } = this.spec;
    this.nextDecision = state.tick + Math.max(1, Math.round(interval * (1 + this.rng.range(-jitter, jitter)) * this.config.tickRate));
    return commands.concat(this.decide(state));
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

  private runScheduled(state: GameState): Command[] {
    const due = this.scheduled.filter((s) => s.tick <= state.tick);
    this.scheduled = this.scheduled.filter((s) => s.tick > state.tick);
    const commands: Command[] = [];
    for (const s of due) {
      const source = findPlanet(state, s.sourceId);
      if (!source || source.owner !== this.faction) continue;
      const cmd = this.command(source, s.targetId, Math.min(s.ships, source.ships));
      if (cmd) commands.push(cmd);
    }
    return commands;
  }

  /** Ships a source may give away now. */
  private available(state: GameState, planet: Planet, threatened: Map<string, Threat>, reserved: Map<string, number>): number {
    const threat = threatened.get(planet.id);
    if (threat && this.spec.defense !== 'none') return 0;
    let keep = Math.ceil(planet.ships * this.spec.reserve);
    if (this.spec.threatKeep > 0) {
      const potential = strikePotential(state, this.config, this.faction, planet) * this.spec.threatKeep;
      keep = Math.max(keep, Math.ceil(potential) + 1);
    }
    keep = Math.min(keep, Math.floor(this.config.capBySize[planet.size] * this.config.ai.maxKeepOfCap));
    return Math.max(0, planet.ships - keep - (reserved.get(planet.id) ?? 0));
  }

  private decide(state: GameState): Command[] {
    let budget = this.orderBudget(state.tick);
    if (budget <= 0) return [];
    const own = state.planets.filter((p) => p.owner === this.faction);
    const threatList = this.spec.defense === 'none' ? [] : threats(state, this.config, this.faction);
    const threatened = new Map(threatList.map((t) => [t.planet.id, t]));
    const reserved = new Map<string, number>();
    const commands: Command[] = [];
    const order = (cmds: Command[]) => {
      if (cmds.length === 0) return;
      commands.push(...cmds);
      this.orderTicks.push(state.tick);
      budget -= 1;
    };
    // The last target stays in the intent while own ships are still on the way or fighting there.
    const keep = this.intent.targetId !== null && committed(state, this.faction, this.intent.targetId) > 0;
    const frontIds = [...situation(state, this.config, this.faction).front];
    this.intent = keep
      ? { ...this.intent, threatIds: threatList.map((t) => t.planet.id), frontIds, transfers: [] }
      : { targetId: null, planned: 0, expected: 0, threatIds: threatList.map((t) => t.planet.id), frontIds, transfers: [] };
    let newTarget = false;

    for (const t of threatList) {
      if (budget <= 0) break;
      order(this.defend(state, t, own, threatened, reserved));
    }

    const options = this.rankTargets(state, own, threatened, reserved);
    for (let i = 0; i < options.length && budget > 0; ) {
      let pick = i;
      if (pick + 1 < options.length && this.rng.next() < this.spec.errorRate) pick += 1;
      const [option] = options.splice(pick, 1);
      const cmds = this.attack(state, option, own, threatened, reserved);
      if (cmds.length > 0 && !newTarget) {
        newTarget = true;
        this.intent = { ...this.intent, targetId: option.planet.id, planned: option.need, expected: option.expected };
      }
      order(cmds);
    }
    return commands;
  }

  private defend(state: GameState, t: Threat, own: Planet[], threatened: Map<string, Threat>, reserved: Map<string, number>): Command[] {
    const helpers = own
      .filter((p) => p !== t.planet && !threatened.has(p.id))
      .map((p) => ({ p, time: travelSeconds(state, this.config, this.faction, p, t.planet) }))
      .filter((h) => h.time < t.eta)
      .sort((a, b) => a.time - b.time);
    const commands: Command[] = [];
    let missing = t.deficit;
    for (const { p } of helpers) {
      if (missing <= 0) break;
      const give = Math.min(missing, this.available(state, p, threatened, reserved));
      const cmd = give > 0 ? this.command(p, t.planet.id, give) : null;
      if (!cmd) continue;
      reserved.set(p.id, (reserved.get(p.id) ?? 0) + give);
      missing -= give;
      commands.push(cmd);
    }
    if (missing > 0 && this.spec.defense === 'evacuate' && t.eta <= this.config.ai.evacuateLead) {
      // Cannot be held: move the garrison to the nearest safe own planet before the attack lands.
      const refuge = own
        .filter((p) => p !== t.planet && !threatened.has(p.id))
        .sort((a, b) => travelSeconds(state, this.config, this.faction, t.planet, a) - travelSeconds(state, this.config, this.faction, t.planet, b))[0];
      const cmd = refuge ? this.command(t.planet, refuge.id, t.planet.ships) : null;
      return cmd ? [cmd] : commands;
    }
    return missing > 0 ? [] : commands;
  }

  private rankTargets(state: GameState, own: Planet[], threatened: Map<string, Threat>, reserved: Map<string, number>): TargetOption[] {
    const sources = own.filter((p) => this.available(state, p, threatened, reserved) > 0);
    if (sources.length === 0) return [];
    const options: TargetOption[] = [];
    const mine = totalShips(state, this.faction);
    const hostile = state.factions.filter((f) => f !== this.faction).reduce((s, f) => s + totalShips(state, f), 0);
    const neutralsLeft = state.planets.some((p) => p.owner === 'neutral');
    const mayAttackHostile = !neutralsLeft || mine >= hostile * this.spec.superiority;
    for (const planet of state.planets) {
      if (planet.owner === this.faction) continue;
      if (planet.owner !== 'neutral' && !mayAttackHostile) continue;
      const nearest = Math.min(...sources.map((s) => travelSeconds(state, this.config, this.faction, s, planet)));
      const expected = expectedGarrison(state, this.config, this.spec, this.faction, planet, nearest);
      // Threat-aware levels bring enough to hold the planet against a counter-strike.
      const hold = this.spec.holdFactor > 0 ? Math.ceil(strikePotential(state, this.config, this.faction, planet) * this.spec.holdFactor) : 0;
      const baseNeed = Math.ceil(expected * (1 + this.spec.margin)) + 1 - committed(state, this.faction, planet.id);
      const need = baseNeed + hold;
      if (need <= 0) continue;
      let value = this.config.productionPerSecondBySize[planet.size];
      if (planet.owner !== 'neutral') value *= 2;
      const since = this.weakenedAt.get(planet.id);
      if (this.spec.opportunism && since !== undefined && state.tick - since < this.ticks(this.config.ai.opportunityTime)) value *= 2;
      options.push({ planet, need, baseNeed, expected, score: value / (need + 2 * nearest + 1) });
    }
    return options.sort((a, b) => b.score - a.score || a.planet.id.localeCompare(b.planet.id));
  }

  private attack(state: GameState, option: TargetOption, own: Planet[], threatened: Map<string, Threat>, reserved: Map<string, number>): Command[] {
    const planned = this.attackWith(state, option, option.need, own, threatened, reserved);
    if (planned.length > 0 || option.baseNeed >= option.need) return planned;
    // Stalemate breaker: when every own planet is full, production is being wasted, so attack
    // without the hold surcharge rather than not at all.
    const allFull = own.every((p) => p.ships >= this.config.capBySize[p.size] * this.config.ai.waveFullShare);
    return allFull ? this.attackWith(state, option, option.baseNeed, own, threatened, reserved) : [];
  }

  private attackWith(state: GameState, option: TargetOption, need: number, own: Planet[], threatened: Map<string, Threat>, reserved: Map<string, number>): Command[] {
    const sources = own
      .map((p) => ({ p, give: this.available(state, p, threatened, reserved), time: travelSeconds(state, this.config, this.faction, p, option.planet) }))
      .filter((s) => s.give > 0)
      .sort((a, b) => a.time - b.time);
    const { minWaveShare, waveFullShare } = this.config.ai;
    const full = (p: Planet) => p.ships >= this.config.capBySize[p.size] * waveFullShare;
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

    const latest = Math.max(...chosen.map((s) => s.time));
    const commands: Command[] = [];
    let missing = Math.max(need, this.config.ai.minSend);
    for (const s of chosen) {
      const ships = Math.min(s.give, missing);
      if (ships < this.config.ai.minSend) continue;
      missing -= ships;
      reserved.set(s.p.id, (reserved.get(s.p.id) ?? 0) + ships);
      const delay = latest - s.time;
      if (this.spec.coordination === 'timed' && delay > this.config.ai.arrivalWindow) {
        this.scheduled.push({ tick: state.tick + this.ticks(delay), sourceId: s.p.id, targetId: option.planet.id, ships });
        continue;
      }
      const cmd = this.command(s.p, option.planet.id, ships);
      if (cmd) commands.push(cmd);
    }
    return commands;
  }
}
