import type { GameConfig } from '../config';
import { topology } from '../sim/routes';
import type { BuildableType, BuildKind, Planet } from '../sim/types';
import { capitalOf, capOf, escalationOf, rateOf, upgradeCostOf, upgradeError } from '../sim/upgrade';
import { remainingSeconds } from './type-choice';
import { terrain } from './situation';
import type { UpgradeContext, UpgradeOrder, UpgradeView } from './upgrade-plan';

/** Whether the planet may take an order of this kind apart from its price. */
export function orderable(ctx: UpgradeContext, p: Planet, kind: BuildKind, target?: BuildableType): boolean {
  const error = upgradeError(ctx.state, ctx.config, ctx.faction, p.id, kind, target);
  return error === null || error === 'too-expensive';
}

/** Production of a capital of `p`'s size on `level`, as gain over a planet without type. */
const capitalGain = (p: Planet, level: number, config: GameConfig) =>
  rateOf({ size: p.size, type: 'capital', level }, config) - rateOf({ size: p.size }, config);

/** Risk of a capital on `p`: the share of its value lost at the hostile border or the front. */
function riskOf(ctx: UpgradeContext, p: Planet): number {
  const { state, config, faction } = ctx;
  const { adjacency } = topology(state);
  const atBorder =
    p.owner === faction ? ctx.border.has(p.id) : adjacency[state.planets.indexOf(p)].some((j) => ![faction, 'neutral'].includes(state.planets[j].owner));
  if (atBorder) return config.ai.capitalBorderRisk;
  return ctx.front.has(p.id) || p.owner !== faction ? config.ai.capitalBorderRisk / 2 : 0;
}

/**
 * Hard's value of the next capital level (REQ-N5.14): production gain over the remaining game plus
 * the cap gained as holding value; per ship spent, like the other builds.
 */
export function capitalLevelScore(ctx: UpgradeContext, p: Planet, cost: number): number {
  const { config, state } = ctx;
  const next = { size: p.size, type: 'capital' as const, level: p.level + 1 };
  const value = (rateOf(next, config) - rateOf(p, config)) * remainingSeconds(state, config) + (capOf(next, config) - capOf(p, config)) * config.ai.capitalHoldWeight;
  return (value - cost) / cost;
}

/**
 * Relocation (REQ-N5.14): Medium moves a capital that lies on the hostile border to its largest
 * hinterland planet of size 3; Hard relocates when a target's capital, rebuilt to the current level
 * and weighted by its risk, outweighs the current one plus the cost and the levels lost.
 */
function relocation(ctx: UpgradeContext, current: Planet, view: UpgradeView): UpgradeOrder | null {
  const { state, config, spec } = ctx;
  if (spec.relocate === 'never' || state.relocation[ctx.faction] !== 'open') return null;
  const pool = ctx.own.filter((p) => p !== current && orderable(ctx, p, 'relocate') && !ctx.threatened.has(p.id));
  let target: Planet | undefined;
  if (spec.relocate === 'border') {
    if (!ctx.border.has(current.id)) return null;
    const { choke } = terrain(state);
    target = pool
      .filter((p) => p.size === 3 && ctx.hinterland.has(p.id))
      .sort((a, b) => choke[state.planets.indexOf(a)] - choke[state.planets.indexOf(b)] || a.id.localeCompare(b.id))[0];
  } else {
    const remaining = remainingSeconds(state, config);
    const rebuild = config.upgrade.capitalCost.slice(0, current.level).reduce((s, c) => s + c, 0);
    const keep = capitalGain(current, current.level, config) * remaining * (1 - riskOf(ctx, current));
    let best = 0;
    for (const p of pool) {
      const cost = upgradeCostOf(state, config, p, 'relocate') + rebuild * p.size * escalationOf(state, config, ctx.faction);
      const value = capitalGain(p, current.level, config) * remaining * (1 - riskOf(ctx, p)) - keep - cost;
      if (value > best) {
        best = value;
        target = p;
      }
    }
  }
  if (!target) return null;
  const cost = upgradeCostOf(state, config, target, 'relocate');
  view.capital.push({ id: target.id, kind: 'relocate', cost, score: 0 });
  return ctx.spare(target) >= cost ? { planet: target, kind: 'relocate', cost } : null;
}

