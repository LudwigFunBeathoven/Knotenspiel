import type { GameState } from './types';

/** The player wins once every planet belongs to them and no battle is running. */
export function isVictory(state: GameState): boolean {
  return state.battles.length === 0 && state.planets.every((p) => p.owner === 'player');
}
