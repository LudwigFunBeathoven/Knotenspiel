import type { GameState } from './types';

/** The player wins once every planet belongs to them. */
export function isVictory(state: GameState): boolean {
  return state.planets.every((p) => p.owner === 'player');
}
