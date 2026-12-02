import { describe, expect, it } from 'vitest';
import { joinBattle, resolveBattles } from '../src/sim/battle';
import { produce } from '../src/sim/production';
import { step } from '../src/sim/step';
import { capitalOf, capOf, escalationOf, orderUpgrade, rateOf, upgradeCostOf } from '../src/sim/upgrade';
import type { Fleet, GameState, Owner } from '../src/sim/types';
import { config, newGame, planet, upgradeCmd } from './helpers';

const cfg = config();
const ticks = (s: number) => Math.round(s * cfg.tickRate);

function fleet(owner: Fleet['owner'], ships: number): Fleet {
  return { id: 99, owner, ships, fromId: 'home', toId: 'x', progress: 1, targetId: 'x', route: [], space: false, battleId: null };
}

/** Resolves battles until none is running. */
function fight(state: GameState): void {
  let guard = 0;
  while (state.battles.length > 0 && guard++ < 20000) {
    state.events = [];
    resolveBattles(state, cfg);
  }
}

/** `by` takes the planet with a large attack. */
function capture(state: GameState, id: string, by: Owner): void {
  const p = planet(state, id);
  p.ships = 1;
  joinBattle(state, p, fleet(by, 50), 0);
  fight(state);
  expect(p.owner).toBe(by);
}

/** Steps until all builds are applied. */
function finishBuilds(state: GameState, seconds = 7): void {
  for (let i = 0; i < ticks(seconds); i++) step(state, cfg);
}

describe('types and levels (REQ-N5.01)', () => {
  it('production and cap per type, level and size; the cap is rounded down', () => {
    expect(rateOf({ size: 3, type: 'shipyard', level: 2 }, cfg)).toBeCloseTo(1.5);
    expect(capOf({ size: 3, type: 'shipyard', level: 2 }, cfg)).toBe(120);
    expect(rateOf({ size: 2, type: 'fortress', level: 1 }, cfg)).toBeCloseTo(0.55);
    expect(capOf({ size: 2, type: 'fortress', level: 1 }, cfg)).toBe(44);
    expect(capOf({ size: 1, type: 'relay', level: 2 }, cfg)).toBe(24);
    expect(rateOf({ size: 3, type: 'capital', level: 3 }, cfg)).toBeCloseTo(1.875);
    expect(capOf({ size: 3, type: 'capital', level: 3 }, cfg)).toBe(240);
    expect(capOf({ size: 2, type: 'capital', level: 0 }, cfg)).toBe(40);
    expect(rateOf({ size: 2, type: 'none', level: 0 }, cfg)).toBe(0.5);
  });

  it('production follows type and level', () => {
    const state = newGame();
    const home = planet(state, 'home'); // size 2, 0.5/s in the test config
    Object.assign(home, { ships: 0, level: 2 }); // capital level 2: ×2
    for (let i = 0; i < ticks(10); i++) produce(state, cfg);
    expect(home.ships).toBe(10);
  });

  it('highest level per type; a planet without type has no level to build; neutral planets do not build', () => {
    const state = newGame();
    const a = planet(state, 'neutral-a');
    Object.assign(a, { owner: 'player', ships: 500, type: 'shipyard', level: 2 });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'level')).toEqual({ ok: false, error: 'max-level' });
    Object.assign(planet(state, 'home'), { ships: 500, level: 3 });
    expect(orderUpgrade(state, cfg, 'player', 'home', 'capital-level')).toEqual({ ok: false, error: 'max-level' });
    Object.assign(a, { type: 'none', level: 0 });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'level')).toEqual({ ok: false, error: 'invalid-kind' });
    planet(state, 'neutral-b').ships = 500;
    expect(orderUpgrade(state, cfg, 'neutral', 'neutral-b', 'type', 'shipyard')).toEqual({ ok: false, error: 'invalid-planet' });
  });

  it('a siege of a size-3 capital on level 3 ends, and a large enough attack takes it', () => {
    const strong = config({ productionPerSecondBySize: { 1: 0.5, 2: 1, 3: 1.5 } });
    const state = newGame();
    const b = planet(state, 'neutral-b');
    Object.assign(b, { owner: 'enemy', type: 'capital', level: 3, ships: 30 });
    expect(rateOf(b, strong)).toBe(3.75);
    expect(capOf(b, strong)).toBe(240);
    joinBattle(state, b, fleet('player', 20), 0);
    let guard = 0;
    while (state.battles.length > 0 && guard++ < 20000) {
      resolveBattles(state, strong);
      produce(state, strong);
    }
    expect(state.battles).toEqual([]);
    expect(b.owner).toBe('enemy');
    joinBattle(state, b, fleet('player', 400), 0);
    guard = 0;
    while (state.battles.length > 0 && guard++ < 20000) {
      resolveBattles(state, strong);
      produce(state, strong);
    }
    expect(b.owner).toBe('player');
  });
});

