import { describe, expect, it } from 'vitest';
import { joinBattle, siegeTick } from '../src/sim/battle';
import { fireTowers } from '../src/sim/tower';
import type { Fleet, Owner } from '../src/sim/types';
import { config, newGame, planet } from './helpers';

const cfg = config();

function fleet(id: number, owner: Fleet['owner'], ships: number, fromId: string, toId: string, progress: number): Fleet {
  return { id, owner, ships, fromId, toId, progress, targetId: toId, route: [], space: false, battleId: null };
}

/** Order effects (REQ-N6.13): ties must not follow the place in the fleet or attacker list. */
describe('ties independent of list order (REQ-N6.13)', () => {
  it('a neutral tower picks between two mirrored fleets independent of the list order, alternating with the tick', () => {
    const firstVictim = (order: readonly ('player' | 'enemy')[], start: number) => {
      const state = newGame();
      Object.assign(planet(state, 'neutral-b'), { type: 'fortress', level: 2, x: 500, y: 500 });
      Object.assign(planet(state, 'home'), { x: 300, y: 500 });
      Object.assign(planet(state, 'enemy'), { x: 700, y: 500 });
      // Both fleets 100 units from the fortress, with equal ships.
      state.fleets = order.map((owner, i) => fleet(i + 1, owner, 50, owner === 'player' ? 'home' : 'enemy', 'neutral-b', 0.5));
      for (state.tick = start; ; state.tick++) {
        fireTowers(state, cfg);
        const hit = state.events.find((e) => e.type === 'tower-hit');
        if (hit && hit.type === 'tower-hit') return hit.victim;
      }
    };
    const victims = new Set<string>();
    for (const start of [0, 1, 2, 3]) {
      expect(firstVictim(['player', 'enemy'], start)).toBe(firstVictim(['enemy', 'player'], start));
      victims.add(firstVictim(['player', 'enemy'], start));
    }
    expect([...victims].sort()).toEqual(['enemy', 'player']);
  });

  it('equal strongest attackers at the fall of the garrison destroy each other, as in route battles', () => {
    for (const first of ['player', 'enemy'] as const) {
      const second: Owner = first === 'player' ? 'enemy' : 'player';
      const p = { ...planet(newGame(), 'neutral-b'), owner: 'neutral' as Owner, ships: 0 };
      const siege = { attackers: [{ owner: first as Owner, ships: 5 }, { owner: second, ships: 5 }], progress: 0, round: 0, carry: 0 };
      const r = siegeTick(p, siege, cfg);
      expect(r.outcome).toBe('defended');
      expect(p.owner).toBe('neutral');
      expect(siege.attackers).toEqual([]);
      expect(r.attackerLosses.get('player')).toBe(5);
      // With a third, weaker side, that one takes the planet.
      const p2 = { ...p, ships: 0 };
      const s2 = { attackers: [{ owner: first as Owner, ships: 5 }, { owner: second, ships: 5 }, { owner: 'neutral' as Owner, ships: 2 }], progress: 0, round: 0, carry: 0 };
      expect(siegeTick(p2, s2, cfg).outcome).toBe('captured');
      expect(p2).toMatchObject({ owner: 'neutral', ships: 2 });
    }
  });

  it('the turn of the exchanges follows neither the order of arrival nor always the same side', () => {
    const firstHit = (order: readonly ('player' | 'enemy')[], tick: number) => {
      const state = newGame();
      state.tick = tick;
      const b = planet(state, 'neutral-b');
      Object.assign(b, { owner: 'neutral', ships: 10 });
      order.forEach((owner, i) => joinBattle(state, b, fleet(i + 1, owner, 10, owner === 'player' ? 'home' : 'enemy', 'neutral-b', 1), i));
      const battle = state.battles[0];
      battle.progress = 1;
      siegeTick(b, battle, cfg);
      return battle.attackers.find((a) => a.ships === 9)!.owner;
    };
    const hit = new Set<string>();
    for (const tick of [0, 1, 2, 3]) {
      expect(firstHit(['player', 'enemy'], tick)).toBe(firstHit(['enemy', 'player'], tick));
      hit.add(firstHit(['player', 'enemy'], tick));
    }
    expect([...hit].sort()).toEqual(['enemy', 'player']);
  });
});