/** Cost of making a planet the capital by re-election, also for a planet the faction does not own yet. */
const reelectCostFor = ({ state, config, faction }: UpgradeContext, p: Planet) =>
  Math.ceil(config.upgrade.reelectCost * p.size * escalationOf(state, config, faction) - 1e-9);

/**
 * Re-election after losing the capital (REQ-N5.14): Easy takes its largest planet, Medium its largest
 * hinterland planet (tie: smaller chokepoint value), Hard rates the candidates (production of a
 * level-1 capital over the remaining game × (1 − risk) − cost) and waits for a clearly better one it
 * is about to take or can pay soon. `view.waiting` names the planet the capital will go to.
 */
function reelection(ctx: UpgradeContext, view: UpgradeView): UpgradeOrder | null {
  const { state, config, spec } = ctx;
  if (!ctx.own.some((p) => orderable(ctx, p, 'relocate'))) return null;
  const remaining = remainingSeconds(state, config);
  const { choke } = terrain(state);
  const chokeOf = (p: Planet) => choke[state.planets.indexOf(p)];
  let pool = ctx.own.filter((p) => orderable(ctx, p, 'relocate') && !ctx.threatened.has(p.id));
  if (spec.capitalChoice === 'largest-hinterland') pool = pool.filter((p) => ctx.hinterland.has(p.id));
  const rate = (p: Planet) => {
    const cost = reelectCostFor(ctx, p);
    return { p, cost, score: capitalGain(p, 1, config) * remaining * (1 - riskOf(ctx, p)) - cost };
  };
  const rated = pool.map(rate);
  const soon = spec.capitalWait ? ctx.soon.map(rate) : [];
  if (spec.capitalChoice === 'score') rated.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));
  else rated.sort((a, b) => b.p.size - a.p.size || chokeOf(a.p) - chokeOf(b.p) || a.p.id.localeCompare(b.p.id));
  soon.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id));
  view.capital = [...rated, ...soon].sort((a, b) => b.score - a.score).slice(0, 4).map((r) => ({ id: r.p.id, kind: 'relocate', cost: r.cost, score: Math.round(r.score) }));
  const best = rated[0];
  if (soon[0] && (!best || soon[0].score * config.ai.capitalTolerance > best.score)) {
    view.waiting = soon[0].p.id;
    return null;
  }
  if (!best) return null;
  const ready = (r: (typeof rated)[number]) => ctx.spare(r.p) >= r.cost;
  const order = (r: (typeof rated)[number]): UpgradeOrder => ({ planet: r.p, kind: 'relocate', cost: r.cost });
  if (!spec.capitalWait) {
    if (ready(best)) return order(best);
    view.waiting = best.p.id;
    return null;
  }
  // Hard: an affordable candidate nearly as good as the best is taken; a clearly better one is waited
  // for while its stock and production can pay for it within the wait time.
  const good = rated.find((r) => r.score >= best.score * config.ai.capitalTolerance && ready(r));
  if (good) return order(good);
  const growth = Math.min(rateOf(best.p, config) * config.ai.capitalWaitTime, Math.max(0, capOf(best.p, config) - best.p.ships));
  if (best.p.ships + growth >= best.cost) view.waiting = best.p.id;
  return null;
}

/**
 * Capital orders of the early phase (REQ-N5.14): re-election without a capital; otherwise the
 * relocation where the level's rule asks for it. The capital levels themselves are candidates of
 * the build plan (with priority on Medium).
 */
export function planCapital(ctx: UpgradeContext, view: UpgradeView): UpgradeOrder | null {
  if (ctx.state.tick / ctx.config.tickRate < ctx.spec.capitalEarliest) return null;
  const current = capitalOf(ctx.state, ctx.faction);
  return current ? relocation(ctx, current, view) : reelection(ctx, view);
}
