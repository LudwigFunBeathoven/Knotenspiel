import { describe, expect, it } from 'vitest';
import { joinBattle, resolveBattles } from '../src/sim/battle';
import { produce } from '../src/sim/production';
import { step } from '../src/sim/step';
import { capitalAvailable, capOf, heldLevels, levelCost, multiplier, orderUpgrade, rateOf } from '../src/sim/upgrade';
import type { Fleet, GameState } from '../src/sim/types';
import { config, newGame, planet, upgradeCmd } from './helpers';

const cfg = config();
const ticks = (s: number) => Math.round(s * cfg.tickRate);

function fleet(owner: Fleet['owner'], ships: number): Fleet {
  return { id: 99, owner, ships, fromId: 'home', toId: 'x', progress: 1, targetId: 'x', route: [], space: false, battleId: null };
}

/** Steps until no battle is running at the planet. */
function fight(state: GameState): void {
  let guard = 0;
  while (state.battles.length > 0 && guard++ < 5000) {
    state.events = [];
    resolveBattles(state, cfg);
  }
}

describe('levels (REQ-N4.01)', () => {
  it('multiply production and cap; the cap is rounded down', () => {
    const p = { size: 3 as const, level: 0, capital: false };
    expect([0, 1, 2].map((level) => multiplier({ ...p, level }, cfg))).toEqual([1, 1.5, 2]);
    expect(rateOf({ ...p, level: 2 }, cfg)).toBe(1.5);
    expect(capOf({ size: 1, level: 1 }, cfg)).toBe(30);
    expect(capOf({ size: 3, level: 2, capital: true }, cfg)).toBe(180);
    expect(multiplier({ size: 1, level: 0, capital: true }, cfg)).toBe(2);
  });

  it('production follows the level', () => {
    const state = newGame();
    const home = planet(state, 'home'); // size 2, 0.5/s in the test config
    home.ships = 0;
    home.level = 2;
    for (let i = 0; i < ticks(10); i++) produce(state, cfg);
    expect(home.ships).toBe(10);
  });

  it('level 2 is the highest; neutral planets do not build', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.level = 2;
    home.ships = 500;
    expect(orderUpgrade(state, cfg, 'player', 'home', 'level')).toEqual({ ok: false, error: 'max-level' });
    planet(state, 'neutral-a').ships = 500;
    expect(orderUpgrade(state, cfg, 'neutral', 'neutral-a', 'level')).toEqual({ ok: false, error: 'invalid-planet' });
  });

  it('a siege of a fully upgraded size-3 capital ends, and a large enough attack takes it', () => {
    const strong = config({ productionPerSecondBySize: { 1: 0.5, 2: 1, 3: 1.5 } });
    const state = newGame();
    const b = planet(state, 'neutral-b');
    Object.assign(b, { owner: 'enemy', level: 2, capital: true, ships: 30 });
    expect(rateOf(b, strong)).toBe(4.5);
    joinBattle(state, b, fleet('player', 20), 0);
    let t = 0;
    while (state.battles.length > 0 && t++ < 4000) {
      resolveBattles(state, strong);
      produce(state, strong);
    }
    expect(state.battles).toHaveLength(0);
    expect(b.owner).toBe('enemy');
    joinBattle(state, b, fleet('player', 400), 0);
    t = 0;
    while (state.battles.length > 0 && t++ < 4000) {
      resolveBattles(state, strong);
      produce(state, strong);
    }
    expect(b.owner).toBe('player');
  });
});

describe('costs (REQ-N4.02)', () => {
  it('base cost is 10 / 20 × size', () => {
    const state = newGame();
    expect(levelCost(state, cfg, planet(state, 'home'))).toBe(20);
    planet(state, 'home').level = 1;
    // holding one level: +20 % on 40
    expect(levelCost(state, cfg, planet(state, 'home'))).toBe(48);
  });

  it('the surcharge counts held and running levels, not the capital, and is rounded up', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-b').owner = 'player';
    planet(state, 'neutral-a').level = 2;
    planet(state, 'home').capital = true;
    planet(state, 'neutral-b').build = { kind: 'level', ticksLeft: 10, totalTicks: 60, cost: 1 };
    expect(heldLevels(state, 'player')).toBe(3);
    // size 2, level 1: 20 × 1.6 = 32
    expect(levelCost(state, cfg, planet(state, 'home'))).toBe(32);
    planet(state, 'neutral-a').level = 1; // 2 levels → 20 × 1.4 = 28
    expect(levelCost(state, cfg, planet(state, 'home'))).toBe(28);
  });

  it('pays at the start; too little stock is an invalid order', () => {
    const state = newGame();
    planet(state, 'home').ships = 19;
    expect(orderUpgrade(state, cfg, 'player', 'home', 'level')).toEqual({ ok: false, error: 'too-expensive' });
    planet(state, 'home').ships = 25;
    expect(orderUpgrade(state, cfg, 'player', 'home', 'level')).toEqual({ ok: true, cost: 20 });
    expect(planet(state, 'home').ships).toBe(5);
  });
});

