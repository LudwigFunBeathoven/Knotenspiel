import { describe, expect, it } from 'vitest';
import mapData from '../src/data/map-01.json';
import { createMatch, stepMatch } from '../src/game/match';
import { createUpgradeStats, recordUpgradeEvents, upgradeFigures } from '../src/game/upgrade-stats';
import { parseMap } from '../src/sim/map';
import type { Command } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const cfg = config();

/** Practice map, scripted player: a relay on neutral-a, a capital level, then the relocation to neutral-a. */
function play() {
  const match = createMatch(parseMap(mapData, cfg), cfg, {}, 1);
  const { state } = match;
  Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 60 });
  Object.assign(planet(state, 'home'), { ships: 40 });
  Object.assign(planet(state, 'neutral-b'), { type: 'fortress', level: 1 });
  match.upgradeStats = { ...match.upgradeStats, presets: { 'neutral-b': null } };
  const script = new Map<number, Command>([
    [10, { type: 'upgrade', owner: 'player', planet: 'neutral-a', kind: 'type', target: 'relay' }],
    [100, { type: 'upgrade', owner: 'player', planet: 'home', kind: 'capital-level' }],
    [300, { type: 'upgrade', owner: 'player', planet: 'neutral-a', kind: 'relocate' }],
  ]);
  for (let t = 0; t < 60 * cfg.tickRate; t++) {
    const cmd = script.get(match.state.tick);
    stepMatch(match, cmd ? [cmd] : []);
  }
  return match;
}

describe('type figures (REQ-N5.10)', () => {
  it('count builds, types, spending, surcharge, planets, capital level and relocation', () => {
    const match = play();
    const us = match.upgradeStats;
    expect(us.started.player).toBe(3);
    expect(us.completed.player).toBe(3);
    expect(us.built.player).toEqual({ shipyard: 0, fortress: 0, relay: 1 });
    expect(us.spent.player).toBe(Math.ceil(10 * 1.05) + Math.ceil(20 * 1.05) + Math.ceil(20 * 1.05));
    expect(us.escalations.player).toEqual([1.05, 1.05, 1.05]);
    expect(us.relocated.player).toBe(true);
    expect(us.capitalMax.player).toBe(1);
    expect(planet(match.state, 'neutral-a')).toMatchObject({ type: 'capital', level: 0 });
    const f = upgradeFigures(us, match.state, 'player', 'enemy', 60);
    expect(f.spentShare[0]).toBeCloseTo(us.spent.player / match.state.produced.player);
    expect(f.built[0].relay).toBe(1);
    expect(f.relocated).toEqual([true, false]);
    expect(f.planetsMedian[0]).toBe(2);
    expect(f.escalationMedian[0]).toBeCloseTo(1.05);
    expect(f.presetCapturedShare).toBe(0);
  });

  it('count tower hits, losses at fortresses, captured types and preset captures', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner: 'enemy', type: 'fortress', level: 1 });
    const us = createUpgradeStats(state);
    us.presets = { 'neutral-b': null };
    state.tick = 200;
    state.events = [
      { type: 'tower-hit', planetId: 'neutral-b', owner: 'enemy', victim: 'player', x: 0, y: 0 },
      { type: 'battle-loss', planetId: 'neutral-b', losses: 2, attackers: { player: 3 } },
      { type: 'type-capture', planetId: 'neutral-b', from: 'enemy', to: 'player', planetType: 'fortress', lost: 0, taken: 1, capitalLost: false },
    ];
    recordUpgradeEvents(us, state, cfg.tickRate);
    expect(us.towerHits.enemy).toBe(1);
    expect(us.lostAtFortress.player).toBe(4);
    expect(us.captured.player.fortress).toBe(1);
    expect(us.presets['neutral-b']).toBe(10);
  });

  it('count build time, attack-route flights and tower hits per fortress-minute (REQ-N6.08)', () => {
    const match = play();
    const us = match.upgradeStats;
    // Three builds of 3, 6 (level 1 of the capital, linear in N6) and 6 s; at most 60 s.
    expect(us.buildBusy.player).toBeGreaterThanOrEqual(9);
    expect(us.buildBusy.enemy).toBe(0);
    us.towerHits.player = 6;
    us.fortressSeconds.player = 120;
    match.state.flown.player = { all: 100, boosted: 20, staging: 25 };
    const f = upgradeFigures(us, match.state, 'player', 'enemy', 60);
    expect(f.buildBusyShare[0]).toBeCloseTo(us.buildBusy.player / us.planets.player.length);
    expect(f.hitsPerFortressMinute).toEqual([3, null]);
    expect(f.stagingShare[0]).toBe(0.25);
  });

  it('are reproducible', () => {
    expect(JSON.stringify(play().upgradeStats)).toBe(JSON.stringify(play().upgradeStats));
  });
});
