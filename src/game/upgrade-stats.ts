import { capitalOf, isBuildable } from '../sim/upgrade';
import { findPlanet } from '../sim/state';
import type { BuildableType, Faction, GameState } from '../sim/types';

/** Counters for the type figures of REQ-N5.10. */
export interface UpgradeStats {
  /** Ships paid for builds. */
  spent: Record<Faction, number>;
  started: Record<Faction, number>;
  completed: Record<Faction, number>;
  aborted: Record<Faction, number>;
  /** Types chosen or changed to (at build start), and types taken by capture. */
  built: Record<Faction, Record<BuildableType, number>>;
  captured: Record<Faction, Record<BuildableType, number>>;
  changes: Record<Faction, number>;
  /** Tower hits by the faction's fortresses; losses of the faction at hostile fortresses (tower and siege). */
  towerHits: Record<Faction, number>;
  lostAtFortress: Record<Faction, number>;
  /** Capital level at minute 3 and 8 (null: no capital or the game was over). */
  capitalAt3: Record<Faction, number | null>;
  capitalAt8: Record<Faction, number | null>;
  /** Highest capital level reached. */
  capitalMax: Record<Faction, number>;
  relocated: Record<Faction, boolean>;
  capitalLost: Record<Faction, boolean>;
  reelections: Record<Faction, number>;
  /** Planets held, sampled per second; surcharge factor at each build start. */
  planets: Record<Faction, number[]>;
  escalations: Record<Faction, number[]>;
  /** Seconds with at least one own build running; fortress-seconds held (REQ-N6.08). */
  buildBusy: Record<Faction, number>;
  fortressSeconds: Record<Faction, number>;
  /** Preset neutral types (REQ-N5.09): planet id → seconds of the first capture, or null. */
  presets: Record<string, number | null>;
}

const zero = (): Record<Faction, number> => ({ player: 0, enemy: 0 });
const types = (): Record<BuildableType, number> => ({ shipyard: 0, fortress: 0, relay: 0 });
const MINUTE = 60;

export function createUpgradeStats(state: GameState): UpgradeStats {
  return {
    spent: zero(),
    started: zero(),
    completed: zero(),
    aborted: zero(),
    built: { player: types(), enemy: types() },
    captured: { player: types(), enemy: types() },
    changes: zero(),
    towerHits: zero(),
    lostAtFortress: zero(),
    capitalAt3: { player: null, enemy: null },
    capitalAt8: { player: null, enemy: null },
    capitalMax: zero(),
    relocated: { player: false, enemy: false },
    capitalLost: { player: false, enemy: false },
    reelections: zero(),
    planets: { player: [], enemy: [] },
    escalations: { player: [], enemy: [] },
    buildBusy: zero(),
    fortressSeconds: zero(),
    presets: Object.fromEntries(state.planets.filter((p) => p.owner === 'neutral' && p.type !== 'none').map((p) => [p.id, null])),
  };
}

/** Reads this tick's events. */
export function recordUpgradeEvents(us: UpgradeStats, state: GameState, tickRate: number): void {
  for (const e of state.events) {
    if (e.type === 'build-start' && e.owner !== 'neutral') {
      us.spent[e.owner] += e.cost;
      us.started[e.owner] += 1;
      us.escalations[e.owner].push(e.escalation);
      if (e.target) us.built[e.owner][e.target] += 1;
      if (e.kind === 'change') us.changes[e.owner] += 1;
      if (e.kind === 'relocate') {
        // With a capital standing this is the one relocation; without it a re-election.
        const capital = capitalOf(state, e.owner);
        if (capital && capital.id !== e.planetId) us.relocated[e.owner] = true;
        else us.reelections[e.owner] += 1;
      }
    } else if (e.type === 'build-end' && e.owner !== 'neutral') {
      us.completed[e.owner] += 1;
    } else if (e.type === 'build-abort' && e.owner !== 'neutral') {
      us.aborted[e.owner] += 1;
    } else if (e.type === 'type-capture') {
      if (e.to !== 'neutral' && isBuildable(e.planetType)) us.captured[e.to][e.planetType] += 1;
      if (e.capitalLost && e.from !== 'neutral') us.capitalLost[e.from] = true;
      if (e.planetId in us.presets && us.presets[e.planetId] === null) us.presets[e.planetId] = state.tick / tickRate;
    } else if (e.type === 'tower-hit') {
      if (e.owner !== 'neutral') us.towerHits[e.owner] += 1;
      if (e.victim !== 'neutral') us.lostAtFortress[e.victim] += 1;
    } else if (e.type === 'battle-loss') {
      if (findPlanet(state, e.planetId)?.type !== 'fortress') continue;
      for (const [owner, n] of Object.entries(e.attackers)) if (owner !== 'neutral') us.lostAtFortress[owner as Faction] += n ?? 0;
    }
  }
}

