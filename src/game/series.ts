import type { GameConfig, MapSize } from '../config';
import { deriveSeed } from '../sim/rng';
import type { BuildableType, Faction } from '../sim/types';
import { playHeadless } from './headless';
import type { Controller, Match } from './match';
import { decisionPoint, leadChanges, quantile, smoothedLead } from './metrics';
import { summarizeUpgrade, upgradeFigures, type UpgradeFigures, type UpgradeSummary } from './upgrade-stats';

export interface SeriesSetup {
  size: MapSize;
  /** The two controllers of the pairing; they swap start positions every game. */
  a: Controller;
  b: Controller;
  runs: number;
  seed: number;
  maxMinutes: number;
  /** Sides whose AI does not upgrade (REQ-N4.14). */
  noUpgrade?: readonly ('a' | 'b')[];
  /** Sides whose AI builds only these types (REQ-N5.16, `--types-only shipyard b`). */
  typesOnly?: { sides: readonly ('a' | 'b')[]; types: readonly BuildableType[] };
  /** Tall profile (REQ-N5.19, `--profile tall`): sides that conquer only up to `planets` own planets. */
  tall?: { sides: readonly ('a' | 'b')[]; planets: number };
}

export interface GameRecord {
  seed: number;
  /** Seat of controller a (player = first start position). */
  seatA: Faction;
  winner: 'a' | 'b' | null;
  seconds: number;
  timedOut: boolean;
  capturesPerMinute: number;
  leadChanges: number;
  /** Share of the game after which the winner led for good (null without winner). */
  decisionPoint: number | null;
  rejected: number;
  /** Terrain figures (REQ-N3.11); A/B per controller. */
  spaceSendShare: [number, number];
  spaceShipShare: [number, number];
  frontShare: [number, number];
  wastedShare: [number, number];
  routeBattlesPerMinute: number;
  chokeCapturesPerMinute: number;
  upgrade: UpgradeFigures;
}

export interface SeriesSummary {
  setup: SeriesSetup;
  games: number;
  winRateA: number;
  winRateB: number;
  draws: number;
  /** Win rate of whoever started on the first start position (player seat). */
  winRateSeatPlayer: number;
  medianMinutes: number;
  p90Minutes: number;
  overLimitShare: number;
  capturesPerMinute: number;
  leadChangesMean: number;
  decisionPointMedian: number;
  rejected: number;
  spaceSendShare: [number, number];
  spaceShipShare: [number, number];
  frontShare: [number, number];
  wastedShare: [number, number];
  routeBattlesPerMinute: number;
  chokeCapturesPerMinute: number;
  upgrade: UpgradeSummary;
}

/** Smoothing window of the lead in seconds (REQ-N2.08). */
const LEAD_WINDOW = 10;

export function playGame(setup: SeriesSetup, index: number, config: GameConfig): GameRecord {
  const seed = deriveSeed(setup.seed, index);
  const seatA: Faction = index % 2 === 0 ? 'player' : 'enemy';
  const seatB: Faction = seatA === 'player' ? 'enemy' : 'player';
  const controllers = { [seatA]: setup.a, [seatB]: setup.b } as Record<Faction, Controller>;
  const noUpgrade = (setup.noUpgrade ?? []).map((side) => (side === 'a' ? seatA : seatB));
  const typesOnly = Object.fromEntries((setup.typesOnly?.sides ?? []).map((side) => [side === 'a' ? seatA : seatB, setup.typesOnly!.types]));
  const maxPlanets = Object.fromEntries((setup.tall?.sides ?? []).map((side) => [side === 'a' ? seatA : seatB, setup.tall!.planets]));
  const r = playHeadless({ size: setup.size, seed, controllers, maxMinutes: setup.maxMinutes, noUpgrade, typesOnly, maxPlanets }, config);
  const winner = r.winner === null ? null : r.winner === seatA ? 'a' : 'b';
  const lead = r.winner ? smoothedLead(r.match.history, r.winner, r.winner === 'player' ? 'enemy' : 'player', LEAD_WINDOW) : [];
  return {
    seed,
    seatA,
    winner,
    seconds: r.seconds,
    timedOut: r.timedOut,
    capturesPerMinute: r.seconds > 0 ? r.match.captures / (r.seconds / 60) : 0,
    leadChanges: leadChanges(smoothedLead(r.match.history, 'player', 'enemy', LEAD_WINDOW)),
    decisionPoint: r.winner ? decisionPoint(lead) : null,
    rejected: r.match.rejectedAi,
    ...terrainFigures(r.match, seatA, seatB, r.seconds),
    upgrade: upgradeFigures(r.match.upgradeStats, r.match.state, seatA, seatB, r.seconds),
  };
}

