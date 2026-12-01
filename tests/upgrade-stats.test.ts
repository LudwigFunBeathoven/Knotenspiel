import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import mapData from '../src/data/map-01.json';
import { createMatch, stepMatch } from '../src/game/match';
import { upgradeFigures } from '../src/game/upgrade-stats';
import { parseMap } from '../src/sim/map';
import type { Command } from '../src/sim/types';

/** Practice map, scripted player: upgrade home, then make it the capital. */
function play() {
  const cfg = defaultConfig;
  const match = createMatch(parseMap(mapData, cfg), cfg, {}, 1);
  const script = new Map<number, Command>([
    [400, { type: 'upgrade', owner: 'player', planet: 'home', kind: 'level' }],
    [800, { type: 'upgrade', owner: 'player', planet: 'home', kind: 'capital' }],
  ]);
  for (let t = 0; t < 60 * cfg.tickRate; t++) {
    const cmd = script.get(match.state.tick);
    stepMatch(match, cmd ? [cmd] : []);
  }
  return match;
}

describe('upgrade figures (REQ-N4.06)', () => {
  it('count builds, spending, levels and the capital', () => {
    const match = play();
    const us = match.upgradeStats;
    expect(us.started.player).toBe(2);
    expect(us.completed.player).toBe(2);
    const capital = defaultConfig.upgrade.capitalCost * 2;
    expect(us.spent.player).toBe(20 + capital);
    expect(us.capital.player).toMatchObject({ onStart: true, size: 2 });
    expect(us.firstCapital).toBe('player');
    const f = upgradeFigures(us, match.state, 'player', 'enemy', 60);
    expect(f.spentShare[0]).toBeCloseTo((20 + capital) / match.state.produced.player);
    expect(f.meanLevel[0]).toBeGreaterThan(0);
    expect(f.capitalAt[1]).toBeNull();
    expect(f.firstCapital).toBe('a');
  });

  it('are reproducible', () => {
    expect(JSON.stringify(play().upgradeStats)).toBe(JSON.stringify(play().upgradeStats));
  });
});
