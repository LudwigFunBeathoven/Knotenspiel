import { hostileBorder } from '../ai/situation';
import { findPlanet } from '../sim/state';
import type { Faction, GameState } from '../sim/types';

/** Counters for the upgrade figures of REQ-N4.06. */
export interface UpgradeStats {
  /** Ships paid for upgrades and capitals. */
  spent: Record<Faction, number>;
  started: Record<Faction, number>;
  completed: Record<Faction, number>;
  /** Finished levels (not the capital). */
  levelsBuilt: Record<Faction, number>;
  aborted: Record<Faction, number>;
  /** Sum and count of per-second samples of the mean upgrade level of own planets. */
  levelSum: Record<Faction, number>;
  levelSamples: Record<Faction, number>;
  /** Capital: game seconds when it took effect, planet facts at that moment, and whether it was lost. */
  capital: Record<Faction, { at: number; onStart: boolean; size: number; atBorder: boolean } | null>;
  capitalLost: Record<Faction, boolean>;
  /** Faction whose capital was finished first, if any. */
  firstCapital: Faction | null;
  levelsLost: number;
  levelsTaken: number;
  /** Start planet per faction. */
  startPlanet: Record<Faction, string>;
}

const zero = (): Record<Faction, number> => ({ player: 0, enemy: 0 });

export function createUpgradeStats(state: GameState): UpgradeStats {
  const start = (f: Faction) => state.planets.find((p) => p.owner === f)?.id ?? '';
  return {
    spent: zero(),
    started: zero(),
    completed: zero(),
    levelsBuilt: zero(),
    aborted: zero(),
    levelSum: zero(),
    levelSamples: zero(),
    capital: { player: null, enemy: null },
    capitalLost: { player: false, enemy: false },
    firstCapital: null,
    levelsLost: 0,
    levelsTaken: 0,
    startPlanet: { player: start('player'), enemy: start('enemy') },
  };
}

/** Reads this tick's events. */
export function recordUpgradeEvents(us: UpgradeStats, state: GameState, tickRate: number): void {
  for (const e of state.events) {
    if (e.type === 'build-start' && e.owner !== 'neutral') {
      us.spent[e.owner] += e.cost;
      us.started[e.owner] += 1;
    } else if (e.type === 'build-end' && e.owner !== 'neutral') {
      us.completed[e.owner] += 1;
      if (e.kind === 'level') us.levelsBuilt[e.owner] += 1;
      if (e.kind === 'capital' && !us.capital[e.owner]) {
        const planet = findPlanet(state, e.planetId)!;
        us.capital[e.owner] = {
          at: state.tick / tickRate,
          onStart: e.planetId === us.startPlanet[e.owner],
          size: planet.size,
          atBorder: hostileBorder(state, e.owner).has(e.planetId),
        };
        us.firstCapital ??= e.owner;
      }
    } else if (e.type === 'build-abort' && e.owner !== 'neutral') {
      us.aborted[e.owner] += 1;
    } else if (e.type === 'level-capture') {
      us.levelsLost += e.lost;
      us.levelsTaken += e.taken;
      if (e.capitalLost && e.from !== 'neutral') us.capitalLost[e.from] = true;
    }
  }
}

/** Per-second sample of the mean upgrade level of own planets. */
export function sampleLevels(us: UpgradeStats, state: GameState): void {
  for (const f of state.factions) {
    const own = state.planets.filter((p) => p.owner === f);
    if (own.length === 0) continue;
    us.levelSum[f] += own.reduce((s, p) => s + p.level, 0) / own.length;
    us.levelSamples[f] += 1;
  }
}

/** Upgrade figures of one game, per side A / B (REQ-N4.06). */
export interface UpgradeFigures {
  /** Share of produced ships paid into upgrades and capital. */
  spentShare: [number, number];
  startedPerMinute: [number, number];
  completedPerMinute: [number, number];
  abortedPerMinute: [number, number];
  meanLevel: [number, number];
  levelsBuilt: [number, number];
  /** Game seconds of the capital, null without one. */
  capitalAt: [number | null, number | null];
  capitalOnStart: [boolean | null, boolean | null];
  capitalSize: [number | null, number | null];
  capitalAtBorder: [boolean | null, boolean | null];
  capitalLost: [boolean, boolean];
  levelsLostPerMinute: number;
  levelsTakenPerMinute: number;
  /** Side whose capital was finished first. */
  firstCapital: 'a' | 'b' | null;
}

