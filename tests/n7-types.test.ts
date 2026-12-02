import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { playHeadless } from '../src/game/headless';
import { checksum } from '../src/sim/checksum';
import { fireTowers } from '../src/sim/tower';
import type { Fleet } from '../src/sim/types';
import { capOf, rateOf } from '../src/sim/upgrade';
import { config, newGame, planet } from './helpers';

/** Level-2 tower with rate 3 and up to three targets (REQ-N7.02). */
const multi = config({ types: { ...config().types, fortress: { ...config().types.fortress, towerRate: [1, 3], towerTargets: [1, 3] } } });

function fleet(id: number, owner: Fleet['owner'], ships: number): Fleet {
  return { id, owner, ships, fromId: 'home', toId: 'neutral-b', progress: 0.5, targetId: 'neutral-b', route: [], space: false, battleId: null };
}

/** Hits per fleet id after `seconds` of fire from a neutral level-2 fortress at fleets that stand still. */
function fire(fleets: Fleet[], seconds: number, cfg = multi): Map<number, number> {
  const state = newGame();
  Object.assign(planet(state, 'neutral-b'), { type: 'fortress', level: 2, x: 500, y: 500 });
  Object.assign(planet(state, 'home'), { x: 300, y: 500 });
  Object.assign(planet(state, 'enemy'), { x: 700, y: 500 });
  const start = new Map(fleets.map((f) => [f.id, f.ships]));
  state.fleets = fleets;
  for (let t = 0; t < seconds * cfg.tickRate; t++) {
    state.tick = t;
    fireTowers(state, cfg);
  }
  return new Map([...start].map(([id, ships]) => [id, ships - (state.fleets.find((f) => f.id === id)?.ships ?? 0)]));
}

describe('fortress level 2 with several targets (REQ-N7.02)', () => {
  it('splits the rate evenly among up to three groups; the sum of hits equals the rate', () => {
    for (const n of [1, 2, 3, 4]) {
      const hits = fire(Array.from({ length: n }, (_, i) => fleet(i + 1, i % 2 ? 'enemy' : 'player', 100)), 12);
      const all = [...hits.values()];
      expect(all.reduce((s, x) => s + x, 0), `${n} groups`).toBe(36);
      const hit = all.filter((x) => x > 0);
      expect(hit.length).toBe(Math.min(n, 3));
      for (const x of hit) expect(Math.abs(x - 36 / hit.length), `${n} groups`).toBeLessThanOrEqual(1);
    }
  });

  it('one target per level-1 tower and with towerTargets 1 on level 2', () => {
    const single = config({ types: { ...multi.types, fortress: { ...multi.types.fortress, towerTargets: [1, 1] } } });
    const hits = [...fire([fleet(1, 'player', 100), fleet(2, 'enemy', 100), fleet(3, 'player', 100)], 10, single).values()];
    expect(hits.filter((x) => x > 0).length).toBe(1);
  });

  it('ties do not depend on the fleet list', () => {
    const a = fire([fleet(1, 'player', 50), fleet(2, 'enemy', 50), fleet(3, 'player', 50), fleet(4, 'enemy', 50)], 5);
    const b = fire([fleet(4, 'enemy', 50), fleet(3, 'player', 50), fleet(2, 'enemy', 50), fleet(1, 'player', 50)], 5);
    expect([...b].sort()).toEqual([...a].sort());
  });
});

describe('economy of fortress and relay (REQ-N7.01)', () => {
  it('production and cap per level come from the configuration', () => {
    const w3 = config({ types: { ...config().types, fortress: { ...config().types.fortress, production: 0.15, cap: 0.3 }, relay: { ...config().types.relay, production: 0.15, cap: 0.3 } } });
    for (const type of ['fortress', 'relay'] as const) {
      expect(rateOf({ size: 2, type, level: 2 }, w3)).toBeCloseTo(rateOf({ size: 2 }, w3) * 1.3);
      expect(capOf({ size: 2, type, level: 2 }, w3)).toBe(Math.floor(capOf({ size: 2 }, w3) * 1.6 + 1e-9));
    }
    expect(rateOf({ size: 2, type: 'shipyard', level: 1 }, w3)).toBeCloseTo(rateOf({ size: 2, type: 'shipyard', level: 1 }, config()));
  });
});

describe('games without the tutorial (REQ-N7.11)', () => {
  it('end in the same state as v0.6.0 with the values of v0.6.0', () => {
    const v06 = { ...defaultConfig, types: { ...defaultConfig.types, fortress: { ...defaultConfig.types.fortress, production: 0.1, cap: 0.2, towerTargets: [1, 1] }, relay: { ...defaultConfig.types.relay, production: 0.1, cap: 0.2 } } };
    const end = (size: 's' | 'm', seed: number) => checksum(playHeadless({ size, seed, controllers: { player: 'hard', enemy: 'normal' }, maxMinutes: 20 }, v06).match.state);
    expect(end('s', 5)).toBe('87b9c693');
    expect(end('m', 33)).toBe('69571804');
  });
});
