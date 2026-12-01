import type { AiLevelSpec, GameConfig } from '../config';
import type { Rng } from '../sim/rng';
import { sendCount } from '../sim/send';
import type { BuildableType, BuildKind, Command, Faction, GameState, Planet } from '../sim/types';
import { capitalOf, capOf, captureLoss, rateOf, upgradeCostOf } from '../sim/upgrade';
import { capitalLevelScore, orderable, planCapital } from './capital-plan';
import { isChokepoint, nextBuild, changeFor, typeValue, typeValues, type BuildChoice, type TypeContext } from './type-choice';

export { remainingSeconds } from './type-choice';

type Kind = BuildKind;

/** One candidate as the debug view shows it (REQ-N4.13, N5.20). */
export interface UpgradeCandidate {
  id: string;
  kind: Kind;
  target?: BuildableType;
  cost: number;
  /** Net gain over the expected rest of the game per ship spent (re-election: absolute, risk-weighted). */
  score: number;
  /** Hard's value per type for a planet without type. */
  values?: Partial<Record<BuildableType, number>>;
}

export interface UpgradeView {
  levels: UpgradeCandidate[];
  capital: UpgradeCandidate[];
  /** Orders of the last decision. */
  ordered: { id: string; kind: Kind; target?: BuildableType }[];
  /** The capital will go to this planet (saving or waiting). */
  waiting: string | null;
}

export const emptyUpgradeView = (): UpgradeView => ({ levels: [], capital: [], ordered: [], waiting: null });

/** What the planner needs from the controller's decision. */
export interface UpgradeContext extends TypeContext {
  rng: Rng;
  own: Planet[];
  threatened: Set<string>;
  /** Foreign planets the forecast sees in own hands within the capital wait time (Hard: "erreichbar"). */
  soon: Planet[];
  /** Ships the planet can pay now without weakening defence or planned sends. */
  spare: (p: Planet) => number;
  /** Orders left in this decision's budget. */
  maxOrders: number;
}

export interface UpgradeOrder {
  planet: Planet;
  kind: Kind;
  target?: BuildableType;
  cost: number;
}

export interface UpgradeDecision {
  orders: UpgradeOrder[];
  /** Easy and Medium save on their chosen capital: ships the sends must leave there. */
  save: { planet: Planet; ships: number } | null;
  view: UpgradeView;
}

