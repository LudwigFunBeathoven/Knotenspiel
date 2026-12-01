import { describe, expect, it } from 'vitest';
import { AiController } from '../src/ai/controller';
import { siegeNeed } from '../src/ai/estimate';
import { terrain } from '../src/ai/situation';
import { affordableBuilds, emptyUpgradeView, planUpgrades, upgradeKeep, upgradeTargetValue, type UpgradeContext } from '../src/ai/upgrade-plan';
import type { AiLevel } from '../src/config';
import { createMatch, stepMatch } from '../src/game/match';
import { generateMap } from '../src/gen/generate';
import { createRng } from '../src/sim/rng';
import { step } from '../src/sim/step';
import { rateOf } from '../src/sim/upgrade';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const cfg = config();

/** Planner context with explicit terrain sets; every planet can pay its whole stock. */
function ctx(state: GameState, level: AiLevel, sets: { front?: string[]; threatened?: string[]; border?: string[]; soon?: string[] } = {}, maxOrders = 5): UpgradeContext {
  const own = state.planets.filter((p) => p.owner === 'player');
  const front = new Set(sets.front ?? []);
  return {
    state, config: cfg, spec: cfg.ai.levels[level], faction: 'player', rng: createRng(1), own, front,
    hinterland: new Set(own.filter((p) => !front.has(p.id)).map((p) => p.id)),
    border: new Set(sets.border ?? []), threatened: new Set(sets.threatened ?? []), spare: (p) => p.ships, maxOrders,
    soon: (sets.soon ?? []).map((id) => planet(state, id)),
  };
}

const at = (state: GameState, s: number) => {
  state.tick = s * cfg.tickRate;
  return state;
};

describe('AI upgrades (REQ-N4.10)', () => {
  it('Easy builds only on a full planet, one at a time', () => {
    const state = at(newGame(), 10);
    planet(state, 'home').ships = 30; // 75 % of the cap
    expect(planUpgrades(ctx(state, 'easy'), 'early', emptyUpgradeView()).orders).toEqual([]);
    planet(state, 'home').ships = 36; // 90 %
    const { orders } = planUpgrades(ctx(state, 'easy'), 'early', emptyUpgradeView());
    expect(orders.map((o) => [o.planet.id, o.kind, o.cost])).toEqual([['home', 'level', 20]]);
    planet(state, 'home').build = { kind: 'level', ticksLeft: 10, totalTicks: 60, cost: 20 };
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').ships = 20;
    expect(planUpgrades(ctx(state, 'easy'), 'early', emptyUpgradeView()).orders).toEqual([]);
  });

  it('Medium builds only in the hinterland, largest first, at most two, with the surcharge of its own orders', () => {
    const state = at(newGame(), 10);
    for (const id of ['neutral-a', 'neutral-b']) planet(state, id).owner = 'player';
    planet(state, 'home').ships = 40;
    planet(state, 'neutral-a').ships = 20;
    planet(state, 'neutral-b').ships = 60;
    const { orders } = planUpgrades(ctx(state, 'normal', { front: ['home'] }), 'early', emptyUpgradeView());
    // neutral-b (size 3): 30; neutral-a (size 1): 10 × 1.2 for the level ordered just before.
    expect(orders.map((o) => [o.planet.id, o.cost])).toEqual([['neutral-b', 30], ['neutral-a', 12]]);
    expect(planUpgrades(ctx(state, 'normal', { front: ['home'] }), 'late', emptyUpgradeView()).orders).toEqual([]);
  });

  it('respects the order budget of the decision', () => {
    const state = at(newGame(), 10);
    for (const id of ['neutral-a', 'neutral-b']) planet(state, id).owner = 'player';
    for (const p of state.planets) p.ships = 60;
    expect(planUpgrades(ctx(state, 'hard', {}, 1), 'early', emptyUpgradeView()).orders).toHaveLength(1);
  });

  it('Hard builds at the front only on safe chokepoints, after the attacks', () => {
    const state = at(newGame(), 400);
    const { chokepoints } = terrain(state);
    const chokes = [...chokepoints].map((i) => state.planets[i]).filter((p) => p.owner !== 'enemy');
    for (const p of state.planets) {
      if (p.owner === 'neutral') p.owner = 'player';
      p.ships = 60;
    }
    state.capitalChoice.player = 'done';
    const front = state.planets.filter((p) => p.owner === 'player').map((p) => p.id);
    const late = planUpgrades(ctx(state, 'hard', { front }), 'late', emptyUpgradeView());
    expect(chokes.length).toBeGreaterThan(0);
    expect(late.orders.map((o) => o.planet.id).sort()).toEqual(chokes.map((p) => p.id).sort());
    const threatened = chokes.map((p) => p.id);
    expect(planUpgrades(ctx(state, 'hard', { front, threatened }), 'late', emptyUpgradeView()).orders).toEqual([]);
    expect(planUpgrades(ctx(state, 'hard', { front }), 'early', emptyUpgradeView()).orders).toEqual([]);
  });

  it('Hard skips builds that do not pay back in the remaining game', () => {
    const state = at(newGame(), 3600);
    planet(state, 'home').ships = 40;
    planet(state, 'home').level = 1;
    state.capitalChoice.player = 'done';
    const plan = planUpgrades(ctx(state, 'hard'), 'early', emptyUpgradeView());
    expect(plan.view.levels[0].score).toBeLessThan(0);
    expect(plan.orders).toEqual([]);
  });
});

