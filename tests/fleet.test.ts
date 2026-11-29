import { describe, expect, it } from 'vitest';
import { launchFleet, moveFleets, sendCount } from '../src/sim/fleet';
import { config, newGame, planet, seconds } from './helpers';

const cfg = config();

function fly(state: ReturnType<typeof newGame>, maxTicks = 1000): number {
  let ticks = 0;
  while (state.fleets.length > 0 && ticks < maxTicks) {
    moveFleets(state, cfg);
    ticks++;
  }
  return ticks;
}

describe('sendCount', () => {
  it('sends half, rounded down, at least one', () => {
    expect(sendCount(10, 0.5)).toBe(5);
    expect(sendCount(7, 0.5)).toBe(3);
    expect(sendCount(1, 0.5)).toBe(1);
    expect(sendCount(0, 0.5)).toBe(0);
  });

  it('follows the configured ratio', () => {
    expect(sendCount(10, 0.25)).toBe(2);
    expect(sendCount(10, 1)).toBe(10);
  });
});

describe('launchFleet', () => {
  it('deducts the ships from the source', () => {
    const state = newGame();
    const fleet = launchFleet(state, cfg, 'player', 'home', 'neutral-a');
    expect(fleet?.ships).toBe(5);
    expect(planet(state, 'home').ships).toBe(5);
    expect(state.fleets).toHaveLength(1);
  });

  it('rejects foreign sources, same planet, unknown ids and empty planets', () => {
    const state = newGame();
    expect(launchFleet(state, cfg, 'player', 'enemy', 'home')).toBeNull();
    expect(launchFleet(state, cfg, 'player', 'neutral-a', 'home')).toBeNull();
    expect(launchFleet(state, cfg, 'player', 'home', 'home')).toBeNull();
    expect(launchFleet(state, cfg, 'player', 'home', 'nowhere')).toBeNull();
    planet(state, 'home').ships = 0;
    expect(launchFleet(state, cfg, 'player', 'home', 'neutral-a')).toBeNull();
    expect(state.fleets).toHaveLength(0);
  });
});

describe('flight and combat', () => {
  it('the longest route takes about 6 seconds', () => {
    const state = newGame();
    launchFleet(state, cfg, 'player', 'home', 'enemy');
    expect(fly(state)).toBe(seconds(6));
  });

  it('reinforces own planets, also above the cap', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').ships = 19;
    planet(state, 'home').ships = 40;
    launchFleet(state, cfg, 'player', 'home', 'neutral-a');
    fly(state);
    expect(planet(state, 'neutral-a').ships).toBe(39);
    expect(planet(state, 'neutral-a').owner).toBe('player');
  });

  it('captures a planet with the remainder', () => {
    const state = newGame();
    planet(state, 'home').ships = 16;
    launchFleet(state, cfg, 'player', 'home', 'neutral-a');
    fly(state);
    expect(planet(state, 'neutral-a').owner).toBe('player');
    expect(planet(state, 'neutral-a').ships).toBe(3);
  });

  it('a tie leaves the defender in place with zero ships', () => {
    const state = newGame();
    launchFleet(state, cfg, 'player', 'home', 'neutral-a');
    fly(state);
    expect(planet(state, 'neutral-a').owner).toBe('neutral');
    expect(planet(state, 'neutral-a').ships).toBe(0);
  });

  it('a weaker attack only reduces the defender', () => {
    const state = newGame();
    launchFleet(state, cfg, 'player', 'home', 'enemy');
    fly(state);
    expect(planet(state, 'enemy').owner).toBe('enemy');
    expect(planet(state, 'enemy').ships).toBe(15);
  });

  it('conquers the enemy planet', () => {
    const state = newGame();
    planet(state, 'home').ships = 50;
    launchFleet(state, cfg, 'player', 'home', 'enemy');
    fly(state);
    expect(planet(state, 'enemy').owner).toBe('player');
    expect(planet(state, 'enemy').ships).toBe(5);
  });

  it('resolves fleets arriving in the same tick in launch order', () => {
    const state = newGame();
    planet(state, 'home').ships = 12;
    launchFleet(state, cfg, 'player', 'home', 'neutral-a'); // 6 ships: captures with 1
    launchFleet(state, cfg, 'player', 'home', 'neutral-a'); // 3 ships: reinforcement
    fly(state);
    expect(planet(state, 'neutral-a').owner).toBe('player');
    expect(planet(state, 'neutral-a').ships).toBe(4);
  });
});