const ratio = (a: number, b: number) => (b > 0 ? a / b : 0);

function terrainFigures(match: Match, seatA: Faction, seatB: Faction, seconds: number) {
  const ts = match.terrainStats;
  const { state } = match;
  const pair = (f: (x: Faction) => number): [number, number] => [f(seatA), f(seatB)];
  const minutes = seconds / 60 || 1;
  return {
    spaceSendShare: pair((x) => ratio(ts.spaceSends[x], ts.sends[x])),
    spaceShipShare: pair((x) => ratio(ts.spaceShipsSent[x], ts.shipsSent[x])),
    frontShare: pair((x) => ratio(ts.frontShareSum[x], ts.frontShareSamples[x])),
    wastedShare: pair((x) => ratio(state.wasted[x], state.wasted[x] + state.produced[x])),
    routeBattlesPerMinute: ts.routeBattles / minutes,
    chokeCapturesPerMinute: ts.chokeCaptures / minutes,
  };
}

function meanPair(games: readonly GameRecord[], pick: (g: GameRecord) => [number, number]): [number, number] {
  const n = games.length || 1;
  return [games.reduce((s, g) => s + pick(g)[0], 0) / n, games.reduce((s, g) => s + pick(g)[1], 0) / n];
}

export function summarize(setup: SeriesSetup, games: readonly GameRecord[]): SeriesSummary {
  const n = games.length || 1;
  const minutes = games.map((g) => g.seconds / 60);
  const seatPlayerWins = games.filter((g) => g.winner !== null && (g.winner === 'a') === (g.seatA === 'player')).length;
  const decided = games.filter((g) => g.decisionPoint !== null).map((g) => g.decisionPoint as number);
  return {
    setup,
    games: games.length,
    winRateA: games.filter((g) => g.winner === 'a').length / n,
    winRateB: games.filter((g) => g.winner === 'b').length / n,
    draws: games.filter((g) => g.winner === null).length,
    winRateSeatPlayer: seatPlayerWins / n,
    medianMinutes: quantile(minutes, 0.5),
    p90Minutes: quantile(minutes, 0.9),
    overLimitShare: games.filter((g) => g.timedOut).length / n,
    capturesPerMinute: games.reduce((s, g) => s + g.capturesPerMinute, 0) / n,
    leadChangesMean: games.reduce((s, g) => s + g.leadChanges, 0) / n,
    decisionPointMedian: quantile(decided, 0.5),
    rejected: games.reduce((s, g) => s + g.rejected, 0),
    spaceSendShare: meanPair(games, (g) => g.spaceSendShare),
    spaceShipShare: meanPair(games, (g) => g.spaceShipShare),
    frontShare: meanPair(games, (g) => g.frontShare),
    wastedShare: meanPair(games, (g) => g.wastedShare),
    routeBattlesPerMinute: games.reduce((s, g) => s + g.routeBattlesPerMinute, 0) / n,
    chokeCapturesPerMinute: games.reduce((s, g) => s + g.chokeCapturesPerMinute, 0) / n,
    upgrade: summarizeUpgrade(games),
  };
}

export function runSeries(setup: SeriesSetup, config: GameConfig): { summary: SeriesSummary; games: GameRecord[] } {
  const games = Array.from({ length: setup.runs }, (_, i) => playGame(setup, i, config));
  return { summary: summarize(setup, games), games };
}
