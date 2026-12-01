import { describe, expect, it } from 'vitest';
import { joinBattle, resolveBattles } from '../src/sim/battle';
import { step } from '../src/sim/step';
import { fireTowers } from '../src/sim/tower';
import type { Fleet, GameState, Owner } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const noTower = config({
  productionPerSecondBySize: { 1: 0, 2: 0, 3: 0 },
  types: { ...config().types, fortress: { ...config().types.fortress, towerRate: [0, 0] } },
});
const cfg = config();

function fleet(id: number, owner: Owner, ships: number, from = 'neutral-b', to = 'enemy', progress = 0.1): Fleet {
  return { id, owner, ships, fromId: from, toId: to, progress, targetId: to, route: [], space: false, battleId: null };
}

/** A siege at a fortress without tower and production; returns the planet afterwards. */
function siege(defenders: number, attackers: number, level: number, owner: Owner = 'enemy') {
  const state = newGame();
  const b = planet(state, 'neutral-b');
  Object.assign(b, { owner, type: level > 0 ? 'fortress' : 'none', level, ships: defenders });
  joinBattle(state, b, fleet(1, 'player', attackers), 0);
  for (let i = 0; i < 20000 && state.battles.length > 0; i++) resolveBattles(state, noTower);
  return { owner: b.owner, ships: b.ships, lost: state.lost.player };
}

describe('fortress strength (REQ-N5.04)', () => {
  it('level 2: 40 defenders against 60 attackers end even with the defender keeping the planet; 61 take it', () => {
    expect(siege(40, 60, 2)).toEqual({ owner: 'enemy', ships: 0, lost: 60 });
    expect(siege(40, 61, 2)).toMatchObject({ owner: 'player', ships: 1 });
  });

  it('level 1: the attacker loses 1.25 ships per defender', () => {
    expect(siege(40, 50, 1)).toMatchObject({ owner: 'enemy', ships: 0 });
    expect(siege(40, 51, 1)).toMatchObject({ owner: 'player', ships: 1 });
  });

  it('also for a neutral fortress; deterministic', () => {
    expect(siege(20, 30, 2, 'neutral')).toMatchObject({ owner: 'neutral', ships: 0 });
    expect(siege(20, 31, 2, 'neutral')).toEqual(siege(20, 31, 2, 'neutral'));
    expect(siege(20, 31, 2, 'neutral')).toMatchObject({ owner: 'player', ships: 1 });
  });

  it('a planet without fortress keeps 1:1', () => {
    expect(siege(40, 41, 0)).toMatchObject({ owner: 'player', ships: 1 });
  });
});

describe('fortress tower (REQ-N5.05)', () => {
  /** neutral-b (820, 700) is an enemy fortress; fleets fly from it towards the enemy planet. */
  function towerState(level = 1, owner: Owner = 'enemy'): GameState {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner, type: 'fortress', level });
    return state;
  }
  const run = (state: GameState, seconds: number) => {
    for (let i = 0; i < Math.round(seconds * cfg.tickRate); i++) {
      state.events = [];
      fireTowers(state, cfg);
    }
  };

  it('hits fleets in range only, at 0.5 ships/s on level 1', () => {
    const state = towerState(1);
    state.fleets = [fleet(1, 'player', 10, 'neutral-b', 'enemy', 0.1), fleet(2, 'player', 10, 'neutral-b', 'enemy', 0.4)];
    run(state, 10);
    expect(state.fleets.map((f) => f.ships)).toEqual([5, 10]);
    expect(state.lost.player).toBe(5);
  });

  it('rate 1 ship/s and range 140 on level 2', () => {
    const state = towerState(2);
    // 0.2 of the way to the enemy lies about 125 units away: outside 100, inside 140.
    state.fleets = [fleet(1, 'player', 20, 'neutral-b', 'enemy', 0.2)];
    run(state, 10);
    expect(state.fleets[0].ships).toBe(10);
  });

  it('targets the smallest fleet, removes it at zero and emits tower-hit', () => {
    const state = towerState(2);
    state.fleets = [fleet(1, 'player', 10), fleet(2, 'player', 3, 'neutral-b', 'enemy', 0.05)];
    const hits: unknown[] = [];
    for (let i = 0; i < Math.round(4 * cfg.tickRate); i++) {
      state.events = [];
      fireTowers(state, cfg);
      hits.push(...state.events.filter((e) => e.type === 'tower-hit'));
    }
    expect(state.fleets.map((f) => [f.id, f.ships])).toEqual([[1, 9]]);
    expect(hits[0]).toMatchObject({ planetId: 'neutral-b', owner: 'enemy', victim: 'player' });
  });

  it('a neutral fortress fires at both factions; an own fleet is safe', () => {
    const state = towerState(2, 'neutral');
    state.fleets = [fleet(1, 'player', 2), fleet(2, 'enemy', 2, 'neutral-b', 'enemy', 0.05)];
    run(state, 5);
    expect(state.fleets).toEqual([]);
    const own = towerState(2, 'enemy');
    own.fleets = [fleet(1, 'enemy', 5)];
    run(own, 5);
    expect(own.fleets[0].ships).toBe(5);
  });

  it('hits the attackers of a siege at the fortress', () => {
    const state = towerState(2);
    const b = planet(state, 'neutral-b');
    b.ships = 1000;
    joinBattle(state, b, { ...fleet(1, 'player', 4), progress: 1 }, 0);
    run(state, 3);
    expect(state.battles[0].attackers[0].ships).toBe(1);
  });

  it('is deterministic within the full tick', () => {
    const play = () => {
      const state = towerState(2);
      state.fleets = [fleet(1, 'player', 12, 'enemy', 'neutral-b', 0.6)];
      for (let i = 0; i < 200; i++) step(state, cfg);
      return JSON.stringify(state);
    };
    expect(play()).toBe(play());
  });
});
