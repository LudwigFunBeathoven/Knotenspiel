import type { GameConfig } from '../config';
import { plan } from './routes';
import { findPlanet } from './state';
import type { Fleet, GameState, Owner } from './types';

// Tolerates float noise on shares such as 0.1 + 0.9 * t.
const EPSILON = 1e-9;

/** Ships sent from a stock: share rounded down, at least 1, never more than available. */
export function sendCount(ships: number, share: number): number {
  if (ships <= 0) return 0;
  return Math.min(ships, Math.max(1, Math.floor(ships * share + EPSILON)));
}

export type SendError = 'invalid-share' | 'no-sources' | 'unknown-target' | 'invalid-source';

export type SendResult = { ok: true; fleets: Fleet[] } | { ok: false; error: SendError };

/**
 * The single entry point for sending ships, used by input, AI and bot runner.
 * Validates the whole order first; an invalid order changes nothing.
 * Sources with zero ships are skipped without error.
 */
export function send(
  state: GameState,
  config: GameConfig,
  owner: Owner,
  sources: readonly string[],
  target: string,
  share: number,
): SendResult {
  if (!Number.isFinite(share) || share < config.charge.min - EPSILON || share > 1 + EPSILON) {
    return { ok: false, error: 'invalid-share' };
  }
  if (sources.length === 0) return { ok: false, error: 'no-sources' };
  if (!findPlanet(state, target)) return { ok: false, error: 'unknown-target' };
  if (new Set(sources).size !== sources.length) return { ok: false, error: 'invalid-source' };
  const planets = sources.map((id) => findPlanet(state, id));
  for (const p of planets) {
    if (!p || p.owner !== owner || p.id === target) return { ok: false, error: 'invalid-source' };
  }

  const fleets: Fleet[] = [];
  for (const from of planets) {
    if (!from) continue;
    const ships = sendCount(from.ships, share);
    const way = plan(state, config, owner, from.id, target);
    if (ships === 0 || !way) continue;
    from.ships -= ships;
    const [first, ...rest] = way.waypoints;
    const fleet: Fleet = {
      id: state.nextFleetId++,
      owner,
      ships,
      fromId: from.id,
      toId: first,
      progress: 0,
      targetId: target,
      route: rest,
      space: way.space,
      battleId: null,
    };
    state.fleets.push(fleet);
    state.events.push({ type: 'launch', fleetId: fleet.id, owner, sourceId: from.id, targetId: target, ships, space: way.space });
    fleets.push(fleet);
  }
  return { ok: true, fleets };
}