describe('type choice and change (REQ-N5.02)', () => {
  it('the first build chooses the type on level 1; the next build gives level 2', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 60 });
    step(state, cfg, [upgradeCmd('neutral-a', 'type', 'player', 'fortress')]);
    expect(planet(state, 'neutral-a').build).toMatchObject({ kind: 'type', target: 'fortress' });
    finishBuilds(state, 3.2);
    expect(planet(state, 'neutral-a')).toMatchObject({ type: 'fortress', level: 1, build: null });
    step(state, cfg, [upgradeCmd('neutral-a', 'level')]);
    finishBuilds(state, 3.2);
    expect(planet(state, 'neutral-a')).toMatchObject({ type: 'fortress', level: 2 });
  });

  it('a change costs like level 1, takes twice as long, loses a level (at least 1), and the old type works until it ends', () => {
    const state = newGame();
    const b = planet(state, 'neutral-b');
    Object.assign(b, { owner: 'player', ships: 60, type: 'shipyard', level: 2 });
    const cost = upgradeCostOf(state, cfg, b, 'change');
    expect(cost).toBe(Math.ceil(10 * 3 * 1.05));
    step(state, cfg, [upgradeCmd('neutral-b', 'change', 'player', 'relay')]);
    expect(b.build?.totalTicks).toBe(ticks(6));
    finishBuilds(state, 5.9);
    expect(b).toMatchObject({ type: 'shipyard', level: 2 });
    finishBuilds(state, 0.2);
    expect(b).toMatchObject({ type: 'relay', level: 1, build: null });
    step(state, cfg, [upgradeCmd('neutral-b', 'change', 'player', 'fortress')]);
    finishBuilds(state, 6.2);
    expect(b).toMatchObject({ type: 'fortress', level: 1 });
  });

  it('rejects changes of the capital, of a planet without type and to the same type, and a second type choice', () => {
    const state = newGame();
    Object.assign(planet(state, 'home'), { ships: 100 });
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 100 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 100, type: 'shipyard', level: 1 });
    expect(orderUpgrade(state, cfg, 'player', 'home', 'change', 'shipyard')).toEqual({ ok: false, error: 'invalid-kind' });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'change', 'shipyard')).toEqual({ ok: false, error: 'invalid-kind' });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-b', 'change', 'shipyard')).toEqual({ ok: false, error: 'invalid-kind' });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-b', 'type', 'relay')).toEqual({ ok: false, error: 'invalid-kind' });
    expect(orderUpgrade(state, cfg, 'player', 'home', 'type', 'relay')).toEqual({ ok: false, error: 'invalid-kind' });
  });

  it('one build per planet, none during a battle, the cost is paid at the start', () => {
    const state = newGame();
    const a = planet(state, 'neutral-a');
    Object.assign(a, { owner: 'player', ships: 60 });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'type', 'shipyard')).toMatchObject({ ok: true, cost: 11 });
    expect(a.ships).toBe(49);
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'level')).toEqual({ ok: false, error: 'busy' });
    joinBattle(state, planet(state, 'home'), fleet('enemy', 5), 0);
    planet(state, 'home').ships = 100;
    expect(orderUpgrade(state, cfg, 'player', 'home', 'capital-level')).toEqual({ ok: false, error: 'in-battle' });
    a.ships = 0;
    a.build = null;
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'type', 'relay')).toEqual({ ok: false, error: 'too-expensive' });
  });
});