/** Per-second samples: planets held, and the capital level at minute 3 and 8. */
export function sampleLevels(us: UpgradeStats, state: GameState, tickRate: number): void {
  const seconds = state.tick / tickRate;
  for (const f of state.factions) {
    us.planets[f].push(state.planets.filter((p) => p.owner === f).length);
    if (state.planets.some((p) => p.owner === f && p.build)) us.buildBusy[f] += 1;
    us.fortressSeconds[f] += state.planets.filter((p) => p.owner === f && p.type === 'fortress').length;
    if (state.status !== 'playing') continue;
    const level = capitalOf(state, f)?.level ?? null;
    if (level !== null) us.capitalMax[f] = Math.max(us.capitalMax[f], level);
    if (seconds === 3 * MINUTE) us.capitalAt3[f] = level;
    if (seconds === 8 * MINUTE) us.capitalAt8[f] = level;
  }
}

const median = (xs: readonly number[]): number | null => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)];
};

/** Type figures of one game, per side A / B (REQ-N5.10). */
export interface UpgradeFigures {
  spentShare: [number, number];
  startedPerMinute: [number, number];
  completedPerMinute: [number, number];
  abortedPerMinute: [number, number];
  built: [Record<BuildableType, number>, Record<BuildableType, number>];
  captured: [Record<BuildableType, number>, Record<BuildableType, number>];
  changesPerMinute: [number, number];
  towerHitsPerMinute: [number, number];
  /** Tower hits per fortress and minute held (REQ-N6.08); null without a fortress. */
  hitsPerFortressMinute: [number | null, number | null];
  /** Share of game time with at least one own build running (REQ-N6.08). */
  buildBusyShare: [number, number];
  /** Share of the flight distance on boosted attack routes (R1, REQ-N6.08). */
  stagingShare: [number, number];
  /** Share of the side's own losses taken at hostile fortresses (tower hits and sieges there). */
  fortressLossShare: [number, number];
  /** Share of the flight distance on relay-boosted routes. */
  boostedShare: [number, number];
  capitalAt3: [number | null, number | null];
  capitalAt8: [number | null, number | null];
  capitalMax: [number, number];
  relocated: [boolean, boolean];
  capitalLost: [boolean, boolean];
  reelections: [number, number];
  planetsMedian: [number, number];
  planetsMax: [number, number];
  escalationMedian: [number | null, number | null];
  /** Share of the preset neutral types captured by anyone, and median seconds of their first capture. */
  presetCapturedShare: number | null;
  presetCaptureMedian: number | null;
}

export function upgradeFigures(us: UpgradeStats, state: GameState, a: Faction, b: Faction, seconds: number): UpgradeFigures {
  const minutes = seconds / 60 || 1;
  const pair = <T>(f: (x: Faction) => T): [T, T] => [f(a), f(b)];
  const ratio = (x: number, y: number) => (y > 0 ? x / y : 0);
  const presets = Object.values(us.presets);
  const captured = presets.filter((t): t is number => t !== null);
  return {
    spentShare: pair((x) => ratio(us.spent[x], state.produced[x])),
    startedPerMinute: pair((x) => us.started[x] / minutes),
    completedPerMinute: pair((x) => us.completed[x] / minutes),
    abortedPerMinute: pair((x) => us.aborted[x] / minutes),
    built: pair((x) => ({ ...us.built[x] })),
    captured: pair((x) => ({ ...us.captured[x] })),
    changesPerMinute: pair((x) => us.changes[x] / minutes),
    towerHitsPerMinute: pair((x) => us.towerHits[x] / minutes),
    hitsPerFortressMinute: pair((x) => (us.fortressSeconds[x] > 0 ? us.towerHits[x] / (us.fortressSeconds[x] / 60) : null)),
    buildBusyShare: pair((x) => ratio(us.buildBusy[x], us.planets[x].length)),
    stagingShare: pair((x) => ratio(state.flown[x].staging, state.flown[x].all)),
    fortressLossShare: pair((x) => ratio(us.lostAtFortress[x], state.lost[x])),
    boostedShare: pair((x) => ratio(state.flown[x].boosted, state.flown[x].all)),
    capitalAt3: pair((x) => us.capitalAt3[x]),
    capitalAt8: pair((x) => us.capitalAt8[x]),
    capitalMax: pair((x) => us.capitalMax[x]),
    relocated: pair((x) => us.relocated[x]),
    capitalLost: pair((x) => us.capitalLost[x]),
    reelections: pair((x) => us.reelections[x]),
    planetsMedian: pair((x) => median(us.planets[x]) ?? 0),
    planetsMax: pair((x) => Math.max(0, ...us.planets[x])),
    escalationMedian: pair((x) => median(us.escalations[x])),
    presetCapturedShare: presets.length ? captured.length / presets.length : null,
    presetCaptureMedian: median(captured),
  };
}

