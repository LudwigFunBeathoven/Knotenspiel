import { describe, expect, it } from 'vitest';
import { forecast, surplus } from '../src/ai/forecast';
import { defaultConfig } from '../src/config';
import { createMatch, stepMatch } from '../src/game/match';
import { generateMap } from '../src/gen/generate';
import { send } from '../src/sim/send';
import { step } from '../src/sim/step';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet, upgradeCmd } from './helpers';

const cfg = config();

/** Runs the simulation without new orders and compares it with the forecast second by second. */
function compare(state: GameState, c: typeof cfg, horizon: number): number {
  const fc = forecast(state, c, horizon);
  let worst = 0;
  for (let s = 1; s <= horizon; s++) {
    for (let t = 0; t < c.tickRate; t++) step(state, c);
    for (const p of state.planets) {
      const f = fc.get(p.id)!;
      expect(f.ownerBySecond[s - 1], `${p.id} owner after ${s} s`).toBe(p.owner);
      worst = Math.max(worst, Math.abs(f.shipsBySecond[s - 1] - p.ships));
    }
  }
  return worst;
}

describe('forecast (REQ-N3.06)', () => {
  it('matches the simulation for production and an attack that captures', () => {
    const state = newGame();
    planet(state, 'home').ships = 30;
    send(state, cfg, 'player', ['home'], 'neutral-a', 0.5);
    expect(compare(state, cfg, 10)).toBeLessThanOrEqual(1);
  });

  it('matches the simulation for a running siege with reinforcements and production', () => {
    const state = newGame();
    planet(state, 'neutral-b').owner = 'enemy'; // keeps the game running after the capture
    planet(state, 'enemy').ships = 12;
    planet(state, 'home').ships = 40;
    send(state, cfg, 'player', ['home'], 'enemy', 0.5);
    for (let t = 0; t < 130; t++) step(state, cfg); // the first wave is fighting
    send(state, cfg, 'player', ['home'], 'enemy', 1);
    expect(compare(state, cfg, 15)).toBeLessThanOrEqual(1);
  });

  it('matches the simulation with running builds (REQ-N4.12, N5.01)', () => {
    const state = newGame();
    planet(state, 'home').ships = 38;
    planet(state, 'enemy').ships = 39;
    Object.assign(planet(state, 'neutral-b'), { owner: 'enemy', ships: 50 });
    step(state, cfg, [upgradeCmd('home', 'capital-level'), upgradeCmd('neutral-b', 'type', 'enemy', 'shipyard')]);
    expect(planet(state, 'home').build).not.toBeNull();
    expect(planet(state, 'neutral-b').build?.kind).toBe('type');
    // Both builds end within the horizon; production and cap change at the build end.
    expect(compare(state, cfg, 10)).toBeLessThanOrEqual(1);
  });

  it('matches mid-game AI states on generated maps once orders stop', () => {
    for (const seed of [2, 5, 8]) {
      const match = createMatch(generateMap('m', seed, defaultConfig), defaultConfig, { player: 'normal', enemy: 'hard' }, seed);
      for (let t = 0; t < 60 * defaultConfig.tickRate; t++) stepMatch(match);
      // Route battles hold fleets with unknown arrival; compare only when none is running.
      if (match.state.routeBattles.length > 0 || match.state.fleets.some((f) => f.battleId !== null)) continue;
      expect(compare(match.state, defaultConfig, 10)).toBeLessThanOrEqual(1);
    }
  });

  it('reports a planet that falls and gives it no surplus', () => {
    const state = newGame();
    planet(state, 'enemy').ships = 60;
    planet(state, 'enemy').owner = 'enemy';
    send(state, cfg, 'enemy', ['enemy'], 'home', 1);
    const f = forecast(state, cfg, 20).get('home')!;
    expect(f.fallsAt).not.toBeNull();
    expect(surplus(f)).toBe(0);
    const safe = forecast(newGame(), cfg, 10).get('home')!;
    expect(safe.fallsAt).toBeNull();
    expect(surplus(safe)).toBe(10);
    expect(surplus(safe, 4)).toBe(6);
  });
});
