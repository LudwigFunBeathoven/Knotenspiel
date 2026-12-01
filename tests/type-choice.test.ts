import { describe, expect, it } from 'vitest';
import { siegeNeed, targetNeed } from '../src/ai/estimate';
import { forecast } from '../src/ai/forecast';
import { towerLoss } from '../src/ai/paths';
import { changeFor, chooseType, typeValue, type TypeContext } from '../src/ai/type-choice';
import type { TrafficLog } from '../src/ai/traffic';
import { emptyUpgradeView, planUpgrades, type UpgradeContext } from '../src/ai/upgrade-plan';
import type { AiLevel } from '../src/config';
import { joinBattle } from '../src/sim/battle';
import { parseMap } from '../src/sim/map';
import { createRng } from '../src/sim/rng';
import { plan } from '../src/sim/routes';
import { createGame } from '../src/sim/state';
import { createMatch, stepMatch } from '../src/game/match';
import { generateMap } from '../src/gen/generate';
import { step } from '../src/sim/step';
import type { BuildableType, Fleet, GameState } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const cfg = config();

/**
 * Star map: hub h with routes to a, b, c (all the player's), h – e to the enemy start.
 * The player's start is a.
 */
function star(): GameState {
  const map = parseMap(
    {
      planets: [
        { id: 'a', name: 'A', x: 200, y: 200, size: 2, owner: 'player', ships: 50 },
        { id: 'b', name: 'B', x: 200, y: 700, size: 2, owner: 'neutral', ships: 0 },
        { id: 'c', name: 'C', x: 500, y: 800, size: 3, owner: 'neutral', ships: 0 },
        { id: 'h', name: 'H', x: 500, y: 450, size: 2, owner: 'neutral', ships: 0 },
        { id: 'e', name: 'E', x: 1300, y: 450, size: 2, owner: 'enemy', ships: 20 },
      ],
      routes: [['a', 'h'], ['b', 'h'], ['c', 'h'], ['h', 'e'], ['a', 'b'], ['b', 'c']],
    },
    cfg,
  );
  const state = createGame(map);
  for (const id of ['b', 'c', 'h']) planet(state, id).owner = 'player';
  return state;
}

function typeCtx(state: GameState, level: AiLevel, sets: { front?: string[]; strike?: number; allowed?: BuildableType[]; since?: [string, number][] } = {}): TypeContext {
  const own = state.planets.filter((p) => p.owner === 'player');
  const front = new Set(sets.front ?? []);
  return {
    state, config: cfg, spec: cfg.ai.levels[level], faction: 'player', rng: createRng(3), front, border: new Set(sets.front ?? []),
    hinterland: new Set(own.filter((p) => !front.has(p.id)).map((p) => p.id)),
    strike: () => sets.strike ?? 0, allowed: sets.allowed ?? null, hinterlandSince: new Map(sets.since ?? []), traffic: null,
  };
}

const planCtx = (t: TypeContext): UpgradeContext => ({
  ...t, own: t.state.planets.filter((p) => p.owner === 'player'), threatened: new Set(), soon: [], spare: (p) => p.ships, maxOrders: 5,
});

