import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { generateMap } from '../src/gen/generate';
import { checkRules } from '../src/gen/rules';
import { legSpeed, plan } from '../src/sim/routes';
import { step } from '../src/sim/step';
import { stagingFactor } from '../src/sim/types-effects';
import { buildSeconds, capOf, orderUpgrade, rateOf } from '../src/sim/upgrade';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet, touched } from './helpers';
import { runSeriesParallel } from '../tools/parallel';

const base = config();
const n6 = config({
  routes: { ownFactor: 1.5, normalFactor: 1, spaceFactor: 0.2 },
  upgrade: { ...base.upgrade, buildTimeScaling: 'linear' },
  types: {
    ...base.types,
    fortress: { ...base.types.fortress, cap: 0.2, towerRate: [0.75, 2] },
    relay: { ...base.types.relay, cap: 0.2, attackFactor: 1.5 },
  },
});

describe('fortress and relay economy (REQ-N6.01, N6.02, E68)', () => {
  it('+10 % production and +20 % cap per level', () => {
    for (const type of ['fortress', 'relay'] as const) {
      expect(rateOf({ size: 2, type, level: 2 }, n6)).toBeCloseTo(0.5 * 1.2);
      expect(capOf({ size: 2, type, level: 1 }, n6)).toBe(48);
      expect(capOf({ size: 3, type, level: 2 }, n6)).toBe(84);
    }
  });

  it('the tower rate per level comes from the configuration', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner: 'enemy', type: 'fortress', level: 2 });
    state.fleets = [{ id: 1, owner: 'player', ships: 30, fromId: 'neutral-b', toId: 'enemy', progress: 0.1, targetId: 'enemy', route: [], space: false, battleId: null }];
    // Held in place like a fleet in a route battle, so it stays in range.
    state.fleets[0].battleId = 99;
    for (let i = 0; i < 10 * n6.tickRate; i++) step(state, n6);
    expect(30 - state.fleets[0].ships).toBe(20);
  });
});

/** Chain home – neutral-a – neutral-b – enemy; the player owns home and neutral-a. */
function chain(): GameState {
  const state = newGame();
  planet(state, 'neutral-a').owner = 'player';
  Object.assign(planet(state, 'neutral-a'), { type: 'relay', level: 1 });
  touched(state);
  return state;
}

describe('relay R1 "Aufmarsch" (REQ-N6.02)', () => {
  it('speeds the owner leaving an own planet towards a foreign one within reach; not foreign fleets, not outside reach', () => {
    const state = chain();
    const [home, a, b] = ['home', 'neutral-a', 'neutral-b'].map((id) => planet(state, id));
    expect(legSpeed(state, n6, 'player', a, b, false)).toBeCloseTo(n6.fleetSpeed * 1.5);
    expect(legSpeed(state, n6, 'player', home, a, false)).toBeCloseTo(n6.fleetSpeed * 1.5 * 1.5);
    expect(legSpeed(state, n6, 'enemy', b, a, false)).toBeCloseTo(n6.fleetSpeed);
    expect(stagingFactor(state, n6, 'player', 'neutral-b', 'enemy')).toBe(1);
    expect(stagingFactor(state, base, 'player', 'neutral-a', 'neutral-b')).toBe(1); // attackFactor 1 = off (R0)
  });

  it('level 1 reaches the routes at the relay, level 2 routes within two nodes', () => {
    const state = newGame();
    Object.assign(planet(state, 'home'), { type: 'relay', level: 1 });
    planet(state, 'neutral-a').owner = 'player';
    touched(state);
    expect(stagingFactor(state, n6, 'player', 'neutral-a', 'neutral-b')).toBe(1);
    planet(state, 'home').level = 2;
    touched(state);
    expect(stagingFactor(state, n6, 'player', 'neutral-a', 'neutral-b')).toBe(1.5);
  });

  it('route planning and flight times use the attack factor', () => {
    const state = chain();
    const r1 = plan(state, n6, 'player', 'neutral-a', 'neutral-b')!;
    const r0 = plan(state, base, 'player', 'neutral-a', 'neutral-b')!;
    expect(r1.seconds).toBeCloseTo(r0.seconds / 1.5);
  });
});

describe('build time per level (REQ-N6.03)', () => {
  it('linear: the level built × base time; type choice level 1; change and relocation twice the base', () => {
    expect(buildSeconds(n6, 'type', 0)).toBe(3);
    expect(buildSeconds(n6, 'level', 1)).toBe(6);
    expect([0, 1, 2].map((l) => buildSeconds(n6, 'capital-level', l))).toEqual([3, 6, 9]);
    expect(buildSeconds(n6, 'change', 2)).toBe(6);
    expect(buildSeconds(n6, 'relocate', 0)).toBe(6);
  });

  it('flat keeps part 5', () => {
    expect([0, 1, 2].map((l) => buildSeconds(base, 'capital-level', l))).toEqual([3, 3, 3]);
    expect(buildSeconds(base, 'change', 1)).toBe(6);
  });

  it('a build takes its time in the simulation', () => {
    const state = newGame();
    Object.assign(planet(state, 'home'), { ships: 200, level: 2 });
    orderUpgrade(state, n6, 'player', 'home', 'capital-level');
    expect(planet(state, 'home').build?.totalTicks).toBe(9 * n6.tickRate);
  });
});

describe('preset types on Klein (REQ-N6.04)', () => {
  it('draw the type by the mix: all three types occur on 200 maps, every map symmetric', () => {
    const types = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const map = generateMap('s', seed, defaultConfig);
      for (const p of map.planets) if (p.type) types.add(p.type);
      expect(checkRules(map, defaultConfig.mapGen.sizes.s, defaultConfig)).toEqual([]);
    }
    expect([...types].sort()).toEqual(['fortress', 'relay', 'shipyard']);
  });
});

describe('parallel bot runner (REQ-N6.05)', () => {
  it('gives the same report with one and with several workers', async () => {
    const setup = { size: 's' as const, a: 'hard' as const, b: 'normal' as const, runs: 6, seed: 3, maxMinutes: 20 };
    const one = await runSeriesParallel(setup, defaultConfig, 1);
    const three = await runSeriesParallel(setup, defaultConfig, 3);
    expect(JSON.stringify(three.summary)).toBe(JSON.stringify(one.summary));
  }, 60000);
});
