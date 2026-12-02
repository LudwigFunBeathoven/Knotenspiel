import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { MISSIONS } from '../src/data/missions';
import { createMatch, stepMatch } from '../src/game/match';
import { MissionScript } from '../src/game/mission-script';
import { generateMap } from '../src/gen/generate';
import { applyLocks, upgradeButtons } from '../src/input/upgrade-buttons';
import type { Fleet } from '../src/sim/types';
import { ADVISOR, Advisor } from '../src/tutorial/advisor';
import { createMissionMatch, fillText, MissionRun } from '../src/tutorial/mission';
import { Progress } from '../src/tutorial/progress';
import { MISSION_IDS } from '../src/tutorial/types';
import { playMission, sendWhen, waitFor } from './mission-helpers';
import { newGame, planet } from './helpers';

const cfg = defaultConfig;

describe('missions (REQ-N7.06 to N7.09)', () => {
  it('every mission map loads, lines have at most 70 characters, placeholders are filled from the configuration', () => {
    for (const id of MISSION_IDS) {
      const def = MISSIONS[id];
      expect(() => createMissionMatch(def, cfg)).not.toThrow();
      for (const s of def.steps) {
        const text = fillText(s.text, cfg);
        expect(text.length, s.id).toBeLessThanOrEqual(70);
        expect(text, s.id).not.toMatch(/\{\w+\}/);
      }
    }
    expect(fillText(MISSIONS[3].steps.find((s) => s.id === 'stufe2')!.text, cfg)).toContain(String(cfg.types.fortress.towerTargets[1]));
  });

  it('mission 1: the enemy neither sends nor produces', () => {
    const m = createMissionMatch(MISSIONS[1], cfg);
    for (let t = 0; t < 60 * cfg.tickRate; t++) stepMatch(m);
    expect(planet(m.state, 'enemy').ships).toBe(30);
    expect(m.state.fleets.some((f) => f.owner === 'enemy')).toBe(false);
  });

  it('a step done early counts as done and is skipped (REQ-N7.12)', () => {
    // Step 3 (share ≥ 75 %) first, then step 2 (capture): no error, both done.
    const r = playMission(1, [sendWhen(['home'], 'mira', 0.8), waitFor((s) => planet(s, 'mira').owner === 'player')], 60);
    expect(r.run.steps.isDone('anteil')).toBe(true);
    expect(r.run.steps.isDone('erobern')).toBe(true);
    expect(r.run.steps.current()?.id).toBe('routen');
  });

  it('locks: mission 1 has no build menu, mission 2 only capital actions (REQ-N7.12)', () => {
    const m2 = createMissionMatch(MISSIONS[2], cfg);
    const home = planet(m2.state, 'home');
    home.ships = 200;
    const all = upgradeButtons(m2.state, cfg, 'home', 'player', 48, 20);
    expect(applyLocks(all, MISSIONS[1].locks)).toEqual([]);
    expect(applyLocks(all, MISSIONS[2].locks).map((b) => b.action)).toEqual(['capital-level']);
    planet(m2.state, 'haven').ships = 200;
    expect(applyLocks(upgradeButtons(m2.state, cfg, 'haven', 'player', 48, 20), MISSIONS[2].locks).map((b) => b.action)).toEqual(['relocate']);
    expect(applyLocks(all, MISSIONS[3].locks)).toEqual(all);
  });

  it('the script sends only through commands, deterministically, after its condition and delay', () => {
    const run = () => {
      const m = createMissionMatch(MISSIONS[2], cfg);
      const script = new MissionScript(MISSIONS[2].waves, cfg.tickRate);
      const launched: number[] = [];
      for (let t = 0; t < 130 * cfg.tickRate; t++) stepMatch(m, script.tick(m.state, () => false, () => launched.push(m.state.tick)));
      return launched;
    };
    // Without the condition the first wave starts at 120 s at the latest.
    expect(run()).toEqual([120 * cfg.tickRate]);
    expect(run()).toEqual(run());
  });

  it('mission 4: Mittel wins against Leicht on the chosen seed in at least 90 of 100 games (REQ-N7.12)', () => {
    const def = MISSIONS[4];
    const map = generateMap('m', 'seed' in def.map ? def.map.seed : 0, cfg);
    let wins = 0;
    for (let g = 0; g < 100; g++) {
      const m = createMatch(map, cfg, { player: 'normal', enemy: 'easy' }, 1000 + g);
      while (m.state.status === 'playing' && m.state.tick < 20 * 60 * cfg.tickRate) stepMatch(m);
      if (m.state.winner === 'player') wins += 1;
    }
    expect(wins).toBeGreaterThanOrEqual(90);
  }, 120_000);
});

