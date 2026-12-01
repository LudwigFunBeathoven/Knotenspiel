import type { AiLevelSpec, GameConfig } from '../config';
import type { Rng } from '../sim/rng';
import { topology } from '../sim/routes';
import { capitalAvailable, capOf, levelCost, rateOf, upgradeError } from '../sim/upgrade';
import { sendCount } from '../sim/send';
import type { Command, Faction, GameState, Planet, UpgradeCommand } from '../sim/types';
import { terrain } from './situation';

type Kind = UpgradeCommand['kind'];

/** One candidate as the debug view shows it (REQ-N4.13). */
export interface UpgradeCandidate {
  id: string;
  kind: Kind;
  cost: number;
  /** Net production gain over the expected rest of the game per ship spent (capital: absolute, risk-weighted). */
  score: number;
}

export interface UpgradeView {
  levels: UpgradeCandidate[];
  capital: UpgradeCandidate[];
  /** Orders of the last decision. */
  ordered: { id: string; kind: Kind }[];
  /** Hard saves for this capital candidate. */
  waiting: string | null;
}

export const emptyUpgradeView = (): UpgradeView => ({ levels: [], capital: [], ordered: [], waiting: null });

/** What the planner needs from the controller's decision. */
export interface UpgradeContext {
  state: GameState;
  config: GameConfig;
  spec: AiLevelSpec;
  faction: Faction;
  rng: Rng;
  own: Planet[];
  front: Set<string>;
  hinterland: Set<string>;
  /** Own planets bordering a hostile planet (decision E17). */
  border: Set<string>;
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
  cost: number;
}

export interface UpgradeDecision {
  orders: UpgradeOrder[];
  /** Easy and Medium save on their chosen capital: ships the sends must leave there. */
  save: { planet: Planet; ships: number } | null;
  view: UpgradeView;
}

/** Seconds of game the AI still expects (payback horizon). */
export function remainingSeconds(state: GameState, config: GameConfig): number {
  return Math.max(config.ai.minRemaining, config.ai.expectedGame - state.tick / config.tickRate);
}

const gainOf = (p: Planet, config: GameConfig, kind: Kind) =>
  rateOf(kind === 'level' ? { ...p, level: p.level + 1 } : { ...p, capital: true }, config) - rateOf(p, config);

/** Whether the planet may take an order of this kind apart from its price. */
function orderable(ctx: UpgradeContext, p: Planet, kind: Kind): boolean {
  const error = upgradeError(ctx.state, ctx.config, ctx.faction, p.id, kind);
  return error === null || error === 'too-expensive';
}

/** The trigger of REQ-N4.10: Easy waits for a full planet; Medium and Hard pay from the forecast surplus. */
function triggered(ctx: UpgradeContext, p: Planet, cost: number): boolean {
  if (ctx.spec.upgradeTrigger !== 'full') return ctx.spare(p) >= cost;
  // Easy (E33, "zurückhaltender"): only full planets, and it keeps its usual reserve after paying.
  const full = p.ships >= capOf(p, ctx.config) * ctx.config.ai.upgradeFullShare;
  return full && ctx.spare(p) - Math.ceil(p.ships * ctx.spec.reserve) >= cost;
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Planets where levels may be built in this phase (REQ-N4.10, "Ort"). */
function levelPlaces(ctx: UpgradeContext, phase: 'early' | 'late'): Planet[] {
  const { spec, own, front, hinterland, threatened, state } = ctx;
  if (phase === 'early') return spec.upgradeWhere === 'all' ? own : own.filter((p) => hinterland.has(p.id));
  if (spec.upgradeWhere !== 'hinterland-and-safe-chokepoints') return [];
  const { chokepoints } = terrain(state);
  return own.filter((p) => front.has(p.id) && !threatened.has(p.id) && chokepoints.has(state.planets.indexOf(p)));
}

/** Capital cost for this faction, also for a planet it does not own yet. */
const capitalCostFor = ({ state, config, faction }: UpgradeContext, p: Planet) =>
  config.upgrade.capitalCost * p.size * (state.capitalChoice[faction] === 'rebuild' ? config.upgrade.rebuildCostFactor : 1);

/** Capital choice (REQ-N4.11). */
function chooseCapital(ctx: UpgradeContext, view: UpgradeView): UpgradeOrder | null {
  // view.waiting names the planet the capital will go to; no level is built there meanwhile.
  const { state, config, spec, faction } = ctx;
  const none = null;
  if (!capitalAvailable(state, faction) || state.tick / config.tickRate < spec.capitalEarliest) return none;
  const remaining = remainingSeconds(state, config);
  const { choke } = terrain(state);
  const chokeOf = (p: Planet) => choke[state.planets.indexOf(p)];
  let pool = ctx.own.filter((p) => orderable(ctx, p, 'capital') && !ctx.threatened.has(p.id));
  if (spec.capitalChoice === 'largest-hinterland') pool = pool.filter((p) => ctx.hinterland.has(p.id));
  const { adjacency } = topology(state);
  const atBorder = (p: Planet) =>
    p.owner === faction ? ctx.border.has(p.id) : adjacency[state.planets.indexOf(p)].some((j) => ![faction, 'neutral'].includes(state.planets[j].owner));
  const risk = (p: Planet) => (atBorder(p) ? config.ai.capitalBorderRisk : ctx.front.has(p.id) || p.owner !== faction ? config.ai.capitalBorderRisk / 2 : 0);
  const rate = (p: Planet) => {
    const cost = capitalCostFor(ctx, p);
    const score = gainOf(p, config, 'capital') * remaining * (1 - risk(p)) - cost;
    return { p, cost, score };
  };
  const rated = pool.map(rate);
  const soon = spec.capitalWait ? ctx.soon.map(rate) : [];
  if (spec.capitalChoice === 'score') rated.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));
  else rated.sort((a, b) => b.p.size - a.p.size || chokeOf(a.p) - chokeOf(b.p) || a.p.id.localeCompare(b.p.id));
  soon.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));
  view.capital = [...rated, ...soon].sort((a, b) => b.score - a.score).slice(0, 4).map((r) => ({ id: r.p.id, kind: 'capital', cost: r.cost, score: Math.round(r.score) }));
  const best = rated[0];
  // Hard: a planet about to be taken that is clearly better is worth waiting for.
  if (soon[0] && (!best || soon[0].score * config.ai.capitalTolerance > best.score)) {
    view.waiting = soon[0].p.id;
    return none;
  }
  if (!best) return none;
  const ready = (r: (typeof rated)[number]) => ctx.spare(r.p) >= r.cost;
  const order = (r: (typeof rated)[number]): UpgradeOrder => ({ planet: r.p, kind: 'capital', cost: r.cost });
  if (!spec.capitalWait) {
    if (ready(best)) return order(best);
    view.waiting = best.p.id;
    return none;
  }
  // Hard: an affordable candidate nearly as good as the best is taken; a clearly better one is waited for
  // while its stock and production can pay for it within the wait time. A much worse capital is never taken.
  const good = rated.find((r) => r.score >= best.score * config.ai.capitalTolerance && ready(r));
  if (good) return order(good);
  const growth = Math.min(rateOf(best.p, config) * config.ai.capitalWaitTime, Math.max(0, capOf(best.p, config) - best.p.ships));
  if (best.p.ships + growth >= best.cost) view.waiting = best.p.id;
  return none;
}

