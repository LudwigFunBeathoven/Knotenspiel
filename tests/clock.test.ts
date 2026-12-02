import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { GameClock } from '../src/game/clock';
import { createMatch, stepMatch } from '../src/game/match';
import { generateMap } from '../src/gen/generate';
import { playHeadless } from '../src/game/headless';
import { checksum } from '../src/sim/checksum';
import type { Command } from '../src/sim/types';

/** Plays 60 game seconds with a scripted player and the AI, driven by a clock at the given speed. */
function play(speed: 1 | 2): string {
  const match = createMatch(generateMap('s', 21, defaultConfig), defaultConfig, { enemy: 'normal' }, 21);
  const clock = new GameClock(defaultConfig.tickRate);
  clock.speed = speed;
  const home = match.state.planets.find((p) => p.owner === 'player')!;
  const script = new Map<number, Command>();
  for (const p of match.state.planets.filter((q) => q.owner === 'neutral').slice(0, 4)) {
    script.set(40 + script.size * 200, { type: 'send', owner: 'player', sources: [home.id], target: p.id, share: 0.6 });
  }
  // Builds must be deterministic at 1× and 2× as well (REQ-N4.03).
  script.set(1000, { type: 'upgrade', owner: 'player', planet: home.id, kind: 'capital-level' });
  script.set(1300, { type: 'upgrade', owner: 'player', planet: home.id, kind: 'capital-level' });
  while (match.state.tick < 80 * defaultConfig.tickRate && match.state.status === 'playing') {
    for (let n = clock.advance(16.7); n > 0; n--) {
      const cmd = script.get(match.state.tick);
      stepMatch(match, cmd ? [cmd] : []);
    }
  }
  return checksum(match.state);
}

describe('GameClock (REQ-N3.13)', () => {
  it('runs twice as many ticks per real second at 2×', () => {
    const one = new GameClock(20);
    const two = new GameClock(20);
    two.speed = 2;
    let a = 0;
    let b = 0;
    for (let i = 0; i < 60; i++) {
      a += one.advance(1000 / 60);
      b += two.advance(1000 / 60);
    }
    expect(a).toBe(20);
    expect(b).toBe(40);
  });

  it('clamps long frames', () => {
    const c = new GameClock(20, 250);
    expect(c.advance(5000)).toBe(5);
  });

  it('gives the same game for the same commands at 1× and 2×', () => {
    expect(play(2)).toBe(play(1));
  });

  it('gives the same end state over two runs, by checksum (REQ-N6.12)', () => {
    const end = () => checksum(playHeadless({ size: 'm', seed: 33, controllers: { player: 'hard', enemy: 'normal' }, maxMinutes: 20 }, defaultConfig).match.state);
    const first = end();
    expect(first).toMatch(/^[0-9a-f]{8}$/);
    expect(end()).toBe(first);
  });
});
