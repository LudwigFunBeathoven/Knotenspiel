import { AiController } from '../ai/controller';
import type { AiLevel, GameConfig } from '../config';
import { deriveSeed } from '../sim/rng';
import { createGame } from '../sim/state';
import { step } from '../sim/step';
import type { Command, Faction, GameState, MapDef } from '../sim/types';

/** `passive` sends nothing; it exists for the bot runner and tests only. */
export type Controller = AiLevel | 'passive';

export interface HistoryPoint {
  /** Game seconds. */
  t: number;
  /** Ships per faction on planets, in flight and in battle. */
  ships: Record<Faction, number>;
}

/** A game plus its AI controllers and statistics; shared by the browser and the bot runner. */
export interface Match {
  config: GameConfig;
  state: GameState;
  controllers: AiController[];
  history: HistoryPoint[];
  maxPlanets: Record<Faction, number>;
  /** Commands from AI controllers that send() rejected (should stay 0). */
  rejectedAi: number;
}

export function totalShips(state: GameState, faction: Faction): number {
  const planets = state.planets.filter((p) => p.owner === faction).reduce((s, p) => s + p.ships, 0);
  const fleets = state.fleets.filter((f) => f.owner === faction).reduce((s, f) => s + f.ships, 0);
  const fighting = state.battles.flatMap((b) => b.attackers).filter((a) => a.owner === faction).reduce((s, a) => s + a.ships, 0);
  return planets + fleets + fighting;
}

/**
 * Creates a match. `controllers` names the AI for each faction it should steer; factions without
 * an entry take commands from outside (the human player) or stay passive.
 */
export function createMatch(map: MapDef, config: GameConfig, controllers: Partial<Record<Faction, Controller>>, seed: number): Match {
  const state = createGame(map);
  const ais: AiController[] = [];
  state.factions.forEach((faction, index) => {
    const level = controllers[faction];
    if (level && level !== 'passive') ais.push(new AiController(faction, level, deriveSeed(seed, 1000 + index), config));
  });
  const match: Match = { config, state, controllers: ais, history: [], maxPlanets: { player: 0, enemy: 0 }, rejectedAi: 0 };
  record(match);
  return match;
}

function record(match: Match): void {
  const { state, config } = match;
  for (const f of state.factions) {
    match.maxPlanets[f] = Math.max(match.maxPlanets[f], state.planets.filter((p) => p.owner === f).length);
  }
  if (state.tick % config.tickRate === 0 || state.status !== 'playing') {
    const ships = { player: totalShips(state, 'player'), enemy: totalShips(state, 'enemy') };
    match.history.push({ t: state.tick / config.tickRate, ships });
  }
}

/** Advances the match by one tick with the given outside commands plus the AI's own. */
export function stepMatch(match: Match, outside: readonly Command[] = []): void {
  const { state, config } = match;
  if (state.status !== 'playing') return;
  const aiCommands = match.controllers.flatMap((c) => c.tick(state));
  const rejected = step(state, config, [...outside, ...aiCommands]);
  match.rejectedAi += rejected.filter((c) => aiCommands.includes(c)).length;
  for (const c of match.controllers) c.observe(state.events, state.tick);
  record(match);
}