export function upgradeFigures(us: UpgradeStats, state: GameState, a: Faction, b: Faction, seconds: number): UpgradeFigures {
  const minutes = seconds / 60 || 1;
  const pair = <T>(f: (x: Faction) => T): [T, T] => [f(a), f(b)];
  const ratio = (x: number, y: number) => (y > 0 ? x / y : 0);
  return {
    spentShare: pair((x) => ratio(us.spent[x], state.produced[x])),
    startedPerMinute: pair((x) => us.started[x] / minutes),
    completedPerMinute: pair((x) => us.completed[x] / minutes),
    abortedPerMinute: pair((x) => us.aborted[x] / minutes),
    meanLevel: pair((x) => ratio(us.levelSum[x], us.levelSamples[x])),
    levelsBuilt: pair((x) => us.levelsBuilt[x]),
    capitalAt: pair((x) => us.capital[x]?.at ?? null),
    capitalOnStart: pair((x) => us.capital[x]?.onStart ?? null),
    capitalSize: pair((x) => us.capital[x]?.size ?? null),
    capitalAtBorder: pair((x) => us.capital[x]?.atBorder ?? null),
    capitalLost: pair((x) => us.capitalLost[x]),
    levelsLostPerMinute: us.levelsLost / minutes,
    levelsTakenPerMinute: us.levelsTaken / minutes,
    firstCapital: us.firstCapital === null ? null : us.firstCapital === a ? 'a' : 'b',
  };
}

/** Series summary of the upgrade figures, per side A / B. */
export interface UpgradeSummary {
  spentShare: [number, number];
  startedPerMinute: [number, number];
  completedPerMinute: [number, number];
  abortedPerMinute: [number, number];
  meanLevel: [number, number];
  /** Median of finished levels per game (REQ-N4.10). */
  levelsBuiltMedian: [number, number];
  /** Share of games with a capital, median time, share on the start planet, mean size, share at the hostile border, share lost. */
  capitalShare: [number, number];
  capitalMedianAt: [number | null, number | null];
  capitalOnStartShare: [number, number];
  capitalMeanSize: [number, number];
  capitalAtBorderShare: [number, number];
  capitalLostShare: [number, number];
  levelsLostPerMinute: number;
  levelsTakenPerMinute: number;
  /** Win rate of the side that finished a capital first (games with a first capital only). */
  firstCapitalWinRate: number | null;
}

export function summarizeUpgrade(games: readonly { upgrade: UpgradeFigures; winner: 'a' | 'b' | null }[]): UpgradeSummary {
  const n = games.length || 1;
  const mean = (f: (g: UpgradeFigures) => number) => games.reduce((s, g) => s + f(g.upgrade), 0) / n;
  const side = (f: (g: UpgradeFigures, i: 0 | 1) => number): [number, number] => [mean((g) => f(g, 0)), mean((g) => f(g, 1))];
  const withCapital = (i: 0 | 1) => games.filter((g) => g.upgrade.capitalAt[i] !== null).map((g) => g.upgrade);
  const shareOf = (i: 0 | 1, f: (g: UpgradeFigures) => boolean) => {
    const list = withCapital(i);
    return list.length ? list.filter(f).length / list.length : 0;
  };
  const median = (i: 0 | 1) => {
    const t = withCapital(i).map((g) => g.capitalAt[i] as number).sort((x, y) => x - y);
    return t.length ? t[Math.floor((t.length - 1) / 2)] : null;
  };
  const first = games.filter((g) => g.upgrade.firstCapital !== null);
  return {
    spentShare: side((g, i) => g.spentShare[i]),
    startedPerMinute: side((g, i) => g.startedPerMinute[i]),
    completedPerMinute: side((g, i) => g.completedPerMinute[i]),
    abortedPerMinute: side((g, i) => g.abortedPerMinute[i]),
    meanLevel: side((g, i) => g.meanLevel[i]),
    levelsBuiltMedian: [0, 1].map((i) => {
      const t = games.map((g) => g.upgrade.levelsBuilt[i]).sort((x, y) => x - y);
      return t.length ? t[Math.floor((t.length - 1) / 2)] : 0;
    }) as [number, number],
    capitalShare: [withCapital(0).length / n, withCapital(1).length / n],
    capitalMedianAt: [median(0), median(1)],
    capitalOnStartShare: [shareOf(0, (g) => g.capitalOnStart[0] === true), shareOf(1, (g) => g.capitalOnStart[1] === true)],
    capitalMeanSize: [0, 1].map((i) => {
      const list = withCapital(i as 0 | 1);
      return list.length ? list.reduce((s, g) => s + (g.capitalSize[i] as number), 0) / list.length : 0;
    }) as [number, number],
    capitalAtBorderShare: [shareOf(0, (g) => g.capitalAtBorder[0] === true), shareOf(1, (g) => g.capitalAtBorder[1] === true)],
    capitalLostShare: [shareOf(0, (g) => g.capitalLost[0]), shareOf(1, (g) => g.capitalLost[1])],
    levelsLostPerMinute: mean((g) => g.levelsLostPerMinute),
    levelsTakenPerMinute: mean((g) => g.levelsTakenPerMinute),
    firstCapitalWinRate: first.length ? first.filter((g) => g.winner === g.upgrade.firstCapital).length / first.length : null,
  };
}