describe('costs and surcharge per planet (REQ-N5.03)', () => {
  it('base costs per build', () => {
    const state = newGame(); // the player holds one planet: no surcharge
    const home = planet(state, 'home');
    expect([0, 1, 2].map((level) => upgradeCostOf(state, cfg, { ...home, level }, 'capital-level'))).toEqual([20, 40, 60]);
    const shipyard = { ...home, type: 'shipyard' as const, level: 1 };
    expect(upgradeCostOf(state, cfg, shipyard, 'level')).toBe(40);
    expect(upgradeCostOf(state, cfg, { ...home, type: 'none' }, 'type')).toBe(20);
    expect(upgradeCostOf(state, cfg, shipyard, 'change')).toBe(20);
    expect(upgradeCostOf(state, cfg, { ...home, type: 'none' }, 'relocate')).toBe(40); // relocation while a capital stands
    home.owner = 'enemy'; // no capital of the player left: re-election
    const other = { ...planet(state, 'neutral-b'), owner: 'player' as const };
    state.planets.push({ ...other, id: 'x' });
    expect(upgradeCostOf(state, cfg, other, 'relocate')).toBe(120);
  });

  it('+5 % per planet held beyond the first, at the start of the build; it drops after losing planets', () => {
    const state = newGame();
    const extra = (n: number) => {
      state.planets = state.planets.filter((p) => !p.id.startsWith('x'));
      for (let i = 0; i < n; i++) state.planets.push({ ...planet(state, 'neutral-a'), id: `x${i}`, owner: 'player' });
    };
    const home = planet(state, 'home');
    expect(escalationOf(state, cfg, 'player')).toBe(1);
    extra(5);
    expect(escalationOf(state, cfg, 'player')).toBeCloseTo(1.25);
    expect(upgradeCostOf(state, cfg, home, 'capital-level')).toBe(25);
    extra(14);
    expect(escalationOf(state, cfg, 'player')).toBeCloseTo(1.7);
    expect(upgradeCostOf(state, cfg, home, 'capital-level')).toBe(34);
    extra(2); // three planets: × 1.1
    expect(upgradeCostOf(state, cfg, home, 'capital-level')).toBe(22);
  });
});

