import { describe, expect, it } from 'vitest';
import { buttonAt, commandFor, isClick, menuAfterClick, upgradeButtons } from '../src/input/upgrade-buttons';
import { planetAt } from '../src/input/hit-test';
import { orderUpgrade } from '../src/sim/upgrade';
import { config, newGame, planet } from './helpers';

const cfg = config();

const acts = (bs: { action: string; target?: string }[]) => bs.map((b) => (b.target ? `${b.action}:${b.target}` : b.action));

describe('build menu buttons (REQ-N5.11)', () => {
  it('appear only for own planets; the capital offers its next level', () => {
    const state = newGame();
    planet(state, 'home').ships = 50;
    const b = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(b.map((x) => [x.action, x.cost, x.enabled, x.nextLevel])).toEqual([['capital-level', 20, true, 1]]);
    expect(upgradeButtons(state, cfg, 'enemy', 'player', 48, 20)).toEqual([]);
    expect(upgradeButtons(state, cfg, 'neutral-a', 'player', 48, 20)).toEqual([]);
  });

  it('a planet without type offers shipyard, fortress, relay and, while open, the relocation', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 100 });
    const b = upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20);
    expect(acts(b)).toEqual(['type:shipyard', 'type:fortress', 'type:relay', 'relocate']);
    expect(b.map((x) => x.cost)).toEqual([32, 32, 32, 63]);
    state.relocation.player = 'used';
    expect(acts(upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20))).toEqual(['type:shipyard', 'type:fortress', 'type:relay']);
  });

  it('a typed planet offers its next level and the change submenu with the two other types', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 100, type: 'fortress', level: 1 });
    state.relocation.player = 'used';
    expect(acts(upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20))).toEqual(['level:fortress', 'open-change:fortress']);
    const sub = upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20, true);
    expect(acts(sub)).toEqual(['change:shipyard', 'change:relay']);
    expect(commandFor(sub[1], 'player')).toEqual({ type: 'upgrade', owner: 'player', planet: 'neutral-b', kind: 'change', target: 'relay' });
    planet(state, 'neutral-b').level = 2;
    expect(acts(upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20))).toEqual(['open-change:fortress']);
  });

  it('after losing the capital every own planet offers the re-election', () => {
    const state = newGame();
    planet(state, 'home').owner = 'enemy';
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 200, type: 'shipyard', level: 1 });
    state.relocation.player = 'used';
    expect(acts(upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20))).toEqual(['level:shipyard', 'open-change:shipyard', 'relocate']);
  });

  it('lie outside the planet hit area, so pressing the planet still sends', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 100 });
    const b = planet(state, 'neutral-b');
    for (const x of upgradeButtons(state, cfg, 'neutral-b', 'player', 62, 20)) {
      expect(planetAt(state.planets, cfg, x.x, x.y, 8, 0)?.id).not.toBe('neutral-b');
      expect(Math.hypot(x.x - b.x, x.y - b.y)).toBeGreaterThanOrEqual(62 + 20);
    }
  });

  it('are greyed out when the stock is too small; while building only the running build shows, with progress', () => {
    const state = newGame();
    planet(state, 'home').ships = 25;
    orderUpgrade(state, cfg, 'player', 'home', 'capital-level');
    const b = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(b).toHaveLength(1);
    expect(b[0]).toMatchObject({ action: 'capital-level', enabled: false, progress: 0, cost: 20 });
    expect(commandFor(b[0], 'player')).toBeNull();
  });

  it('a click on a greyed-out button gives no order', () => {
    const state = newGame();
    planet(state, 'home').ships = 5;
    const [level] = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(commandFor(level, 'player')).toBeNull();
    planet(state, 'home').ships = 50;
    const [ready] = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(commandFor(ready, 'player')).toEqual({ type: 'upgrade', owner: 'player', planet: 'home', kind: 'capital-level' });
  });

  it('hit test on buttons', () => {
    const state = newGame();
    const [b] = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(buttonAt([b], b.x + 5, b.y)).toBe(b);
    expect(buttonAt([b], b.x + 30, b.y)).toBeNull();
  });
});

describe('build menu by click (quickfix)', () => {
  it('a short press without leaving the planet is a click; holding or dragging is not', () => {
    expect(isClick({ chargedMs: 120, frozen: false }, 300)).toBe(true);
    expect(isClick({ chargedMs: 450, frozen: false }, 300)).toBe(false);
    expect(isClick({ chargedMs: 120, frozen: true }, 300)).toBe(false);
  });

  it('a click opens the menu, a second click on the same planet closes it, another planet moves it', () => {
    expect(menuAfterClick(null, 'home')).toBe('home');
    expect(menuAfterClick('home', 'home')).toBeNull();
    expect(menuAfterClick('home', 'neutral-a')).toBe('neutral-a');
  });
});

describe('build time in the menu (REQ-N6.07)', () => {
  it('each button names its build time per type and level; a running build the seconds left', () => {
    const lin = config({ upgrade: { ...config().upgrade, buildTimeScaling: 'linear' } });
    const state = newGame();
    Object.assign(planet(state, 'home'), { ships: 200, level: 1 });
    expect(upgradeButtons(state, lin, 'home', 'player', 48, 20).map((b) => b.seconds)).toEqual([6]);
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 200, type: 'fortress', level: 1 });
    expect(upgradeButtons(state, lin, 'neutral-b', 'player', 48, 20).map((b) => [b.action, b.seconds])).toEqual([['level', 6], ['open-change', 0], ['relocate', 6]]);
    expect(upgradeButtons(state, lin, 'neutral-b', 'player', 48, 20, true).map((b) => b.seconds)).toEqual([6, 6]);
    orderUpgrade(state, lin, 'player', 'home', 'capital-level');
    for (let i = 0; i < 40; i++) planet(state, 'home').build!.ticksLeft -= 1;
    expect(upgradeButtons(state, lin, 'home', 'player', 48, 20)[0]).toMatchObject({ seconds: 4 });
  });
});
