import type { GameConfig } from '../config';
import { launchFleet, moveFleets } from './fleet';
import { produce } from './production';
import type { Command, GameState } from './types';
import { isVictory } from './victory';

function applyCommand(state: GameState, config: GameConfig, command: Command): void {
  switch (command.type) {
    case 'send':
      launchFleet(state, config, 'player', command.from, command.to);
      break;
  }
}

/**
 * Advances the game by exactly one tick (1 / config.tickRate seconds). Mutates the state.
 * Order: player commands, fleet movement and arrivals, production, victory check.
 */
export function step(state: GameState, config: GameConfig, commands: readonly Command[] = []): void {
  if (state.status !== 'playing') return;
  for (const command of commands) applyCommand(state, config, command);
  moveFleets(state, config);
  produce(state, config);
  state.tick += 1;
  if (isVictory(state)) {
    state.status = 'won';
    state.endTick = state.tick;
  }
}