/**
 * Upgrade plan of one decision (REQ-N4.10, N4.11). Phase 'early' (before redistribution and
 * attacks) handles the capital and levels in the hinterland, phase 'late' (after attacks) Hard's
 * safe front chokepoints, so those only get what the attacks left over.
 */
export function planUpgrades(ctx: UpgradeContext, phase: 'early' | 'late', view: UpgradeView): UpgradeDecision {
  const { state, config, spec, own } = ctx;
  const running = own.filter((p) => p.build).length;
  const limit = (spec.upgradeConcurrent > 0 ? spec.upgradeConcurrent : Infinity) - running - view.ordered.length;
  let slots = Math.min(limit, ctx.maxOrders);
  const orders: UpgradeOrder[] = [];
  let save: UpgradeDecision['save'] = null;
  if (phase === 'early') {
    const capital = chooseCapital(ctx, view);
    if (capital && slots > 0) {
      orders.push(capital);
      slots -= 1;
    }
    const target = view.waiting ? ctx.own.find((p) => p.id === view.waiting) : undefined;
    if (target && !spec.capitalWait) save = { planet: target, ships: Math.min(target.ships, capitalCostFor(ctx, target)) };
  }
  const remaining = remainingSeconds(state, config);
  const taken = new Set(orders.map((o) => o.planet.id));
  if (view.waiting) taken.add(view.waiting);
  const candidates = levelPlaces(ctx, phase)
    .filter((p) => !taken.has(p.id) && orderable(ctx, p, 'level'))
    .map((p) => {
      const cost = levelCost(state, config, p);
      return { p, cost, score: (gainOf(p, config, 'level') * remaining - cost) / cost };
    });
  if (spec.upgradeOrder === 'random') shuffle(candidates, ctx.rng);
  else if (spec.upgradeOrder === 'largest') candidates.sort((a, b) => b.p.size - a.p.size || a.p.id.localeCompare(b.p.id));
  else candidates.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));
  if (phase === 'early' || view.levels.length === 0) {
    view.levels = candidates.slice(0, 5).map((c) => ({ id: c.p.id, kind: 'level', cost: c.cost, score: Math.round(c.score * 10) / 10 }));
  }
  let pending = view.ordered.filter((o) => o.kind === 'level').length;
  for (const c of candidates) {
    if (slots <= 0) break;
    if (spec.upgradeOrder === 'gain' && c.score <= 0) continue;
    // Levels ordered in this decision raise the surcharge of the next one.
    const cost = levelCost(state, config, c.p, pending);
    if (!triggered(ctx, c.p, cost)) continue;
    orders.push({ planet: c.p, kind: 'level', cost });
    pending += 1;
    slots -= 1;
  }
  for (const o of orders) view.ordered.push({ id: o.planet.id, kind: o.kind });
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
    .map((b) => ({ type: 'upgrade', owner, planet: b.planet.id, kind: b.kind }));
}

/**
 * Target value factor of a foreign planet (REQ-N4.12): its capture destroys a level and takes the
 * rest, so the value counts the production after capture, × (1 + bonus × level), × bonus for a capital.
 */
export function upgradeTargetValue(planet: Planet, config: GameConfig): number {
  const loss = config.upgrade.levelLoss === 'all' ? planet.level : Math.min(planet.level, config.upgrade.levelLoss);
  const after = rateOf({ size: planet.size, level: planet.level - loss, capital: false }, config);
  let value = after * (1 + config.ai.targetLevelBonus * planet.level);
  if (planet.capital) value *= config.ai.targetCapitalBonus;
  return value;
}

/** Extra ships Hard keeps on its own upgraded planets and on the capital (REQ-N4.12). */
export function upgradeKeep(planet: Planet, spec: AiLevelSpec): number {
  const share = spec.upgradeReserve * planet.level + (planet.capital ? spec.capitalReserve : 0);
  return Math.ceil(planet.ships * share);
}
