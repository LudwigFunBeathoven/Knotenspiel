import type { GameConfig } from '../config';
import { resolveBattles } from './battle';
import { moveFleets } from './fleet';
import { produce } from './production';
import { send } from './send';
import type { Command, GameState } from './types';
import { isVictory } from './victory';

function applyCommand(state: GameState, config: GameConfig, command: Command): void {
  switch (command.type) {
    case 'send':
      send(state, config, command.owner, command.sources, command.target, command.share);
      break;
  }
}

/**
 * Advances the game by exactly one tick (1 / config.tickRate seconds). Mutates the state.
 * Order: commands, fleet movement and arrivals, battles, production, victory check.
 * `state.events` holds what happened in this tick.
 */
export function step(state: GameState, config: GameConfig, commands: readonly Command[] = []): void {
  state.events = [];
  if (state.status !== 'playing') return;
  for (const command of commands) applyCommand(state, config, command);
  moveFleets(state, config);
  resolveBattles(state, config);
  produce(state, config);
  state.tick += 1;
  if (isVictory(state)) {
    state.status = 'won';
    state.endTick = state.tick;
  }
}
