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
      { type: 'launch', fleetId: 1, owner: 'player', sourceId: 'home', targetId: 'neutral-a', ships: 10, space: false },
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

describe('outcome (REQ-N2.06)', () => {
  it('victory is detected in the tick the last enemy planet falls', () => {
    const state = newGame();
    planet(state, 'home').ships = 60;
    step(state, cfg, [sendCmd('home', 'enemy')]);
    let ticks = 1;
    while (planet(state, 'enemy').owner === 'enemy' && ticks < 1000) {
      expect(state.status).toBe('playing');
      step(state, cfg);
      ticks++;
    }
    expect(state.status).toBe('over');
    expect(state.winner).toBe('player');
    expect(state.endTick).toBe(state.tick);
  });

  it('ends with victory although neutral planets remain', () => {
    const state = newGame();
    planet(state, 'enemy').owner = 'neutral';
    step(state, cfg);
    expect(state.status).toBe('over');
    expect(state.winner).toBe('player');
    expect(state.planets.some((p) => p.owner === 'neutral')).toBe(true);
  });

  it('defeat: the player is out', () => {
    const state = newGame();
    planet(state, 'home').owner = 'neutral';
    step(state, cfg);
    expect(state.winner).toBe('enemy');
  });

  it('a faction without planets stays in while its fleet flies and is out once it lands without capture', () => {
    const state = newGame();
    planet(state, 'enemy').ships = 50;
    step(state, cfg, [sendCmd('home', 'enemy', 1)]); // all 10 ships leave home
    planet(state, 'home').owner = 'neutral'; // home lost meanwhile
    planet(state, 'home').ships = 0;
    step(state, cfg);
    expect(state.status).toBe('playing');
    let guard = 0;
    while (state.status === 'playing' && guard++ < 2000) step(state, cfg);
    expect(state.winner).toBe('enemy');
    expect(planet(state, 'enemy').owner).toBe('enemy');
  });

  it('freezes the game once it is over', () => {
    const state = newGame();
    planet(state, 'enemy').owner = 'player';
    step(state, cfg);
    const tick = state.tick;
    step(state, cfg, [sendCmd('home', 'enemy')]);
    expect(state.tick).toBe(tick);
    expect(state.fleets).toHaveLength(0);
  });

  it('counts produced and lost ships per faction', () => {
    const state = newGame();
    for (let i = 0; i < seconds(10); i++) step(state, cfg);
    expect(state.produced.player).toBe(5);
    step(state, cfg, [sendCmd('home', 'enemy', 1)]);
    while (state.fleets.length > 0 || state.battles.length > 0) step(state, cfg);
    expect(state.lost.player).toBe(15);
    expect(state.lost.enemy).toBe(15);
  });
});
