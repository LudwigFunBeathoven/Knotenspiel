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
    strike: () => 0,
    allowed: null,
    hinterlandSince: new Map(),
    traffic: null,
  };
}

const at = (state: GameState, s: number) => {
  state.tick = s * cfg.tickRate;
  return state;
};

const orders = (c: UpgradeContext, phase: 'early' | 'late' = 'early') =>
  planUpgrades(c, phase, emptyUpgradeView()).orders.map((o) => [o.planet.id, o.kind, o.target ?? '', o.cost]);

describe('AI builds (REQ-N4.10, N5.13)', () => {
  it('Easy builds only on a full planet, a random type; one build at a time', () => {
    const state = at(newGame(), 10);
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 40 }); // 67 % of the cap
    expect(orders(ctx(state, 'easy'))).toEqual([]);
    planet(state, 'neutral-b').ships = 58; // 97 %, and 40 % stays after paying 32
    const [order] = orders(ctx(state, 'easy'));
    expect(order.slice(0, 2)).toEqual(['neutral-b', 'type']);
    expect(['shipyard', 'fortress', 'relay']).toContain(order[2]);
    planet(state, 'neutral-b').build = { kind: 'type', target: 'shipyard', ticksLeft: 10, totalTicks: 60, cost: 32 };
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 20 });
    expect(orders(ctx(state, 'easy'))).toEqual([]);
  });

  it('Medium builds only in the hinterland, largest first, at most two; captured types are built up as they are', () => {
    const state = at(newGame(), 10);
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 30, type: 'fortress', level: 1 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 60 });
    expect(orders(ctx(state, 'normal', { front: ['home'] }))).toEqual([['neutral-b', 'type', 'shipyard', 33], ['neutral-a', 'level', '', 22]]);
    expect(orders(ctx(state, 'normal', { front: ['home'] }), 'late')).toEqual([]);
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
    const chokes = [...chokepoints].map((i) => state.planets[i]).filter((p) => p.owner === 'neutral');
    for (const p of state.planets) {
      if (p.owner === 'neutral') p.owner = 'player';
      p.ships = 60;
    }
    planet(state, 'home').level = 3;
    const front = state.planets.filter((p) => p.owner === 'player').map((p) => p.id);
    expect(chokes.length).toBeGreaterThan(0);
    expect(planUpgrades(ctx(state, 'hard', { front }), 'late', emptyUpgradeView()).orders.map((o) => o.planet.id).sort()).toEqual(chokes.map((p) => p.id).sort());
    expect(planUpgrades(ctx(state, 'hard', { front, threatened: chokes.map((p) => p.id) }), 'late', emptyUpgradeView()).orders).toEqual([]);
    expect(planUpgrades(ctx(state, 'hard', { front }), 'early', emptyUpgradeView()).orders).toEqual([]);
  });

  it('the tall profile orders no planet twice in one decision (early and late phase, N6.4)', () => {
    const state = at(newGame(), 400);
    const chokes = [...terrain(state).chokepoints].map((i) => state.planets[i]).filter((p) => p.owner === 'neutral');
    for (const p of state.planets) {
      if (p.owner === 'neutral') p.owner = 'player';
      p.ships = 300;
    }
    const front = state.planets.filter((p) => p.owner === 'player').map((p) => p.id);
    const c = ctx(state, 'normal', { front, border: front });
    const tall = { ...c, spec: { ...c.spec, upgradeWhere: 'all' as const, upgradeConcurrent: 0 } };
    const view = emptyUpgradeView();
    const ids = [...planUpgrades(tall, 'early', view).orders, ...planUpgrades(tall, 'late', view).orders].map((o) => o.planet.id);
    expect(chokes.length).toBeGreaterThan(0);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Hard skips builds that do not pay back in the remaining game', () => {
    const state = at(newGame(), 3600);
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 40, type: 'relay', level: 1 });
    planet(state, 'home').level = 3;
    const plan = planUpgrades(ctx(state, 'hard'), 'early', emptyUpgradeView());
    expect(plan.view.levels[0].score).toBeLessThan(0);
    expect(plan.orders).toEqual([]);
  });
});

