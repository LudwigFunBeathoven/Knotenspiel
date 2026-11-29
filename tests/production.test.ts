import { describe, expect, it } from 'vitest';
import { produce } from '../src/sim/production';
import { config, newGame, planet, seconds } from './helpers';

function run(ticks: number, state = newGame(), cfg = config()) {
  for (let i = 0; i < ticks; i++) produce(state, cfg);
  return state;
}

describe('production', () => {
  it('produces at the configured rate per size', () => {
    const state = newGame();
    for (const p of state.planets) {
      p.owner = 'player';
      p.ships = 0;
    }
    run(seconds(8), state);
    // 0.25 / 0.5 / 0.75 ships per second over 8 s
    expect(planet(state, 'neutral-a').ships).toBe(2);
    expect(planet(state, 'home').ships).toBe(4);
    expect(planet(state, 'neutral-b').ships).toBe(6);
  });

  it('produces the first ship exactly after 1 / rate seconds', () => {
    const state = newGame();
    const a = planet(state, 'neutral-a');
    a.owner = 'player';
    a.ships = 0;
    run(seconds(4) - 1, state);
    expect(a.ships).toBe(0);
    run(1, state);
    expect(a.ships).toBe(1);
  });

  it('stops at the cap', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 39;
    run(seconds(10), state);
    expect(home.ships).toBe(40);
  });

  it('does not produce above the cap until stock falls below it', () => {
    const state = newGame();
    const home = planet(state, 'home');
    home.ships = 55;
    run(seconds(10), state);
    expect(home.ships).toBe(55);
    home.ships = 30;
    run(seconds(2), state);
    expect(home.ships).toBe(31);
  });

  it('neutral planets never produce', () => {
    const state = run(seconds(60));
    expect(planet(state, 'neutral-a').ships).toBe(5);
    expect(planet(state, 'neutral-b').ships).toBe(15);
  });

  it('a captured planet produces from the moment of capture', () => {
    const state = newGame();
    const b = planet(state, 'neutral-b');
    run(seconds(10), state);
    expect(b.ships).toBe(15);
    b.owner = 'player';
    b.ships = 1;
    b.productionProgress = 0;
    run(seconds(4), state);
    expect(b.ships).toBe(4);
  });

  it('the enemy produces unless switched off', () => {
    const on = run(seconds(10));
    expect(planet(on, 'enemy').ships).toBe(25);
    const off = run(seconds(10), newGame(), config({ enemyProduces: false }));
    expect(planet(off, 'enemy').ships).toBe(20);
  });
});
