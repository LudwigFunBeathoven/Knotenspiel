import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { parseMap } from '../src/sim/map';
import { legSpeed, plan } from '../src/sim/routes';
import { send } from '../src/sim/send';
import { createGame } from '../src/sim/state';
import { step } from '../src/sim/step';
import { boostedRoutes, relayFactor } from '../src/sim/types-effects';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet, touched } from './helpers';

const cfg = config({ routes: { ownFactor: 1.5, normalFactor: 1, spaceFactor: 0.2 } });

/** Practice map: home – neutral-a – neutral-b – enemy in a chain; the player owns the first three. */
function chain(): GameState {
  const state = newGame();
  for (const id of ['neutral-a', 'neutral-b']) planet(state, id).owner = 'player';
  touched(state);
  return state;
}

const boosted = (state: GameState) =>
  state.routes.filter(([a, b]) => relayFactor(state, cfg, a, b) > 1).map(([a, b]) => [a, b].sort().join('–')).sort();

describe('own network and relay (REQ-N5.06)', () => {
  it('own routes ×1.5, foreign ×1, open space ×0.2', () => {
    const state = chain();
    const [home, a, enemy] = ['home', 'neutral-a', 'enemy'].map((id) => planet(state, id));
    expect(legSpeed(state, cfg, 'player', home, a, false)).toBeCloseTo(cfg.fleetSpeed * 1.5);
    expect(legSpeed(state, cfg, 'player', a, enemy, false)).toBeCloseTo(cfg.fleetSpeed);
    expect(legSpeed(state, cfg, 'player', home, enemy, true)).toBeCloseTo(cfg.fleetSpeed * 0.2);
  });

  it('level 1 boosts the own routes ending at the relay, level 2 those within two nodes; never a route with a foreign end', () => {
    const state = chain();
    Object.assign(planet(state, 'home'), { type: 'relay', level: 1 });
    touched(state);
    expect(boosted(state)).toEqual(['home–neutral-a']);
    planet(state, 'home').level = 2;
    touched(state);
    expect(boosted(state)).toEqual(['home–neutral-a', 'neutral-a–neutral-b']);
    Object.assign(planet(state, 'home'), { type: 'capital', level: 0 });
    Object.assign(planet(state, 'neutral-b'), { type: 'relay', level: 1 });
    touched(state);
    expect(boosted(state)).toEqual(['neutral-a–neutral-b']);
    const [a, b] = ['neutral-a', 'neutral-b'].map((id) => planet(state, id));
    expect(legSpeed(state, cfg, 'player', a, b, false)).toBeCloseTo(cfg.fleetSpeed * 1.5 * 1.5);
  });

  it('several relays do not stack', () => {
    const state = chain();
    Object.assign(planet(state, 'home'), { type: 'relay', level: 2 });
    Object.assign(planet(state, 'neutral-a'), { type: 'relay', level: 2 });
    touched(state);
    expect(relayFactor(state, cfg, 'home', 'neutral-a')).toBe(1.5);
  });

  it('follows captures through the state version, not every tick', () => {
    const state = chain();
    Object.assign(planet(state, 'neutral-a'), { type: 'relay', level: 1 });
    touched(state);
    const before = boostedRoutes(state);
    expect(boostedRoutes(state)).toBe(before);
    planet(state, 'home').owner = 'enemy';
    touched(state);
    expect(boosted(state)).toEqual(['neutral-a–neutral-b']);
  });

  it('route planning takes the boosted way, and boosted flight distance is counted', () => {
    // Square: a – b – d and a – c – d are equally long; a relay on c boosts the second way.
    const map = parseMap(
      {
        planets: [
          { id: 'a', name: 'A', x: 300, y: 200, size: 2, owner: 'player', ships: 50 },
          { id: 'b', name: 'B', x: 700, y: 200, size: 2, owner: 'neutral', ships: 0 },
          { id: 'c', name: 'C', x: 300, y: 600, size: 2, owner: 'neutral', ships: 0 },
          { id: 'd', name: 'D', x: 700, y: 600, size: 2, owner: 'neutral', ships: 0 },
          { id: 'e', name: 'E', x: 1300, y: 400, size: 2, owner: 'enemy', ships: 10 },
        ],
        routes: [['a', 'b'], ['b', 'd'], ['a', 'c'], ['c', 'd'], ['d', 'e']],
      },
      defaultConfig,
    );
    const state = createGame(map);
    for (const id of ['b', 'c', 'd']) planet(state, id).owner = 'player';
    Object.assign(planet(state, 'c'), { type: 'relay', level: 1 });
    touched(state);
    expect(plan(state, cfg, 'player', 'a', 'd')?.waypoints).toEqual(['c', 'd']);
    send(state, cfg, 'player', ['a'], 'd', 0.5);
    for (let i = 0; i < 200; i++) step(state, cfg);
    expect(state.flown.player.boosted).toBeCloseTo(800);
    expect(state.flown.player.all).toBeCloseTo(800);
  });
});