describe('capital (REQ-N5.07)', () => {
  it('the start planets are the capitals on level 0 and can be built up from second 0', () => {
    const state = newGame();
    expect(capitalOf(state, 'player')).toMatchObject({ id: 'home', level: 0 });
    expect(capitalOf(state, 'enemy')).toMatchObject({ id: 'enemy', level: 0 });
    planet(state, 'home').ships = 200;
    for (const level of [1, 2, 3]) {
      step(state, cfg, [upgradeCmd('home', 'capital-level')]);
      finishBuilds(state, 3.2);
      expect(planet(state, 'home').level).toBe(level);
    }
  });

  it('relocation: once, twice as long; the old capital keeps working until it ends, then loses its type, the target loses type and levels', () => {
    const state = newGame();
    const home = planet(state, 'home');
    const b = planet(state, 'neutral-b');
    Object.assign(home, { level: 2, ships: 10 });
    Object.assign(b, { owner: 'player', ships: 100, type: 'shipyard', level: 2 });
    step(state, cfg, [upgradeCmd('neutral-b', 'relocate')]);
    expect(b.build).toMatchObject({ kind: 'relocate', totalTicks: ticks(6), cost: Math.ceil(20 * 3 * 1.05) });
    finishBuilds(state, 5.5);
    expect(capitalOf(state, 'player')?.id).toBe('home');
    finishBuilds(state, 0.6);
    expect(b).toMatchObject({ type: 'capital', level: 0 });
    expect(home).toMatchObject({ type: 'none', level: 0 });
    expect(state.relocation.player).toBe('used');
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').ships = 100;
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'relocate')).toEqual({ ok: false, error: 'no-relocation' });
  });

  it('a capital build still running when the relocation ends is aborted (N6.4, found by random commands)', () => {
    const state = newGame();
    const home = planet(state, 'home');
    const b = planet(state, 'neutral-b');
    Object.assign(home, { level: 1, ships: 200 });
    Object.assign(b, { owner: 'player', ships: 100 });
    step(state, cfg, [upgradeCmd('neutral-b', 'relocate')]);
    finishBuilds(state, 4);
    // The capital level 2 takes 6 s (flat: 3 s) and outlasts the relocation.
    step(state, cfg, [upgradeCmd('home', 'capital-level')]);
    expect(home.build?.kind).toBe('capital-level');
    finishBuilds(state, 8);
    expect(b).toMatchObject({ type: 'capital', level: 0 });
    expect(home).toMatchObject({ type: 'none', level: 0, build: null });
  });

  it('re-election after every loss, at double cost; it does not use up the relocation', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 100 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 200 });
    capture(state, 'home', 'enemy');
    expect(capitalOf(state, 'player')).toBeUndefined();
    expect(orderUpgrade(state, cfg, 'player', 'neutral-b', 'relocate')).toMatchObject({ ok: true, cost: Math.ceil(40 * 3 * 1.05) });
    finishBuilds(state, 6.2);
    expect(capitalOf(state, 'player')?.id).toBe('neutral-b');
    expect(state.relocation.player).toBe('open');
    capture(state, 'neutral-b', 'enemy');
    planet(state, 'neutral-a').ships = 100;
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'relocate').ok).toBe(true);
  });

  it('only one capital build at a time', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 100 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 200 });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'relocate').ok).toBe(true);
    expect(orderUpgrade(state, cfg, 'player', 'neutral-b', 'relocate')).toEqual({ ok: false, error: 'no-relocation' });
  });
});

describe('capture (REQ-N5.08)', () => {
  it('shipyard, fortress, relay lose a level, at least level 1 stays; the conqueror keeps the type', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner: 'enemy', type: 'shipyard', level: 2 });
    capture(state, 'neutral-b', 'player');
    expect(planet(state, 'neutral-b')).toMatchObject({ owner: 'player', type: 'shipyard', level: 1 });
    capture(state, 'neutral-b', 'enemy');
    expect(planet(state, 'neutral-b')).toMatchObject({ owner: 'enemy', type: 'shipyard', level: 1 });
  });

  it('a captured capital becomes a planet without type; a running build aborts with an event', () => {
    const state = newGame();
    const enemy = planet(state, 'enemy');
    Object.assign(enemy, { level: 2, ships: 100 });
    planet(state, 'neutral-b').owner = 'enemy'; // keeps the game running
    orderUpgrade(state, cfg, 'enemy', 'enemy', 'capital-level');
    enemy.ships = 1;
    joinBattle(state, enemy, fleet('player', 50), 0);
    state.events = [];
    let events: GameState['events'] = [];
    for (let i = 0; i < 2000 && state.battles.length > 0; i++) {
      state.events = [];
      resolveBattles(state, cfg);
      events = events.concat(state.events);
    }
    expect(enemy).toMatchObject({ owner: 'player', type: 'none', level: 0, build: null });
    expect(events.find((e) => e.type === 'build-abort')).toMatchObject({ planetId: 'enemy', owner: 'enemy', kind: 'capital-level' });
    expect(events.find((e) => e.type === 'type-capture')).toMatchObject({ planetType: 'capital', capitalLost: true, lost: 2, taken: 0 });
  });

  it('a preset neutral type goes to the first conqueror without loss', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { type: 'fortress', level: 1 });
    capture(state, 'neutral-b', 'player');
    expect(planet(state, 'neutral-b')).toMatchObject({ owner: 'player', type: 'fortress', level: 1 });
  });
});