describe('advisor (REQ-N7.09)', () => {
  const fleet = (owner: Fleet['owner'], ships: number, targetId: string): Fleet => ({
    id: 1, owner, ships, fromId: 'enemy', toId: targetId, progress: 0.5, targetId, route: [], space: false, battleId: null,
  });
  const at = (seconds: number) => Math.round(seconds * cfg.tickRate);

  it('every trigger fires in a constructed situation', () => {
    const fired = (setup: (s: ReturnType<typeof newGame>) => void, tick = at(70)) => {
      const s = newGame();
      const a = new Advisor(cfg);
      s.tick = 0;
      a.update(s); // start hint
      a.dismiss();
      setup(s);
      s.tick = tick;
      a.update(s);
      return a.current()?.trigger ?? null;
    };
    expect(fired(() => {})).toBe('capital-idle');
    expect(fired((s) => s.fleets.push(fleet('enemy', 50, 'home')))).toBe('attack');
    expect(fired((s) => Object.assign(planet(s, 'home'), { level: 1, ships: 1000 }), at(10))).toBe(null);
    const full = new Advisor(cfg);
    const s = newGame();
    Object.assign(planet(s, 'home'), { level: 1, ships: 1000 });
    planet(s, 'enemy').ships = 1;
    for (s.tick = 0; s.tick <= at(25); s.tick++) full.update(s);
    expect(full.fired('full') + full.fired('weak-enemy')).toBeGreaterThan(0);
    const lost = new Advisor(cfg);
    const s2 = newGame();
    s2.tick = 0;
    lost.update(s2);
    Object.assign(planet(s2, 'home'), { type: 'none' });
    planet(s2, 'neutral-a').owner = 'player';
    s2.tick = 5;
    lost.update(s2);
    // The start hint is still up: the loss waits for it, then comes at once (no 20 s gap).
    expect(lost.current()?.trigger).toBe('start');
    lost.dismiss();
    s2.tick = 6;
    lost.update(s2);
    expect(lost.current()?.trigger).toBe('capital-lost');
  });

  it('keeps 20 s between hints, closes after 8 s, fires a trigger at most twice', () => {
    const s = newGame();
    const a = new Advisor(cfg);
    s.fleets.push(fleet('enemy', 50, 'home'));
    const shown: number[] = [];
    for (s.tick = 0; s.tick <= at(200); s.tick++) {
      const before = a.current();
      a.update(s);
      if (a.current() && a.current() !== before) shown.push(s.tick);
    }
    for (let i = 1; i < shown.length; i++) expect(shown[i] - shown[i - 1]).toBeGreaterThanOrEqual(at(ADVISOR.gapSeconds));
    expect(a.fired('attack')).toBe(2);
    s.tick = shown[shown.length - 1] + at(ADVISOR.showSeconds) + 1;
    a.update(s);
    expect(a.current()).toBeNull();
  });

  it('mission 4 runs the advisor, missions 1–3 the steps', () => {
    const m = createMissionMatch(MISSIONS[4], cfg);
    const run = new MissionRun(MISSIONS[4], cfg, m.state);
    stepMatch(m);
    run.afterTick(m.state, []);
    expect(run.view(m.state).hint?.trigger).toBe('start');
    expect(run.view(m.state).line).toBeNull();
  });
});

describe('progress (REQ-N7.04)', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  };

  it('opens mission n+1 after mission n; "Alle freischalten" opens all; kept in storage', () => {
    const store = memory();
    const p = new Progress(store);
    expect(MISSION_IDS.map((id) => p.status(id))).toEqual(['offen', 'gesperrt', 'gesperrt', 'gesperrt']);
    expect(p.firstVisit()).toBe(true);
    p.complete(1);
    p.markSeen();
    const q = new Progress(store);
    expect(MISSION_IDS.map((id) => q.status(id))).toEqual(['geschafft', 'offen', 'gesperrt', 'gesperrt']);
    expect(q.firstVisit()).toBe(false);
    q.unlockAll();
    expect(new Progress(store).status(4)).toBe('offen');
  });

  it('without storage, or with storage that throws, all missions are open', () => {
    expect(MISSION_IDS.map((id) => new Progress(null).status(id))).toEqual(['offen', 'offen', 'offen', 'offen']);
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    const p = new Progress(broken);
    expect(p.status(3)).toBe('offen');
    expect(() => p.complete(1)).not.toThrow();
  });
});
