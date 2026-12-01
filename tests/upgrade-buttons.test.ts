import { describe, expect, it } from 'vitest';
import { buttonAt, commandFor, isClick, menuAfterClick, upgradeButtons } from '../src/input/upgrade-buttons';
import { planetAt } from '../src/input/hit-test';
import { orderUpgrade } from '../src/sim/upgrade';
import { config, newGame, planet } from './helpers';

const cfg = config();

describe('upgrade buttons (REQ-N4.07)', () => {
  it('appear only for own planets: next level and capital with costs', () => {
    const state = newGame();
    planet(state, 'home').ships = 50;
    const b = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(b.map((x) => [x.kind, x.cost, x.enabled])).toEqual([['level', 20, true], ['capital', 30, true]]);
    expect(upgradeButtons(state, cfg, 'enemy', 'player', 48, 20)).toEqual([]);
    expect(upgradeButtons(state, cfg, 'neutral-a', 'player', 48, 20)).toEqual([]);
  });

  it('lie outside the planet hit area, so pressing the planet still sends', () => {
    const state = newGame();
    planet(state, 'home').ships = 50;
    for (const b of upgradeButtons(state, cfg, 'home', 'player', 48, 20)) {
      expect(planetAt(state.planets, cfg, b.x, b.y, 8, 0)?.id).not.toBe('home');
      expect(Math.hypot(b.x - 200, b.y - 450)).toBeGreaterThanOrEqual(48 + 20);
    }
  });

  it('are greyed out when the stock is too small, and show progress while building', () => {
    const state = newGame();
    planet(state, 'home').ships = 25;
    let b = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(b.find((x) => x.kind === 'capital')?.enabled).toBe(false);
    orderUpgrade(state, cfg, 'player', 'home', 'level');
    b = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(b.find((x) => x.kind === 'level')).toMatchObject({ enabled: false, progress: 0 });
    expect(b.find((x) => x.kind === 'capital')?.enabled).toBe(false);
  });

  it('the capital button disappears once the faction has a capital', () => {
    const state = newGame();
    planet(state, 'home').capital = true;
    state.capitalChoice.player = 'done';
    expect(upgradeButtons(state, cfg, 'home', 'player', 48, 20).map((x) => x.kind)).toEqual(['level']);
  });

  it('a click on a greyed-out button gives no order', () => {
    const state = newGame();
    planet(state, 'home').ships = 5;
    const [level] = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(commandFor(level, 'player')).toBeNull();
    planet(state, 'home').ships = 50;
    const [ready] = upgradeButtons(state, cfg, 'home', 'player', 48, 20);
    expect(commandFor(ready, 'player')).toEqual({ type: 'upgrade', owner: 'player', planet: 'home', kind: 'level' });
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
