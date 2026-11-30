import { describe, expect, it } from 'vitest';
import { resolveBattles } from '../src/sim/battle';
import { moveFleets } from '../src/sim/fleet';
import { send, sendCount } from '../src/sim/send';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet, seconds } from './helpers';

const cfg = config();

function launch(state: GameState, from: string, to: string, share = 0.5) {
  return send(state, cfg, 'player', [from], to, share);
}

/** Runs movement and battles (no production) until nothing is in flight or fighting. */
function settle(state: GameState, maxTicks = 2000): number {
  let ticks = 0;
  while ((state.fleets.length > 0 || state.battles.length > 0) && ticks < maxTicks) {
    moveFleets(state, cfg);
    resolveBattles(state, cfg);
    ticks++;
  }
  return ticks;
}

describe('sendCount', () => {
  it('sends the share, rounded down, at least one', () => {
    expect(sendCount(10, 0.5)).toBe(5);
    expect(sendCount(7, 0.5)).toBe(3);
    expect(sendCount(1, 0.5)).toBe(1);
    expect(sendCount(0, 0.5)).toBe(0);
    expect(sendCount(10, 0.1)).toBe(1);
    expect(sendCount(9, 0.1)).toBe(1);
    expect(sendCount(10, 1)).toBe(10);
  });

  it('is robust against float noise at exact multiples', () => {
    expect(sendCount(10, 0.1 + 0.9 * (2 / 9))).toBe(3);
    expect(sendCount(20, 0.7)).toBe(14);
  });
});

describe('send', () => {
  it('deducts the ships from the source', () => {
    const state = newGame();
    const result = launch(state, 'home', 'neutral-a');
    expect(result.ok && result.fleets[0].ships).toBe(5);
    expect(planet(state, 'home').ships).toBe(5);
    expect(state.fleets).toHaveLength(1);
  });

  it('sends from several sources with the same share', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    const result = send(state, cfg, 'player', ['home', 'neutral-a'], 'enemy', 0.5);
    expect(result.ok && result.fleets.map((f) => f.ships)).toEqual([5, 2]);
  });

  it('rejects invalid orders without changing anything', () => {
    const state = newGame();
    const before = JSON.stringify(state);
    expect(launch(state, 'enemy', 'home')).toEqual({ ok: false, error: 'invalid-source' });
    expect(launch(state, 'neutral-a', 'home')).toEqual({ ok: false, error: 'invalid-source' });
    expect(launch(state, 'home', 'home')).toEqual({ ok: false, error: 'invalid-source' });
    expect(launch(state, 'home', 'nowhere')).toEqual({ ok: false, error: 'unknown-target' });
    expect(launch(state, 'home', 'enemy', 0.05)).toEqual({ ok: false, error: 'invalid-share' });
    expect(launch(state, 'home', 'enemy', 1.5)).toEqual({ ok: false, error: 'invalid-share' });
    expect(launch(state, 'home', 'enemy', Number.NaN)).toEqual({ ok: false, error: 'invalid-share' });
    expect(send(state, cfg, 'player', [], 'enemy', 0.5)).toEqual({ ok: false, error: 'no-sources' });
    expect(send(state, cfg, 'player', ['home', 'home'], 'enemy', 0.5)).toEqual({ ok: false, error: 'invalid-source' });
    expect(JSON.stringify(state)).toBe(before);
  });

  it('accepts the minimum share and skips empty sources', () => {
    const state = newGame();
    expect(launch(state, 'home', 'enemy', cfg.charge.min).ok).toBe(true);
    planet(state, 'home').ships = 0;
    const result = launch(state, 'home', 'enemy');
    expect(result.ok && result.fleets).toEqual([]);
  });
});

describe('flight', () => {
  it('the longest route takes distance / speed', () => {
    const state = newGame();
    launch(state, 'home', 'enemy');
    let ticks = 0;
    while (state.fleets.length > 0) {
      moveFleets(state, cfg);
      ticks++;
    }
    expect(ticks).toBe(seconds(1200 / cfg.fleetSpeed));
  });

  it('reinforces own planets, also above the cap', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    planet(state, 'neutral-a').ships = 19;
    planet(state, 'home').ships = 40;
    launch(state, 'home', 'neutral-a');
    settle(state);
    expect(planet(state, 'neutral-a').ships).toBe(39);
    expect(planet(state, 'neutral-a').owner).toBe('player');
  });
});

describe('battle outcome (1:1, as in part 1)', () => {
  it('captures a planet with the remainder', () => {
    const state = newGame();
    planet(state, 'home').ships = 16;
    launch(state, 'home', 'neutral-a');
    settle(state);
    expect(planet(state, 'neutral-a').owner).toBe('player');
    expect(planet(state, 'neutral-a').ships).toBe(3);
  });

  it('a tie leaves the defender in place with zero ships', () => {
    const state = newGame();
    launch(state, 'home', 'neutral-a');
    settle(state);
    expect(planet(state, 'neutral-a').owner).toBe('neutral');
    expect(planet(state, 'neutral-a').ships).toBe(0);
  });

  it('a weaker attack only reduces the defender', () => {
    const state = newGame();
    launch(state, 'home', 'enemy');
    settle(state);
    expect(planet(state, 'enemy').owner).toBe('enemy');
    expect(planet(state, 'enemy').ships).toBe(15);
  });

  it('conquers the enemy planet', () => {
    const state = newGame();
    planet(state, 'home').ships = 50;
    launch(state, 'home', 'enemy');
    settle(state);
    expect(planet(state, 'enemy').owner).toBe('player');
    expect(planet(state, 'enemy').ships).toBe(5);
  });

  it('merges a second wave of the same attacker into the running battle', () => {
    const state = newGame();
    planet(state, 'home').ships = 12;
    launch(state, 'home', 'neutral-a'); // 6 ships
    launch(state, 'home', 'neutral-a'); // 3 ships, same tick
    settle(state);
    expect(planet(state, 'neutral-a').owner).toBe('player');
    expect(planet(state, 'neutral-a').ships).toBe(4);
  });
});