describe('type choice per level (REQ-N5.13)', () => {
  it('Easy draws shipyard 60 %, fortress 20 %, relay 20 %', () => {
    const state = star();
    const ctx = typeCtx(state, 'easy');
    const counts: Record<string, number> = { shipyard: 0, fortress: 0, relay: 0 };
    for (let i = 0; i < 3000; i++) counts[chooseType(ctx, planet(state, 'b'))!] += 1;
    expect(counts.shipyard / 3000).toBeCloseTo(0.6, 1);
    expect(counts.fortress / 3000).toBeCloseTo(0.2, 1);
    expect(counts.relay / 3000).toBeCloseTo(0.2, 1);
  });

  it('Medium: relay at an own junction without a relay nearby, otherwise shipyard in the hinterland, fortress on a front chokepoint', () => {
    const state = star();
    const ctx = typeCtx(state, 'normal', { front: ['h'] });
    expect(chooseType(typeCtx(state, 'normal'), planet(state, 'h'))).toBe('relay');
    expect(chooseType(ctx, planet(state, 'c'))).toBe('shipyard');
    expect(chooseType(ctx, planet(state, 'h'))).toBe('fortress'); // h is the map's chokepoint
    Object.assign(planet(state, 'a'), { type: 'relay', level: 1 });
    expect(chooseType(typeCtx(state, 'normal'), planet(state, 'h'))).toBe('shipyard');
  });

  it('Medium builds the fortress on a front chokepoint after the attacks', () => {
    const state = star();
    state.tick = 30 * cfg.tickRate;
    planet(state, 'h').ships = 60;
    const plan = planUpgrades(planCtx(typeCtx(state, 'normal', { front: ['h'] })), 'late', emptyUpgradeView());
    expect(plan.orders.map((o) => [o.planet.id, o.kind, o.target])).toEqual([['h', 'type', 'fortress']]);
  });

  it('Medium changes a fortress to a shipyard after 60 s in the hinterland', () => {
    const state = star();
    Object.assign(planet(state, 'c'), { type: 'fortress', level: 2 });
    state.tick = 100 * cfg.tickRate;
    expect(changeFor(typeCtx(state, 'normal', { since: [['c', 50 * cfg.tickRate]] }), planet(state, 'c'))).toBeNull();
    expect(changeFor(typeCtx(state, 'normal', { since: [['c', 30 * cfg.tickRate]] }), planet(state, 'c'))).toEqual({ kind: 'change', target: 'shipyard' });
    expect(changeFor(typeCtx(state, 'easy', { since: [['c', 0]] }), planet(state, 'c'))).toBeNull();
  });

  it('Hard values types from the traffic of the last minute; changes only for ai.changeFactor times the value (REQ-N6.06)', () => {
    const state = star();
    const quiet = typeCtx(state, 'hard');
    expect(chooseType(quiet, planet(state, 'h'))).toBe('shipyard');
    // 60 s observed: own fleets of 200 ships a second on the hub's routes, or a hostile fleet always near the hub.
    const traffic = (flow: number, hostile: number) =>
      ({ seconds: () => 60, flow: () => flow * 60, hostileSeconds: (id: string) => (id === 'h' ? hostile : 0) }) as unknown as TrafficLog;
    const busy = { ...quiet, traffic: traffic(200, 0) };
    expect(chooseType(busy, planet(state, 'h'))).toBe('relay');
    expect(chooseType(busy, planet(state, 'c'))).not.toBe('fortress');
    const contested = { ...typeCtx(state, 'hard', { strike: 2000 }), traffic: traffic(0, 60) };
    expect(chooseType(contested, planet(state, 'h'))).toBe('fortress');
    Object.assign(planet(state, 'h'), { type: 'shipyard', level: 1 });
    expect(changeFor(contested, planet(state, 'h'))).toEqual({ kind: 'change', target: 'fortress' });
    expect(typeValue(contested, planet(state, 'h'), 'fortress', 1) / typeValue(contested, planet(state, 'h'), 'shipyard', 1)).toBeGreaterThanOrEqual(cfg.ai.changeFactor);
    expect(changeFor({ ...quiet, traffic: traffic(0, 60) }, planet(state, 'h'))).toBeNull();
    expect(changeFor(quiet, planet(state, 'h'))).toBeNull();
  });

  it('a side limited to shipyards builds only shipyards', () => {
    const state = star();
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const ctx = typeCtx(state, level, { strike: 60, front: ['h'], allowed: ['shipyard'] });
      for (let i = 0; i < 20; i++) expect(chooseType(ctx, planet(state, 'h'))).toBe('shipyard');
    }
  });
});

describe('capital relocation (REQ-N5.14)', () => {
  it('Medium moves a capital on the hostile border to its largest hinterland planet of size 3', () => {
    const state = star();
    state.tick = 60 * cfg.tickRate;
    Object.assign(planet(state, 'a'), { ships: 20 });
    Object.assign(planet(state, 'c'), { ships: 100 });
    const ctx = planCtx(typeCtx(state, 'normal', { front: ['a'] }));
    const plan = planUpgrades(ctx, 'early', emptyUpgradeView());
    expect(plan.orders[0]).toMatchObject({ kind: 'relocate' });
    expect(plan.orders[0].planet.id).toBe('c');
    state.relocation.player = 'used';
    expect(planUpgrades(ctx, 'early', emptyUpgradeView()).orders.some((o) => o.kind === 'relocate')).toBe(false);
  });
});