describe('AI capital (REQ-N4.11)', () => {
  it('Easy waits until 60 s and takes its largest planet', () => {
    const state = at(newGame(), 59);
    planet(state, 'neutral-b').owner = 'player';
    planet(state, 'neutral-b').ships = 58;
    planet(state, 'home').ships = 40;
    expect(planUpgrades(ctx(state, 'easy'), 'early', emptyUpgradeView()).orders.filter((o) => o.kind === 'capital')).toEqual([]);
    at(state, 60);
    const { orders } = planUpgrades(ctx(state, 'easy'), 'early', emptyUpgradeView());
    expect(orders.map((o) => [o.planet.id, o.kind, o.cost])).toEqual([['neutral-b', 'capital', 45]]);
  });

  it('Medium takes the largest hinterland planet', () => {
    const state = at(newGame(), 20);
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').ships = 20;
    planet(state, 'home').ships = 40;
    const plan = planUpgrades(ctx(state, 'normal', { front: ['home'] }), 'early', emptyUpgradeView());
    expect(plan.orders[0]).toMatchObject({ kind: 'capital', cost: 15 });
    expect(plan.orders[0].planet.id).toBe('neutral-a');
  });

  it('Hard waits for a clearly better candidate it can pay soon and never settles for a much worse one', () => {
    const state = at(newGame(), 30);
    planet(state, 'neutral-b').owner = 'player';
    planet(state, 'neutral-b').ships = 40; // capital 45, +15 in 20 s
    planet(state, 'home').ships = 40; // capital 30, affordable now, but scores below 80 % of neutral-b
    const plan = planUpgrades(ctx(state, 'hard'), 'early', emptyUpgradeView());
    expect(plan.view.capital[0].id).toBe('neutral-b');
    expect(plan.orders.filter((o) => o.kind === 'capital')).toEqual([]);
    expect(plan.orders.some((o) => o.planet.id === 'neutral-b')).toBe(false); // no level where the capital will go
    expect(plan.view.waiting).toBe('neutral-b');
    planet(state, 'neutral-b').ships = 10; // out of reach for now: still no worse capital
    const later = planUpgrades(ctx(state, 'hard'), 'early', emptyUpgradeView());
    expect(later.orders.filter((o) => o.kind === 'capital')).toEqual([]);
    expect(later.view.waiting).toBeNull();
    planet(state, 'neutral-b').owner = 'neutral'; // alone, home is the best and affordable
    expect(planUpgrades(ctx(state, 'hard'), 'early', emptyUpgradeView()).orders[0]).toMatchObject({ kind: 'capital', cost: 30 });
  });

  it('Hard waits for a larger planet it is about to take', () => {
    const state = at(newGame(), 10);
    planet(state, 'home').ships = 40;
    planet(state, 'home').size = 1;
    planet(state, 'enemy').ships = 0; // no hostile planet next to neutral-b
    planet(state, 'enemy').owner = 'neutral';
    const plan = planUpgrades(ctx(state, 'hard', { soon: ['neutral-b'] }), 'early', emptyUpgradeView());
    expect(plan.orders.filter((o) => o.kind === 'capital')).toEqual([]);
    expect(plan.view.waiting).toBe('neutral-b');
    // Easy and Medium do not look ahead.
    planet(state, 'home').ships = 40;
    at(state, 60);
    expect(planUpgrades(ctx(state, 'easy', { soon: ['neutral-b'] }), 'early', emptyUpgradeView()).orders[0]?.kind).toBe('capital');
  });

  it('Medium without hinterland waits; with a chosen capital it saves there and builds no level on it', () => {
    const state = at(newGame(), 20);
    planet(state, 'home').ships = 40;
    expect(planUpgrades(ctx(state, 'normal', { front: ['home'] }), 'early', emptyUpgradeView()).orders).toEqual([]);
    planet(state, 'neutral-b').owner = 'player';
    planet(state, 'neutral-b').ships = 40; // capital 45: not yet
    const plan = planUpgrades(ctx(state, 'normal', { front: ['home'] }), 'early', emptyUpgradeView());
    expect(plan.view.waiting).toBe('neutral-b');
    expect(plan.save).toMatchObject({ ships: 40 });
    expect(plan.orders).toEqual([]);
  });

  it('Hard prefers a capital away from the hostile border', () => {
    const state = at(newGame(), 30);
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').size = 2;
    for (const id of ['home', 'neutral-a']) planet(state, id).ships = 40;
    const plan = planUpgrades(ctx(state, 'hard', { front: ['home'], border: ['home'] }), 'early', emptyUpgradeView());
    expect(plan.orders.find((o) => o.kind === 'capital')?.planet.id).toBe('neutral-a');
  });
});

