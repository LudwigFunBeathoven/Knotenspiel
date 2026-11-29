import type { Faction, GameState } from './types';

/** A faction is out once it has neither planets nor ships in flight or in battle. */
export function isEliminated(state: GameState, faction: Faction): boolean {
  if (state.planets.some((p) => p.owner === faction)) return false;
  if (state.fleets.some((f) => f.owner === faction)) return false;
  return !state.battles.some((b) => b.attackers.some((a) => a.owner === faction));
}

/**
 * Ends the game once at most one faction is left (REQ-N2.06). Neutral planets do not count.
 * If the last factions are eliminated in the same tick, nobody wins.
 */
export function updateOutcome(state: GameState): void {
  if (state.status !== 'playing') return;
  const alive = state.factions.filter((f) => !isEliminated(state, f));
  if (alive.length > 1) return;
  state.status = 'over';
  state.winner = alive[0] ?? null;
  state.endTick = state.tick;
}