describe('AI capital (REQ-N5.07, N5.14)', () => {
  it('builds up the capital first, from 60 s on Easy, 20 s on Medium, 0 s on Hard', () => {
    const state = newGame();
    planet(state, 'home').ships = 40;
    at(state, 59);
    expect(orders(ctx(state, 'easy')).filter((o) => o[1] === 'capital-level')).toEqual([]);
    at(state, 60);
    expect(orders(ctx(state, 'easy'))[0]).toEqual(['home', 'capital-level', '', 20]);
    at(state, 19);
    expect(orders(ctx(state, 'normal'))).toEqual([]);
    at(state, 20);
    expect(orders(ctx(state, 'normal'))[0]).toEqual(['home', 'capital-level', '', 20]);
    at(state, 0);
    expect(orders(ctx(state, 'hard'))[0]).toEqual(['home', 'capital-level', '', 20]);
  });

  it('after losing the capital Medium re-elects its largest hinterland planet and saves there', () => {
    const state = at(newGame(), 30);
    Object.assign(planet(state, 'home'), { owner: 'enemy', type: 'none' });
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 50 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 130 });
    expect(orders(ctx(state, 'normal'))[0]).toEqual(['neutral-b', 'relocate', '', 126]);
    planet(state, 'neutral-b').ships = 60;
    const plan = planUpgrades(ctx(state, 'normal'), 'early', emptyUpgradeView());
    expect(plan.view.waiting).toBe('neutral-b');
    expect(plan.save).toMatchObject({ ships: 60 });
    expect(plan.orders.some((o) => o.planet.id === 'neutral-b')).toBe(false);
  });

  it('Hard re-elects away from the hostile border', () => {
    const state = at(newGame(), 30);
    Object.assign(planet(state, 'home'), { owner: 'enemy', type: 'none' });
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 200, size: 3 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 200 });
    expect(orders(ctx(state, 'hard', { border: ['neutral-b'], front: ['neutral-b'] }))[0]).toEqual(['neutral-a', 'relocate', '', 126]);
  });
});

describe('AI targets and reserve (REQ-N4.12, N5.15)', () => {
  it('values typed planets and capitals higher, counting the level taken over', () => {
    const state = newGame();
    const p = planet(state, 'enemy'); // size 2, 0.5/s; enemy capital level 0
    expect(upgradeTargetValue(p, cfg)).toBeCloseTo(0.5 * 1.5);
    Object.assign(p, { type: 'shipyard', level: 2 });
    expect(upgradeTargetValue(p, cfg)).toBeCloseTo(0.5 * 1.5 * 1.5); // level 1 taken over, × (1 + 0.25 × 2)
    Object.assign(p, { type: 'capital', level: 2 });
    expect(upgradeTargetValue(p, cfg)).toBeCloseTo(0.5 * 1.5 * 1.5); // becomes a planet without type, × 1.5, × 1.5
  });

  it('Hard keeps more ships on typed planets and on the capital', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 40;
    expect(upgradeKeep(home, cfg.ai.levels.hard)).toBe(Math.ceil(40 * 0.2));
    home.level = 2;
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
    Object.assign(p, { ships: garrison, size: 3, type: capital ? 'capital' : level > 0 ? 'shipyard' : 'none', level });
    planet(state, 'neutral-b').owner = 'enemy'; // keeps the game running
    state.battles.push({ planetId: p.id, attackers: [{ owner: 'player', ships: attackers }], progress: 0, round: 0 } as never);
    for (let t = 0; t < 120 * cfg.tickRate && p.owner === 'enemy' && state.battles.length > 0; t++) step(state, cfg);
    return p.owner === 'player';
  }

  it('asks for enough ships to take a producing garrison, and the garrison alone is not enough', () => {
    for (const [garrison, level, capital] of [[20, 0, false], [30, 2, false], [20, 3, true]] as const) {
      const rate = rateOf({ size: 3, type: capital ? 'capital' : level > 0 ? 'shipyard' : 'none', level }, cfg);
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
    expect(affordableBuilds('player', [send], [{ planet: home, kind: 'capital-level', cost: 64 }])).toEqual([{ type: 'upgrade', owner: 'player', planet: 'home', kind: 'capital-level' }]);
    expect(affordableBuilds('player', [send], [{ planet: home, kind: 'capital-level', cost: 65 }])).toEqual([]);
  });
});