describe('attacks on fortresses (REQ-N5.15)', () => {
  function fleet(owner: Fleet['owner'], ships: number): Fleet {
    return { id: 7, owner, ships, fromId: 'home', toId: 'neutral-b', progress: 1, targetId: 'neutral-b', route: [], space: false, battleId: null };
  }
  /** Runs a siege at a level-2 fortress with the full tick, tower included. */
  function takes(garrison: number, attackers: number, owner: 'neutral' | 'enemy'): boolean {
    const state = newGame();
    const b = planet(state, 'neutral-b');
    Object.assign(b, { owner, type: 'fortress', level: 2, ships: garrison });
    planet(state, 'enemy').ships = 500;
    joinBattle(state, b, fleet('player', attackers), 0);
    for (let t = 0; t < 120 * cfg.tickRate && b.owner === owner && state.battles.length > 0; t++) step(state, cfg);
    return b.owner === 'player';
  }

  it('the siege need covers strength, tower and production', () => {
    for (const owner of ['neutral', 'enemy'] as const) {
      const b = { ...planet(newGame(), 'neutral-b'), owner, type: 'fortress' as const, level: 2 };
      const need = targetNeed(b, 20, cfg, true);
      expect(need).toBeGreaterThan(30);
      expect(takes(20, Math.ceil(need * 1.1), owner), owner).toBe(true);
      expect(takes(20, 25, owner)).toBe(false);
    }
    expect(siegeNeed(20, 0, cfg)).toBe(20);
    expect(targetNeed({ ...planet(newGame(), 'neutral-b'), type: 'fortress', level: 2 }, 20, cfg, false)).toBe(20);
  });

  it('counts tower losses on the way past a hostile fortress', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    // An enemy fortress moved next to the own route home – neutral-a.
    Object.assign(planet(state, 'neutral-b'), { owner: 'enemy', type: 'fortress', level: 2, x: 360, y: 420 });
    const way = plan(state, cfg, 'player', 'home', 'neutral-a')!;
    const loss = towerLoss(state, cfg, 'player', planet(state, 'home'), way, 'neutral-a');
    expect(loss.towers).toEqual(['neutral-b']);
    expect(loss.ships).toBeGreaterThan(0.5);
    expect(towerLoss(state, cfg, 'player', planet(state, 'home'), way, 'neutral-b').ships).toBe(0);
  });

  it('the forecast of a besieged fortress with its tower matches the simulation within one ship', () => {
    const state = newGame();
    const b = planet(state, 'neutral-b');
    Object.assign(b, { owner: 'enemy', type: 'fortress', level: 2, ships: 30 });
    joinBattle(state, b, fleet('player', 40), 0);
    const fc = forecast(state, cfg, 10).get('neutral-b')!;
    for (let s = 1; s <= 10; s++) {
      for (let t = 0; t < cfg.tickRate; t++) step(state, cfg);
      expect(Math.abs(fc.shipsBySecond[s - 1] - b.ships), `second ${s}`).toBeLessThanOrEqual(1);
      expect(fc.ownerBySecond[s - 1]).toBe(b.owner);
    }
  });
});

describe('tall profile (REQ-N5.19)', () => {
  it('conquers only up to the limit of own planets and then builds on every own planet', () => {
    const map = generateMap('m', 4, cfg);
    const match = createMatch(map, cfg, { player: 'normal' }, 4, { maxPlanets: { player: 3 } });
    let most = 0;
    for (let t = 0; t < 240 * cfg.tickRate; t++) {
      stepMatch(match);
      most = Math.max(most, match.state.planets.filter((p) => p.owner === 'player').length);
    }
    expect(most).toBe(3);
    expect(match.upgradeStats.started.player).toBeGreaterThan(2);
  });
});
