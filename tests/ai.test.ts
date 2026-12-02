import { describe, expect, it } from 'vitest';
import { AiController } from '../src/ai/controller';
import { terrain } from '../src/ai/situation';
import { defaultConfig, type AiLevel, type MapSize } from '../src/config';
import { playHeadless } from '../src/game/headless';
import { createMatch, stepMatch } from '../src/game/match';
import { generateMap } from '../src/gen/generate';
import type { Command } from '../src/sim/types';

const cfg = defaultConfig;
const LEVELS: AiLevel[] = ['easy', 'normal', 'hard'];
const SIZES: MapSize[] = ['s', 'm', 'l'];

describe('AI against a passive opponent', () => {
  for (const level of LEVELS) {
    it(`${level} beats a passive opponent on every size within 20 minutes`, () => {
      for (const size of SIZES) {
        for (const seed of [1, 2]) {
          const r = playHeadless({ size, seed, controllers: { player: level, enemy: 'passive' }, maxMinutes: 20 }, cfg);
          expect(r.winner, `${level} ${size} seed ${seed}`).toBe('player');
          expect(r.match.rejectedAi).toBe(0);
        }
      }
    });
  }
});

describe('AI behaviour', () => {
  it('is deterministic for a seed', () => {
    const a = playHeadless({ size: 's', seed: 5, controllers: { player: 'hard', enemy: 'normal' }, maxMinutes: 20 }, cfg);
    const b = playHeadless({ size: 's', seed: 5, controllers: { player: 'hard', enemy: 'normal' }, maxMinutes: 20 }, cfg);
    expect(JSON.stringify(a.match.state)).toBe(JSON.stringify(b.match.state));
    expect(a.match.history).toEqual(b.match.history);
  });

  it('issues no invalid commands in AI-vs-AI games', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const r = playHeadless({ size: 'm', seed, controllers: { player: LEVELS[seed % 3], enemy: LEVELS[(seed + 1) % 3] }, maxMinutes: 20 }, cfg);
      expect(r.match.rejectedAi).toBe(0);
    }
  });

  it('waits for its start delay and respects the order limit per minute', () => {
    for (const level of LEVELS) {
      const spec = cfg.ai.levels[level];
      const match = createMatch(generateMap('l', 3, cfg), cfg, { enemy: level }, 3);
      const orderTicks: number[] = [];
      for (let t = 0; t < 120 * cfg.tickRate; t++) {
        const before = match.state.nextFleetId;
        stepMatch(match);
        const launched = match.state.events.filter((e) => e.type === 'launch' && e.owner === 'enemy');
        if (launched.length > 0) orderTicks.push(match.state.tick);
        expect(match.state.nextFleetId).toBeGreaterThanOrEqual(before);
      }
      expect(orderTicks[0]).toBeGreaterThanOrEqual(spec.startDelay * cfg.tickRate);
      // Launch ticks per minute bound the orders from above only loosely (scheduled sends add some), so check the order log.
      const ai = match.controllers[0] as unknown as { orderTicks: number[] };
      expect(ai.orderTicks.length).toBeLessThanOrEqual(spec.ordersPerMinute);
    }
  });

  it('sends only from its own planets, through send commands', () => {
    const match = createMatch(generateMap('m', 8, cfg), cfg, {}, 8);
    const ai = new AiController('enemy', 'hard', 8, cfg);
    for (let t = 0; t < 60 * cfg.tickRate; t++) {
      const commands: Command[] = ai.tick(match.state);
      for (const c of commands) {
        expect(c.owner).toBe('enemy');
        if (c.type !== 'send') continue;
        for (const id of c.sources) expect(match.state.planets.find((p) => p.id === id)?.owner).toBe('enemy');
        expect(c.share).toBeGreaterThanOrEqual(cfg.charge.min);
        expect(c.share).toBeLessThanOrEqual(1);
      }
      stepMatch(match, commands);
      ai.observe(match.state.events, match.state.tick);
    }
  });

  it('a hard decision on a large map takes less than 2 ms', () => {
    const match = createMatch(generateMap('l', 11, cfg), cfg, { player: 'hard', enemy: 'hard' }, 11);
    for (let t = 0; t < 90 * cfg.tickRate; t++) stepMatch(match); // mid-game state
    const ai = new AiController('enemy', 'hard', 1, cfg);
    terrain(match.state); // computed once per map, not per decision (REQ-N3.05)
    const times: number[] = [];
    for (let i = 0; i < 60; i++) {
      (ai as unknown as { nextDecision: number }).nextDecision = 0;
      const t0 = performance.now();
      ai.tick(match.state);
      times.push(performance.now() - t0);
    }
    // 95th percentile: robust against load spikes from parallel test workers. The 2 ms budget
    // (REQ-N3.05) holds on a developer machine; shared CI runners measured 2–7 ms for the same code,
    // so CI only guards against gross regressions (PO decision, 02.12.2026).
    times.sort((a, b) => a - b);
    expect(times[Math.floor(times.length * 0.95)]).toBeLessThan(process.env.CI ? 10 : 2);
  });
});