/** The trigger of REQ-N4.10: Easy waits for a full planet; Medium and Hard pay from the forecast surplus. */
function triggered(ctx: UpgradeContext, p: Planet, cost: number): boolean {
  if (ctx.spec.upgradeTrigger !== 'full') return ctx.spare(p) >= cost;
  // Easy (E33, "zurückhaltender"): only full planets. Part 4 also kept the reserve after paying; with
  // the surcharge per planet (E55) Easy then hardly built at all (N5.3).
  return p.ships >= capOf(p, ctx.config) * ctx.config.ai.upgradeFullShare && ctx.spare(p) >= cost;
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Planets where types and levels may be built in this phase (REQ-N4.10, N5.13): early the
 * hinterland (Easy: every planet); late, after the attacks, the safe front chokepoints for Hard
 * and for Medium's fortresses.
 */
function places(ctx: UpgradeContext, phase: 'early' | 'late'): Planet[] {
  const { spec, own, front, hinterland, threatened, state } = ctx;
  if (phase === 'early') return spec.upgradeWhere === 'all' ? own : own.filter((p) => hinterland.has(p.id));
  if (spec.upgradeWhere !== 'hinterland-and-safe-chokepoints' && spec.typeChoice !== 'rules') return [];
  return own.filter((p) => front.has(p.id) && !threatened.has(p.id) && isChokepoint(state, p));
}

/** Value of a build per ship spent (ordering of Hard, debug view). */
function scoreOf(ctx: UpgradeContext, p: Planet, choice: BuildChoice, cost: number): number {
  if (choice.kind === 'capital-level') return capitalLevelScore(ctx, p, cost);
  const type = p.type === 'none' || p.type === 'capital' ? null : p.type;
  const now = type ? typeValue(ctx, p, type, p.level) : 0;
  let after = now;
  if (choice.kind === 'type') after = typeValue(ctx, p, choice.target!, 1);
  else if (choice.kind === 'level' && type) after = typeValue(ctx, p, type, p.level + 1);
  else if (choice.kind === 'change') after = typeValue(ctx, p, choice.target!, Math.max(1, p.level - 1));
  return (after - now - cost) / cost;
}

interface Candidate {
  p: Planet;
  choice: BuildChoice;
  cost: number;
  score: number;
}

/**
 * Build plan of one decision (REQ-N4.10, N5.13, N5.14). Phase 'early' (before redistribution and
 * attacks) handles the capital (re-election, relocation, levels) and the hinterland; phase 'late'
 * (after attacks) the safe front chokepoints, so those only get what the attacks left over.
 */
export function planUpgrades(ctx: UpgradeContext, phase: 'early' | 'late', view: UpgradeView): UpgradeDecision {
  const { state, config, spec, own } = ctx;
  const running = own.filter((p) => p.build).length;
  const limit = (spec.upgradeConcurrent > 0 ? spec.upgradeConcurrent : Infinity) - running - view.ordered.length;
  let slots = Math.min(limit, ctx.maxOrders);
  const orders: UpgradeOrder[] = [];
  let save: UpgradeDecision['save'] = null;
  if (phase === 'early') {
    const capital = planCapital(ctx, view);
    if (capital && slots > 0) {
      orders.push(capital);
      slots -= 1;
    }
    const target = view.waiting ? own.find((p) => p.id === view.waiting) : undefined;
    if (target && !spec.capitalWait) save = { planet: target, ships: Math.min(target.ships, upgradeCostOf(state, config, target, 'relocate')) };
  }
  // Planets ordered earlier in this decision (the other phase) are taken: with `upgradeWhere: 'all'`
  // (tall profile) a front chokepoint is a place of both phases (N6.4).
  const taken = new Set([...orders.map((o) => o.planet.id), ...view.ordered.map((o) => o.id)]);
  if (view.waiting) taken.add(view.waiting);
  const candidates: Candidate[] = [];
  for (const p of places(ctx, phase)) {
    if (taken.has(p.id) || p.type === 'capital') continue;
    const choice = changeFor(ctx, p) ?? nextBuild(ctx, p);
    if (!choice || !orderable(ctx, p, choice.kind, choice.target)) continue;
    const cost = upgradeCostOf(state, config, p, choice.kind);
    candidates.push({ p, choice, cost, score: scoreOf(ctx, p, choice, cost) });
  }
  // The capital's next level: from `capitalEarliest`, wherever the capital lies.
  const capital = capitalOf(state, ctx.faction);
  let capitalCandidate: Candidate | null = null;
  if (phase === 'early' && capital && !taken.has(capital.id) && state.tick / config.tickRate >= spec.capitalEarliest && orderable(ctx, capital, 'capital-level')) {
    const cost = upgradeCostOf(state, config, capital, 'capital-level');
    capitalCandidate = { p: capital, choice: { kind: 'capital-level' }, cost, score: capitalLevelScore(ctx, capital, cost) };
    if (!spec.capitalPriority) candidates.push(capitalCandidate);
  }
  if (spec.upgradeOrder === 'random') shuffle(candidates, ctx.rng);
  else if (spec.upgradeOrder === 'largest') candidates.sort((a, b) => b.p.size - a.p.size || a.p.id.localeCompare(b.p.id));
  else candidates.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));
  // Medium builds its capital before other builds (REQ-N5.14).
  if (spec.capitalPriority && capitalCandidate) candidates.unshift(capitalCandidate);
  if (phase === 'early' || view.levels.length === 0) {
    view.levels = candidates.slice(0, 5).map((c) => ({
      id: c.p.id,
      kind: c.choice.kind,
      target: c.choice.target,
      cost: c.cost,
      score: Math.round(c.score * 10) / 10,
      ...(spec.typeChoice === 'value' && c.choice.kind === 'type' ? { values: typeValues(ctx, c.p) } : {}),
    }));
  }
  for (const c of candidates) {
    if (slots <= 0) break;
    if (spec.upgradeOrder === 'gain' && c.score <= 0) continue;
    if (!triggered(ctx, c.p, c.cost)) {
      // The capital with priority saves for its next level once it lies in the hinterland: sends leave
      // the cost there (REQ-N5.14). Saving on the start planet during the expansion cost too much (N5.3).
      if (c === capitalCandidate && spec.capitalPriority && !save && ctx.hinterland.has(c.p.id)) save = { planet: c.p, ships: Math.min(c.p.ships, c.cost) };
      continue;
    }
    orders.push({ planet: c.p, kind: c.choice.kind, target: c.choice.target, cost: c.cost });
    slots -= 1;
  }
  for (const o of orders) view.ordered.push({ id: o.planet.id, kind: o.kind, target: o.target });
  return { orders, save, view };
}

/**
 * Build commands that the stock still pays after this decision's sends: a send never takes less
 * than the minimum share, so it can take more than was reserved for it.
 */
export function affordableBuilds(owner: Faction, sends: readonly Command[], builds: readonly UpgradeOrder[]): Command[] {
  const stock = new Map(builds.map((b) => [b.planet.id, b.planet.ships]));
  for (const c of sends) {
    if (c.type !== 'send') continue;
    for (const id of c.sources) {
      const ships = stock.get(id);
      if (ships !== undefined) stock.set(id, ships - sendCount(ships, c.share));
    }
  }
  return builds
    .filter((b) => (stock.get(b.planet.id) ?? 0) >= b.cost)
    .map((b) => ({ type: 'upgrade', owner, planet: b.planet.id, kind: b.kind, ...(b.target ? { target: b.target } : {}) }));
}

/**
 * Target value of a foreign planet (REQ-N4.12, N5.15): the production it has after the capture
 * (a level less, a capital becomes a planet without type), × (1 + bonus × level), × bonus for a capital.
 */
export function upgradeTargetValue(planet: Planet, config: GameConfig, state?: GameState): number {
  const after = { type: planet.type, level: planet.level };
  captureLoss(after);
  let value = rateOf({ size: planet.size, ...after }, config) * (1 + config.ai.targetLevelBonus * planet.level);
  if (planet.type === 'capital') value *= config.ai.targetCapitalBonus;
  // A fortress on a chokepoint blocks the way (REQ-N5.15).
  if (state && planet.type === 'fortress' && isChokepoint(state, planet)) value *= config.ai.targetFortressChokeBonus;
  return value;
}

/** Extra ships Hard keeps on its own fortresses and on the capital at the hostile border (REQ-N4.12, N5.15). */
export function upgradeKeep(planet: Planet, spec: AiLevelSpec): number {
  const share =
    planet.type === 'capital' ? spec.capitalReserve + spec.upgradeReserve * planet.level : planet.type === 'fortress' ? spec.upgradeReserve * planet.level : 0;
  return Math.ceil(planet.ships * share);
}
