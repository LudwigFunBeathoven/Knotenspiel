import { describe, expect, it } from 'vitest';
import { FX_DURATION, FxSystem } from '../src/render/fx';
import { step } from '../src/sim/step';
import type { Command, GameState } from '../src/sim/types';
import { config, newGame, planet, sendCmd } from './helpers';

const cfg = config();

function play(fx: FxSystem | null): GameState {
  const state = newGame();
  for (let tick = 0; tick < 3000; tick++) {
    const commands: Command[] = [];
    if (tick % 40 === 0) commands.push(sendCmd('home', tick < 600 ? 'neutral-a' : 'enemy', 0.1 + (tick % 9) / 10));
    step(state, cfg, commands);
    if (fx) {
      fx.consume(state.events, tick * 50, state);
      fx.prune(tick * 50);
      fx.planetScale('home', tick * 50);
    }
  }
  return state;
}

describe('FxSystem', () => {
  it('does not influence the simulation', () => {
    const withFx = play(new FxSystem(true));
    const withoutFx = play(null);
    const disabled = play(new FxSystem(false));
    expect(JSON.stringify(withFx)).toBe(JSON.stringify(withoutFx));
    expect(JSON.stringify(disabled)).toBe(JSON.stringify(withoutFx));
  });

  it('keeps every effect within 300 ms', () => {
    for (const ms of Object.values(FX_DURATION)) expect(ms).toBeLessThanOrEqual(300);
  });

  it('recoils the source on launch and recovers', () => {
    const fx = new FxSystem(true);
    const state = newGame();
    step(state, cfg, [sendCmd('home', 'neutral-a')]);
    fx.consume(state.events, 0, state);
    expect(fx.planetScale('home', FX_DURATION.recoil / 2)).toBeLessThan(1);
    expect(fx.planetScale('home', FX_DURATION.recoil)).toBe(1);
    expect(fx.fleetSpread(1, 0)).toBeGreaterThan(1);
    expect(fx.fleetSpread(1, FX_DURATION.eject)).toBe(1);
  });

  it('does nothing when disabled', () => {
    const fx = new FxSystem(false);
    const state = newGame();
    planet(state, 'home').ships = 20;
    step(state, cfg, [sendCmd('home', 'neutral-a')]);
    fx.consume(state.events, 0, state);
    expect(fx.planetScale('home', 100)).toBe(1);
    expect(fx.fleetSpread(1, 0)).toBe(1);
  });
});
