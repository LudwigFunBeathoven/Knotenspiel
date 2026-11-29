import { describe, expect, it } from 'vitest';
import { step } from '../src/sim/step';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet, seconds } from './helpers';

const cfg = config();

function runTicks(state: GameState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, cfg);
}

describe('step', () => {
  it('applies send commands and advances the tick', () => {
    const state = newGame();
    step(state, cfg, [{ type: 'send', from: 'home', to: 'neutral-a' }]);
    expect(state.tick).toBe(1);
    expect(state.fleets).toHaveLength(1);
    expect(planet(state, 'home').ships).toBe(5);
  });

  it('ignores commands for planets the player does not own', () => {
    const state = newGame();
    step(state, cfg, [{ type: 'send', from: 'enemy', to: 'home' }]);
    expect(state.fleets).toHaveLength(0);
  });
});

describe('passive enemy', () => {
  it('never creates a fleet', () => {
    const state = newGame();
    for (let i = 0; i < seconds(300); i++) {
      // Keep the player active so fleets of both kinds could interleave.
      const commands = i % 100 === 0 ? [{ type: 'send' as const, from: 'home', to: 'enemy' }] : [];
      step(state, cfg, commands);
      expect(state.fleets.every((f) => f.owner === 'player')).toBe(true);
    }
    expect(planet(state, 'enemy').owner).toBe('enemy');
  });

  it('produces up to its cap', () => {
    const state = newGame();
    runTicks(state, seconds(60));
    expect(planet(state, 'enemy').ships).toBe(40);
  });
});

describe('victory', () => {
  it('is detected in the tick the last planet falls', () => {
    const state = newGame();
    for (const p of state.planets) if (p.owner === 'neutral') p.owner = 'player';
    planet(state, 'home').ships = 60;
    step(state, cfg, [{ type: 'send', from: 'home', to: 'enemy' }]);
    let ticks = 1;
    while (planet(state, 'enemy').owner === 'enemy' && ticks < 1000) {
      expect(state.status).toBe('playing');
      step(state, cfg);
      ticks++;
    }
    expect(planet(state, 'enemy').owner).toBe('player');
    expect(state.status).toBe('won');
    expect(state.endTick).toBe(state.tick);
  });

  it('freezes the game after victory', () => {
    const state = newGame();
    for (const p of state.planets) p.owner = 'player';
    step(state, cfg);
    const tick = state.tick;
    step(state, cfg, [{ type: 'send', from: 'home', to: 'enemy' }]);
    expect(state.tick).toBe(tick);
    expect(state.fleets).toHaveLength(0);
  });
});