describe('AI targets and reserve (REQ-N4.12)', () => {
  it('values upgraded planets and capitals higher, counting the levels taken over', () => {
    const state = newGame();
    const p = planet(state, 'enemy');
    const base = upgradeTargetValue(p, cfg);
    expect(base).toBeCloseTo(0.5);
    p.level = 2;
    expect(upgradeTargetValue(p, cfg)).toBeCloseTo(0.5 * 1.5 * 1.5); // one level taken over, × (1 + 0.25 × 2)
    p.capital = true;
    expect(upgradeTargetValue(p, cfg)).toBeCloseTo(0.5 * 1.5 * 1.5 * 1.5);
    expect(upgradeTargetValue(p, config({ upgrade: { ...cfg.upgrade, levelLoss: 'all' } }))).toBeCloseTo(0.5 * 1.5 * 1.5);
  });

  it('Hard keeps more ships on upgraded planets and on the capital', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 40;
    expect(upgradeKeep(home, cfg.ai.levels.hard)).toBe(0);
    home.level = 2;
    home.capital = true;
    expect(upgradeKeep(home, cfg.ai.levels.hard)).toBe(Math.ceil(40 * 0.4));
    expect(upgradeKeep(home, cfg.ai.levels.normal)).toBe(0);
  });
});

describe('AI controller with upgrades', () => {
  it('orders builds through upgrade commands only when allowed', () => {
    for (const upgrades of [true, false]) {
      const match = createMatch(generateMap('m', 4, cfg), cfg, {}, 4);
      const ai = new AiController('enemy', 'hard', 4, cfg, upgrades);
      let builds = 0;
      for (let t = 0; t < 120 * cfg.tickRate; t++) {
        const commands = ai.tick(match.state);
        builds += commands.filter((c) => c.type === 'upgrade').length;
        stepMatch(match, commands);
      }
      if (upgrades) expect(builds).toBeGreaterThan(0);
      else expect(builds).toBe(0);
    }
  });
});

describe('siege need (REQ-N4.12)', () => {
  /** Runs a siege with the simulation rules: does `attackers` take the planet? */
  function takes(garrison: number, level: number, capital: boolean, attackers: number): boolean {
    const state = newGame();
    const p = planet(state, 'enemy');
    Object.assign(p, { ships: garrison, size: 3, level, capital });
    planet(state, 'neutral-b').owner = 'enemy'; // keeps the game running
    state.battles.push({ planetId: p.id, attackers: [{ owner: 'player', ships: attackers }], progress: 0, round: 0 } as never);
    for (let t = 0; t < 120 * cfg.tickRate && p.owner === 'enemy' && state.battles.length > 0; t++) step(state, cfg);
    return p.owner === 'player';
  }

  it('asks for enough ships to take a producing garrison, and the garrison alone is not enough', () => {
    for (const [garrison, level, capital] of [[20, 0, false], [30, 2, false], [20, 2, true]] as const) {
      const rate = rateOf({ size: 3, level, capital }, cfg);
      const need = siegeNeed(garrison, rate, cfg);
      expect(need).toBeGreaterThan(garrison);
      expect(takes(garrison, level, capital, Math.ceil(need * 1.1)), `${garrison}/${level}/${capital}`).toBe(true);
      if (level > 0 || capital) expect(takes(garrison, level, capital, garrison + 1)).toBe(false);
    }
    expect(siegeNeed(20, 0, cfg)).toBe(20);
  });
});

describe('build check after sends', () => {
  it('drops a build when a send at the minimum share leaves too little', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 71;
    const send = { type: 'send' as const, owner: 'player' as const, sources: ['home'], target: 'neutral-a', share: 0.1 };
    // The send takes floor(7.1) = 7 ships and leaves 64.
    expect(affordableBuilds('player', [send], [{ planet: home, kind: 'level', cost: 64 }])).toEqual([{ type: 'upgrade', owner: 'player', planet: 'home', kind: 'level' }]);
    expect(affordableBuilds('player', [send], [{ planet: home, kind: 'level', cost: 65 }])).toEqual([]);
  });
});
