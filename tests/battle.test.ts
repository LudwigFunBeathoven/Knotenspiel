import { describe, expect, it } from 'vitest';
import { battleRate, joinBattle, resolveBattles } from '../src/sim/battle';
import { produce } from '../src/sim/production';
import type { Fleet, GameState } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const cfg = config();

function fleet(owner: Fleet['owner'], ships: number): Fleet {
  return { id: 99, owner, ships, fromId: 'home', toId: 'x', progress: 1, targetId: 'x', route: [], space: false, battleId: null };
}

function ticksUntilOver(state: GameState): number {
  let ticks = 0;
  while (state.battles.length > 0 && ticks < 10_000) {
    state.events = [];
    resolveBattles(state, cfg);
    ticks++;
  }
  return ticks;
}

describe('battles over time', () => {
  it('does not resolve instantly; both sides lose ships tick by tick', () => {
    const state = newGame();
    const b = planet(state, 'neutral-b'); // 15 ships
    joinBattle(state, b, fleet('player', 20), 0);
    for (let i = 0; i < 6; i++) resolveBattles(state, cfg);
    expect(state.battles).toHaveLength(1);
    expect(b.ships).toBeLessThan(15);
    expect(b.ships).toBeGreaterThan(0);
    expect(state.battles[0].attackers[0].ships).toBe(20 - (15 - b.ships));
  });

  it('lasts the smaller side divided by the exchange rate', () => {
    const state = newGame();
    const b = planet(state, 'neutral-b');
    b.ships = 20;
    joinBattle(state, b, fleet('player', 20), 0);
    // 40 ships involved: 6 exchanges/s at first, slowing as ships fall; between 20/6 s and 20/2 s.
    const ticks = ticksUntilOver(state);
    expect(ticks).toBeGreaterThan((20 / battleRate(40, cfg)) * cfg.tickRate);
    expect(ticks).toBeLessThan((20 / battleRate(0, cfg)) * cfg.tickRate);
    expect(b.owner).toBe('neutral');
    expect(b.ships).toBe(0);
  });

  it('ends quickly when one side is far superior', () => {
    const lopsided = newGame();
    planet(lopsided, 'neutral-a').ships = 3;
    joinBattle(lopsided, planet(lopsided, 'neutral-a'), fleet('player', 40), 0);
    const even = newGame();
    planet(even, 'neutral-a').ships = 20;
    joinBattle(even, planet(even, 'neutral-a'), fleet('player', 23), 0);
    expect(ticksUntilOver(lopsided)).toBeLessThan(ticksUntilOver(even) / 4);
  });

  it('reports losses and the end of the battle', () => {
    const state = newGame();
    joinBattle(state, planet(state, 'neutral-a'), fleet('player', 8), 0);
    const events: GameState['events'] = [];
    while (state.battles.length > 0) {
      state.events = [];
      resolveBattles(state, cfg);
      events.push(...state.events);
    }
    const losses = events.filter((e) => e.type === 'battle-loss').reduce((s, e) => s + (e.type === 'battle-loss' ? e.losses : 0), 0);
    expect(losses).toBe(5);
    expect(events.at(-1)).toEqual({ type: 'battle-end', planetId: 'neutral-a', outcome: 'captured', owner: 'player' });
    expect(planet(state, 'neutral-a').ships).toBe(3);
  });

  it('defender reinforcements join the fight', () => {
    const state = newGame();
    const e = planet(state, 'enemy');
    e.ships = 10;
    joinBattle(state, e, fleet('player', 15), 0);
    resolveBattles(state, cfg);
    e.ships += 10; // reinforcement arrives
    ticksUntilOver(state);
    expect(e.owner).toBe('enemy');
    expect(e.ships).toBe(5);
  });

  it('a captured planet keeps fighting other attackers', () => {
    const state = newGame();
    const b = planet(state, 'neutral-b'); // 15
    joinBattle(state, b, fleet('player', 25), 0);
    joinBattle(state, b, fleet('enemy', 12), Math.PI);
    ticksUntilOver(state);
    // 15 neutral + 25 player + 12 enemy: total attacker surplus 22, player strongest
    expect(b.owner).toBe('player');
    expect(b.ships).toBeGreaterThan(0);
  });

  it('a besieged planet keeps producing, up to its cap (REQ-N3.04)', () => {
    const state = newGame();
    const home = planet(state, 'home');
    joinBattle(state, home, fleet('enemy', 500), 0);
    state.battles[0].progress = -1e9; // freeze the fight to observe production only
    for (let i = 0; i < 100; i++) produce(state, cfg); // 5 s at 0.5 ships/s
    expect(home.ships).toBe(12);
    home.ships = 40;
    for (let i = 0; i < 100; i++) produce(state, cfg);
    expect(home.ships).toBe(40);
  });

  it('with siegeProduction off a besieged planet does not produce (part 2 rule)', () => {
    const off = config({ battle: { ...cfg.battle, siegeProduction: false } });
    const state = newGame();
    const home = planet(state, 'home');
    joinBattle(state, home, fleet('enemy', 500), 0);
    state.battles[0].progress = -1e9;
    for (let i = 0; i < 100; i++) produce(state, off);
    expect(home.ships).toBe(10);
  });

  it('produced ships join the defence, and a siege still ends: size 3 against a small fleet', () => {
    const strong = config({ productionPerSecondBySize: { 1: 0.5, 2: 1, 3: 1.5 } });
    const state = newGame();
    const b = planet(state, 'neutral-b'); // size 3
    b.owner = 'enemy';
    b.ships = 5;
    joinBattle(state, b, fleet('player', 12), 0);
    let ticks = 0;
    while (state.battles.length > 0 && ticks < 2000) {
      resolveBattles(state, strong);
      produce(state, strong);
      ticks++;
    }
    // Exchange rate ≥ 2/s exceeds production 1.5/s, so the siege ends (here the attacker wins).
    expect(state.battles).toHaveLength(0);
    expect(b.owner).toBe('player');
    expect(state.produced.enemy).toBeGreaterThan(0);
    expect(ticks).toBeLessThan(20 * 20);
  });
});
