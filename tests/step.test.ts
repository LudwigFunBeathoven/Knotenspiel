import { describe, expect, it } from 'vitest';
import { step } from '../src/sim/step';
import type { GameState } from '../src/sim/types';
import { config, newGame, planet, seconds, sendCmd } from './helpers';

const cfg = config();

function runTicks(state: GameState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, cfg);
}

describe('step', () => {
  it('applies send commands and advances the tick', () => {
    const state = newGame();
    step(state, cfg, [sendCmd('home', 'neutral-a')]);
    expect(state.tick).toBe(1);
    expect(state.fleets).toHaveLength(1);
    expect(planet(state, 'home').ships).toBe(5);
  });

  it('ignores commands for planets the player does not own', () => {
    const state = newGame();
    step(state, cfg, [sendCmd('enemy', 'home')]);
    expect(state.fleets).toHaveLength(0);
  });

  it('reports launches and arrivals as events of the tick', () => {
    const state = newGame();
    planet(state, 'home').ships = 20;
    step(state, cfg, [sendCmd('home', 'neutral-a')]);
    expect(state.events).toEqual([
      { type: 'launch', fleetId: 1, owner: 'player', sourceId: 'home', targetId: 'neutral-a', ships: 10 },
    ]);
    let arrival = state.events.find((e) => e.type === 'arrival');
    for (let i = 0; i < 100 && !arrival; i++) {
      step(state, cfg);
      arrival = state.events.find((e) => e.type === 'arrival');
    }
    expect(arrival).toEqual({ type: 'arrival', planetId: 'neutral-a', owner: 'player', outcome: 'engage' });
    let end = state.events.find((e) => e.type === 'battle-end');
    for (let i = 0; i < 100 && !end; i++) {
      step(state, cfg);
      end = state.events.find((e) => e.type === 'battle-end');
    }
    expect(end).toEqual({ type: 'battle-end', planetId: 'neutral-a', outcome: 'captured', owner: 'player' });
    step(state, cfg);
    expect(state.events.filter((e) => e.type !== 'launch')).toEqual([]);
  });
});

describe('passive enemy', () => {
  it('never creates a fleet', () => {
    const state = newGame();
    for (let i = 0; i < seconds(300); i++) {
      // Keep the player active so fleets of both kinds could interleave.
      const commands = i % 100 === 0 ? [sendCmd('home', 'enemy')] : [];
      step(state, cfg, commands);
      expect(state.fleets.every((f) => f.owner === 'player')).toBe(true);
    }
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
    step(state, cfg, [sendCmd('home', 'enemy')]);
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
    step(state, cfg, [sendCmd('home', 'enemy')]);
    expect(state.tick).toBe(tick);
    expect(state.fleets).toHaveLength(0);
  });
});
