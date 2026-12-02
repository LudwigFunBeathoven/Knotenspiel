import { AiController } from '../ai/controller';
import { hostileBorder, terrain } from '../ai/situation';
import { InvariantChecker } from '../sim/invariants';
import { createUpgradeStats, recordUpgradeEvents, sampleLevels, type UpgradeStats } from './upgrade-stats';
import type { AiLevel, GameConfig } from '../config';
import { deriveSeed } from '../sim/rng';
import { createGame, totalShips } from '../sim/state';
import { step } from '../sim/step';
import type { BuildableType, Command, Faction, GameState, MapDef } from '../sim/types';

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
  /** Planets that changed owner (captures). */
  captures: number;
  /** Terrain figures (REQ-N3.11). */
  terrainStats: TerrainStats;
  /** Upgrade figures (REQ-N4.06). */
  upgradeStats: UpgradeStats;
  /** Invariant check after every tick (REQ-N6.12, `--check`), or null. */
  checker: InvariantChecker | null;
}

export interface MatchOptions {
  /** Factions whose AI must not upgrade (bot runner `--no-upgrade`, REQ-N4.14). */
  noUpgrade?: readonly Faction[];
  /** Factions whose AI may only build these types (REQ-N5.16, e.g. shipyards only). */
  typesOnly?: Partial<Record<Faction, readonly BuildableType[]>>;
  /** Tall profile per faction: the most own planets it conquers (REQ-N5.19). */
  maxPlanets?: Partial<Record<Faction, number>>;
  /** Check the invariants after every tick (REQ-N6.12). */
  check?: boolean;
}

/** Counters for the terrain figures of REQ-N3.11. */
export interface TerrainStats {
  sends: Record<Faction, number>;
  spaceSends: Record<Faction, number>;
  shipsSent: Record<Faction, number>;
  spaceShipsSent: Record<Faction, number>;
  /** Sum and count of per-second samples of the share of planet ships on planets bordering the enemy. */
  frontShareSum: Record<Faction, number>;
  frontShareSamples: Record<Faction, number>;
  routeBattles: number;
  chokeCaptures: number;
}

const zero = (): Record<Faction, number> => ({ player: 0, enemy: 0 });

export { totalShips };

/**
 * Creates a match. `controllers` names the AI for each faction it should steer; factions without
 * an entry take commands from outside (the human player) or stay passive.
 */
export function createMatch(
  map: MapDef,
  config: GameConfig,
  controllers: Partial<Record<Faction, Controller>>,
  seed: number,
  options: MatchOptions = {},
): Match {
  const state = createGame(map);
  const ais: AiController[] = [];
  state.factions.forEach((faction, index) => {
    const level = controllers[faction];
    if (level && level !== 'passive') {
      ais.push(new AiController(faction, level, deriveSeed(seed, 1000 + index), config, !options.noUpgrade?.includes(faction), options.typesOnly?.[faction] ?? null, options.maxPlanets?.[faction] ?? null));
    }
  });
  const terrainStats: TerrainStats = {
    sends: zero(),
    spaceSends: zero(),
    shipsSent: zero(),
    spaceShipsSent: zero(),
    frontShareSum: zero(),
    frontShareSamples: zero(),
    routeBattles: 0,
    chokeCaptures: 0,
  };
  const match: Match = {
    config,
    state,
    controllers: ais,
    history: [],
    maxPlanets: zero(),
    rejectedAi: 0,
    captures: 0,
    terrainStats,
    upgradeStats: createUpgradeStats(state),
    checker: options.check ? new InvariantChecker(config) : null,
  };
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
    sampleLevels(match.upgradeStats, state, config.tickRate);
    for (const f of state.factions) {
      const own = state.planets.filter((p) => p.owner === f);
      const onPlanets = own.reduce((sum, p) => sum + p.ships, 0);
      if (onPlanets === 0) continue;
      const front = hostileBorder(state, f);
      const onFront = own.filter((p) => front.has(p.id)).reduce((sum, p) => sum + p.ships, 0);
      match.terrainStats.frontShareSum[f] += onFront / onPlanets;
      match.terrainStats.frontShareSamples[f] += 1;
    }
  }
}

/** Advances the match by one tick with the given outside commands plus the AI's own; returns the rejected outside commands. */
export function stepMatch(match: Match, outside: readonly Command[] = []): Command[] {
  const { state, config } = match;
  if (state.status !== 'playing') return [];
  const aiCommands = match.controllers.flatMap((c) => c.tick(state));
  const rejected = step(state, config, [...outside, ...aiCommands]);
  match.rejectedAi += rejected.filter((c) => aiCommands.includes(c)).length;
  for (const c of match.controllers) c.observe(state.events, state.tick);
  match.checker?.check(state);
  recordUpgradeEvents(match.upgradeStats, state, config.tickRate);
  const ts = match.terrainStats;
  const chokepoints = terrain(state).chokepoints;
  for (const e of state.events) {
    if (e.type === 'battle-end' && e.outcome === 'captured') {
      match.captures += 1;
      if (chokepoints.has(state.planets.findIndex((p) => p.id === e.planetId))) ts.chokeCaptures += 1;
    } else if (e.type === 'launch' && e.owner !== 'neutral') {
      ts.sends[e.owner] += 1;
      ts.shipsSent[e.owner] += e.ships;
      if (e.space) {
        ts.spaceSends[e.owner] += 1;
        ts.spaceShipsSent[e.owner] += e.ships;
      }
    } else if (e.type === 'route-battle' && e.phase === 'start') {
      ts.routeBattles += 1;
    }
  }
  record(match);
  return rejected.filter((c) => outside.includes(c));
}
