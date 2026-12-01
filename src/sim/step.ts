import type { GameConfig } from '../config';
import { resolveBattles } from './battle';
import { resolveRouteBattles } from './route-battle';
import { moveFleets } from './fleet';
import { produce } from './production';
import { send } from './send';
import { fireTowers } from './tower';
import { advanceBuilds, orderUpgrade } from './upgrade';
import type { Command, GameState } from './types';
import { updateOutcome } from './victory';

/** Applies a command; returns false if it was rejected as invalid. */
function applyCommand(state: GameState, config: GameConfig, command: Command): boolean {
  switch (command.type) {
    case 'send':
      return send(state, config, command.owner, command.sources, command.target, command.share).ok;
    case 'upgrade':
      return orderUpgrade(state, config, command.owner, command.planet, command.kind, command.target).ok;
  }
}

/**
 * Advances the game by exactly one tick (1 / config.tickRate seconds). Mutates the state.
 * Order: commands, fleet movement and arrivals, fortress towers, route battles, planet battles, builds,
 * production, outcome check.
 * `state.events` holds what happened in this tick. Returns the commands rejected as invalid.
 */
export function step(state: GameState, config: GameConfig, commands: readonly Command[] = []): Command[] {
  state.events = [];
  if (state.status !== 'playing') return [];
  const rejected = commands.filter((command) => !applyCommand(state, config, command));
  moveFleets(state, config);
  fireTowers(state, config);
  resolveRouteBattles(state, config);
  resolveBattles(state, config);
  advanceBuilds(state, config);
  produce(state, config);
  state.tick += 1;
  updateOutcome(state);
  return rejected;
}