describe('build time (REQ-N4.03)', () => {
  it('ends after the build time and applies in the next tick; production runs at the old rate meanwhile', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 20;
    step(state, cfg, [upgradeCmd('home')]);
    let endTick = -1;
    for (let t = 0; t < ticks(4) && endTick < 0; t++) {
      step(state, cfg);
      if (state.events.some((e) => e.type === 'build-end')) endTick = state.tick;
    }
    expect(endTick).toBe(1 + ticks(3) - 1);
    expect(home.level).toBe(0);
    expect(home.ships).toBe(1); // 3 s at 0.5/s with the old rate, 1 ship
    step(state, cfg);
    expect(home.level).toBe(1);
    expect(home.build).toBeNull();
  });

  it('the capital takes twice as long', () => {
    const state = newGame();
    planet(state, 'home').ships = 40;
    step(state, cfg, [upgradeCmd('home', 'capital')]);
    expect(planet(state, 'home').build?.totalTicks).toBe(ticks(6));
  });

  it('one build per planet; no start during a battle', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 100;
    expect(orderUpgrade(state, cfg, 'player', 'home', 'level').ok).toBe(true);
    expect(orderUpgrade(state, cfg, 'player', 'home', 'capital')).toEqual({ ok: false, error: 'busy' });
    const b = planet(state, 'neutral-a');
    Object.assign(b, { owner: 'player', ships: 100 });
    joinBattle(state, b, fleet('enemy', 50), 0);
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'level')).toEqual({ ok: false, error: 'in-battle' });
  });
});

describe('loss on capture (REQ-N4.04)', () => {
  function captured(level: number, c = cfg, capital = false, building = false) {
    const state = newGame();
    const e = planet(state, 'enemy');
    Object.assign(e, { level, capital, ships: 5, build: building ? { kind: 'level', ticksLeft: 5, totalTicks: 60, cost: 40 } : null });
    joinBattle(state, e, fleet('player', 30), 0);
    planet(state, 'neutral-b').owner = 'enemy'; // keep the enemy alive
    const events: GameState['events'] = [];
    let guard = 0;
    while (state.battles.length > 0 && guard++ < 1000) {
      state.events = [];
      resolveBattles(state, c);
      events.push(...state.events);
    }
    return { state, e, events };
  }

  it('level 2 becomes 1 and level 1 becomes 0; the conqueror keeps the rest', () => {
    expect(captured(2).e).toMatchObject({ owner: 'player', level: 1 });
    expect(captured(1).e).toMatchObject({ owner: 'player', level: 0 });
  });

  it('the capital ends and a running build aborts with an event', () => {
    const { e, events } = captured(1, cfg, true, true);
    expect(e.capital).toBe(false);
    expect(e.build).toBeNull();
    expect(events.some((x) => x.type === 'build-abort')).toBe(true);
    expect(events.find((x) => x.type === 'level-capture')).toMatchObject({ lost: 1, taken: 0, capitalLost: true });
  });

  it('the surcharge moves from the loser to the conqueror', () => {
    const { state } = captured(2);
    expect(heldLevels(state, 'player')).toBe(1);
    expect(heldLevels(state, 'enemy')).toBe(0);
  });

  it('variant all: back to level 0', () => {
    const all = config({ upgrade: { ...cfg.upgrade, levelLoss: 'all' } });
    expect(captured(2, all).e.level).toBe(0);
  });
});

describe('capital (REQ-N4.05)', () => {
  it('one capital per faction; a second order is invalid', () => {
    const state = newGame();
    planet(state, 'home').ships = 100;
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').ships = 100;
    expect(orderUpgrade(state, cfg, 'player', 'home', 'capital')).toEqual({ ok: true, cost: 30 });
    expect(orderUpgrade(state, cfg, 'player', 'neutral-a', 'capital')).toEqual({ ok: false, error: 'no-capital' });
    for (let i = 0; i < ticks(7); i++) step(state, cfg);
    expect(planet(state, 'home').capital).toBe(true);
    expect(state.capitalChoice.player).toBe('done');
    expect(capitalAvailable(state, 'player')).toBe(false);
  });

  it('adds +1 to the multiplier at level 0 and level 2', () => {
    expect(multiplier({ size: 2, level: 0, capital: true }, cfg)).toBe(2);
    expect(multiplier({ size: 2, level: 2, capital: true }, cfg)).toBe(3);
  });

  function loseCapital(c = cfg, finished = true) {
    const state = newGame();
    const e = planet(state, 'enemy');
    if (finished) {
      e.capital = true;
      state.capitalChoice.enemy = 'done';
    } else {
      e.build = { kind: 'capital', ticksLeft: 50, totalTicks: 120, cost: 30 };
    }
    e.ships = 5;
    planet(state, 'neutral-b').owner = 'enemy';
    planet(state, 'neutral-b').ships = 200;
    joinBattle(state, e, fleet('player', 30), 0);
    let guard = 0;
    while (state.battles.length > 0 && guard++ < 1000) resolveBattles(state, c);
    return state;
  }

  it('an aborted capital build leaves the choice open', () => {
    const state = loseCapital(cfg, false);
    expect(capitalAvailable(state, 'enemy')).toBe(true);
  });

  it('final: no new choice after losing the capital', () => {
    const state = loseCapital();
    expect(capitalAvailable(state, 'enemy')).toBe(false);
    expect(orderUpgrade(state, cfg, 'enemy', 'neutral-b', 'capital')).toEqual({ ok: false, error: 'no-capital' });
  });

  it('rebuild: a new choice at double cost', () => {
    const rebuild = config({ upgrade: { ...cfg.upgrade, capitalLoss: 'rebuild' } });
    const state = loseCapital(rebuild);
    expect(capitalAvailable(state, 'enemy')).toBe(true);
    // neutral-b has size 3: 15 × 3 × 2
    expect(orderUpgrade(state, rebuild, 'enemy', 'neutral-b', 'capital')).toEqual({ ok: true, cost: 90 });
  });
});

describe('determinism with builds', () => {
  it('same commands, same course', () => {
    const run = () => {
      const state = newGame();
      planet(state, 'home').ships = 60;
      step(state, cfg, [upgradeCmd('home')]);
      for (let i = 0; i < 200; i++) step(state, cfg, i === 100 ? [upgradeCmd('home', 'capital')] : []);
      fight(state);
      return JSON.stringify(state);
    };
    expect(run()).toBe(run());
  });
});
