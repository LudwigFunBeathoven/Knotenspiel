import { describe, expect, it } from 'vitest';
import { TrafficLog } from '../src/ai/traffic';
import { topology } from '../src/sim/routes';
import type { Fleet } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const cfg = config();

function fleet(owner: Fleet['owner'], ships: number, fromId: string, toId: string, progress = 0.5): Fleet {
  return { id: ships, owner, ships, fromId, toId, progress, targetId: toId, route: [], space: false, battleId: null };
}

describe('traffic log of Hard (REQ-N6.06)', () => {
  it('counts own ship-seconds per route, attack routes directed, and hostile seconds near own planets', () => {
    const state = newGame();
    const { index } = topology(state);
    const [h, a, b] = ['home', 'neutral-a', 'neutral-b'].map((id) => index.get(id)!);
    planet(state, 'neutral-a').owner = 'player';
    state.fleets = [fleet('player', 10, 'home', 'neutral-a'), fleet('player', 4, 'home', 'neutral-b'), fleet('enemy', 5, 'neutral-b', 'home', 0.99)];
    const log = new TrafficLog('player', [100, 10000], 60);
    for (let s = 0; s < 3; s++) {
      log.sample(state, cfg);
      state.tick += 1; // samples only on full seconds
      log.sample(state, cfg);
      state.tick += cfg.tickRate - 1;
    }
    expect(log.seconds()).toBe(3);
    expect(log.flow(h, a)).toBe(30);
    expect(log.flow(a, h)).toBe(30);
    expect(log.flow(h, b, true)).toBe(12);
    expect(log.flow(b, h, true)).toBe(0);
    expect(log.hostileSeconds('home', 10000)).toBe(3);
    expect(log.hostileSeconds('neutral-a', 10000)).toBe(3);
  });

  it('keeps only the window', () => {
    const state = newGame();
    const log = new TrafficLog('player', [100], 5);
    for (let s = 0; s < 9; s++) {
      log.sample(state, cfg);
      state.tick += cfg.tickRate;
    }
    expect(log.seconds()).toBe(5);
  });
});
