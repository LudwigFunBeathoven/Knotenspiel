import type { GameConfig, MapSize } from '../config';
import { generateMap } from '../gen/generate';
import type { BuildableType, Faction } from '../sim/types';
import { createMatch, stepMatch, type Controller, type Match } from './match';

export interface HeadlessSetup {
  size: MapSize;
  seed: number;
  controllers: Record<Faction, Controller>;
  /** Game minutes after which the match counts as a draw. */
  maxMinutes: number;
  /** Factions whose AI must not upgrade. */
  noUpgrade?: readonly Faction[];
  typesOnly?: Partial<Record<Faction, readonly BuildableType[]>>;
  maxPlanets?: Partial<Record<Faction, number>>;
  check?: boolean;
}

export interface HeadlessResult {
  winner: Faction | null;
  /** Game seconds until the end (or the limit). */
  seconds: number;
  timedOut: boolean;
  match: Match;
}

/** Plays a match without a browser until it ends or reaches the time limit. */
export function playHeadless(setup: HeadlessSetup, config: GameConfig): HeadlessResult {
  const map = generateMap(setup.size, setup.seed, config);
  const match = createMatch(map, config, setup.controllers, setup.seed, { noUpgrade: setup.noUpgrade, typesOnly: setup.typesOnly, maxPlanets: setup.maxPlanets, check: setup.check });
  const limit = setup.maxMinutes * 60 * config.tickRate;
  while (match.state.status === 'playing' && match.state.tick < limit) stepMatch(match);
  const timedOut = match.state.status === 'playing';
  return { winner: match.state.winner, seconds: match.state.tick / config.tickRate, timedOut, match };
}