/** Series summary of the type figures, per side A / B. */
export interface UpgradeSummary {
  spentShare: [number, number];
  startedPerMinute: [number, number];
  completedPerMinute: [number, number];
  abortedPerMinute: [number, number];
  /** Share of each type among the types built (chosen or changed to), and among those captured. */
  builtShare: [Record<BuildableType, number>, Record<BuildableType, number>];
  builtCount: [number, number];
  capturedShare: [Record<BuildableType, number>, Record<BuildableType, number>];
  changesPerMinute: [number, number];
  towerHitsPerMinute: [number, number];
  hitsPerFortressMinute: [number | null, number | null];
  buildBusyShare: [number, number];
  stagingShare: [number, number];
  fortressLossShare: [number, number];
  boostedShare: [number, number];
  /** Median capital level at minute 3 and 8 over games that reached that minute. */
  capitalAt3Median: [number | null, number | null];
  capitalAt8Median: [number | null, number | null];
  /** Median of the highest capital level per game. */
  capitalMaxMedian: [number | null, number | null];
  relocatedShare: [number, number];
  capitalLostShare: [number, number];
  reelectionsMean: [number, number];
  planetsMedian: [number | null, number | null];
  planetsMax: [number, number];
  escalationMedian: [number | null, number | null];
  presetCapturedShare: number | null;
  presetCaptureMedian: number | null;
}

export function summarizeUpgrade(games: readonly { upgrade: UpgradeFigures }[]): UpgradeSummary {
  const n = games.length || 1;
  const u = games.map((g) => g.upgrade);
  const mean = (f: (g: UpgradeFigures) => number) => u.reduce((s, g) => s + f(g), 0) / n;
  const side = (f: (g: UpgradeFigures, i: 0 | 1) => number): [number, number] => [mean((g) => f(g, 0)), mean((g) => f(g, 1))];
  const sideMedian = (f: (g: UpgradeFigures, i: 0 | 1) => number | null): [number | null, number | null] => [
    median(u.map((g) => f(g, 0)).filter((x): x is number => x !== null)),
    median(u.map((g) => f(g, 1)).filter((x): x is number => x !== null)),
  ];
  const shares = (pick: (g: UpgradeFigures) => [Record<BuildableType, number>, Record<BuildableType, number>], i: 0 | 1) => {
    const sum = types();
    for (const g of u) for (const t of Object.keys(sum) as BuildableType[]) sum[t] += pick(g)[i][t];
    const total = sum.shipyard + sum.fortress + sum.relay;
    return { shares: Object.fromEntries((Object.keys(sum) as BuildableType[]).map((t) => [t, total ? sum[t] / total : 0])) as Record<BuildableType, number>, total };
  };
  const built = [shares((g) => g.built, 0), shares((g) => g.built, 1)];
  const presetShares = u.map((g) => g.presetCapturedShare).filter((x): x is number => x !== null);
  return {
    spentShare: side((g, i) => g.spentShare[i]),
    startedPerMinute: side((g, i) => g.startedPerMinute[i]),
    completedPerMinute: side((g, i) => g.completedPerMinute[i]),
    abortedPerMinute: side((g, i) => g.abortedPerMinute[i]),
    builtShare: [built[0].shares, built[1].shares],
    builtCount: [built[0].total / n, built[1].total / n],
    capturedShare: [shares((g) => g.captured, 0).shares, shares((g) => g.captured, 1).shares],
    changesPerMinute: side((g, i) => g.changesPerMinute[i]),
    towerHitsPerMinute: side((g, i) => g.towerHitsPerMinute[i]),
    hitsPerFortressMinute: sideMedian((g, i) => g.hitsPerFortressMinute[i]),
    buildBusyShare: side((g, i) => g.buildBusyShare[i]),
    stagingShare: side((g, i) => g.stagingShare[i]),
    fortressLossShare: side((g, i) => g.fortressLossShare[i]),
    boostedShare: side((g, i) => g.boostedShare[i]),
    capitalAt3Median: sideMedian((g, i) => g.capitalAt3[i]),
    capitalAt8Median: sideMedian((g, i) => g.capitalAt8[i]),
    capitalMaxMedian: sideMedian((g, i) => g.capitalMax[i]),
    relocatedShare: side((g, i) => (g.relocated[i] ? 1 : 0)),
    capitalLostShare: side((g, i) => (g.capitalLost[i] ? 1 : 0)),
    reelectionsMean: side((g, i) => g.reelections[i]),
    planetsMedian: sideMedian((g, i) => g.planetsMedian[i]),
    planetsMax: side((g, i) => g.planetsMax[i]),
    escalationMedian: sideMedian((g, i) => g.escalationMedian[i]),
    presetCapturedShare: presetShares.length ? presetShares.reduce((s, x) => s + x, 0) / presetShares.length : null,
    presetCaptureMedian: median(u.map((g) => g.presetCaptureMedian).filter((x): x is number => x !== null)),
  };
}
