import { describe, expect, it } from 'vitest';
import { playChaos, randomCommands } from '../src/game/chaos';
import { playHeadless } from '../src/game/headless';
import { InvariantChecker } from '../src/sim/invariants';
import { createRng } from '../src/sim/rng';
import { boostedRoutes } from '../src/sim/types-effects';
import { config, newGame, planet } from './helpers';

const cfg = config();

describe('invariants (REQ-N6.12)', () => {
  it('a clean state passes; each broken rule is reported', () => {
    const state = newGame();
    expect(new InvariantChecker(cfg).check(state)).toEqual([]);
    const cases: [string, (s: typeof state) => void][] = [
      ['Bestand', (s) => (planet(s, 'home').ships = -1)],
      ['ungültig', (s) => Object.assign(planet(s, 'home'), { type: 'shipyard', level: 3 })],
      ['Hauptplaneten', (s) => Object.assign(planet(s, 'neutral-a'), { owner: 'player', type: 'capital', level: 0 })],
      ['Schiffen', (s) => s.fleets.push({ id: 1, owner: 'player', ships: 0, fromId: 'home', toId: 'neutral-a', progress: 0.5, targetId: 'neutral-a', route: [], space: false, battleId: null })],
      ['abseits', (s) => s.fleets.push({ id: 2, owner: 'player', ships: 3, fromId: 'home', toId: 'enemy', progress: 0.5, targetId: 'enemy', route: [], space: false, battleId: null })],
    ];
    for (const [text, breakIt] of cases) {
      const s = newGame();
      breakIt(s);
      expect(new InvariantChecker(cfg).check(s).join(' '), text).toContain(text);
    }
  });

  it('production above the cap and a relay network behind state.version are reported', () => {
    const state = newGame();
    const checker = new InvariantChecker(cfg);
    checker.check(state);
    planet(state, 'home').ships = 500;
    expect(checker.check(state).join(' ')).toContain('Obergrenze');
    const s = newGame();
    Object.assign(planet(s, 'neutral-a'), { owner: 'player', type: 'relay', level: 1 });
    s.version += 1;
    boostedRoutes(s);
    planet(s, 'neutral-a').owner = 'enemy'; // without raising the version
    expect(new InvariantChecker(cfg).check(s).join(' ')).toContain('Relaisnetz');
  });

  it('AI games keep every invariant', () => {
    for (const size of ['s', 'm'] as const) {
      const r = playHeadless({ size, seed: 5, controllers: { player: 'hard', enemy: 'normal' }, maxMinutes: 4, check: true }, cfg);
      expect(r.match.checker!.violations).toEqual([]);
    }
  });

  it('random commands: no exception, no violation, invalid ones rejected', () => {
    const rng = createRng(1);
    const cmds = randomCommands(newGame(), rng, 'player', 200);
    expect(cmds.some((c) => c.type === 'send')).toBe(true);
    expect(new Set(cmds.filter((c) => c.type === 'upgrade').map((c) => c.type === 'upgrade' && c.kind)).size).toBe(5);
    const r = playChaos('s', 3, cfg, 3);
    expect(r.violations).toEqual([]);
    expect(r.rejected).toBeGreaterThan(0);
    expect(r.rejected).toBeLessThan(r.commands);
  });
});
