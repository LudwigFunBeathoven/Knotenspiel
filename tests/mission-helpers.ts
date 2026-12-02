import { defaultConfig, type GameConfig } from '../src/config';
import { MISSIONS } from '../src/data/missions';
import { stepMatch, type Match } from '../src/game/match';
import { findPlanet } from '../src/sim/state';
import type { BuildKind, BuildableType, Command, GameState } from '../src/sim/types';
import { upgradeError } from '../src/sim/upgrade';
import type { InputEvent } from '../src/tutorial/facts';
import { createMissionMatch, MissionRun, type MissionResult } from '../src/tutorial/mission';
import type { MissionId } from '../src/tutorial/types';

/**
 * One action of a model solution: waits until it can act (returns commands or input events), then the
 * next action follows. `null` = keep waiting.
 */
export type Action = (state: GameState) => { commands?: Command[]; input?: InputEvent[] } | null;

export interface Played {
  match: Match;
  run: MissionRun;
  result: MissionResult;
  seconds: number;
  /** Index of the action the solution got stuck at, or null when all ran. */
  stuckAt: number | null;
}

/** Plays a mission like the browser does (script, steps, facts), with the actions as the player. */
export function playMission(id: MissionId, actions: readonly Action[], maxSeconds = 900, config: GameConfig = defaultConfig): Played {
  const def = MISSIONS[id];
  const match = createMissionMatch(def, config);
  const run = new MissionRun(def, config, match.state);
  let next = 0;
  let result: MissionResult = null;
  while (match.state.tick < maxSeconds * config.tickRate && result === null) {
    const state = match.state;
    let player: Command[] = [];
    if (next < actions.length) {
      const out = actions[next](state);
      if (out) {
        player = out.commands ?? [];
        for (const e of out.input ?? []) run.onInput(e, state);
        next += 1;
      }
    }
    const rejected = stepMatch(match, [...player, ...run.scriptCommands(state)]);
    run.afterTick(match.state, player.filter((c) => !rejected.includes(c)));
    result = run.result(match.state);
  }
  return { match, run, result, seconds: match.state.tick / config.tickRate, stuckAt: next < actions.length ? next : null };
}

const ships = (state: GameState, id: string) => findPlanet(state, id)?.ships ?? 0;
const owns = (state: GameState, id: string) => findPlanet(state, id)?.owner === 'player';

/** Send once the sources together hold at least `min` ships (and are own). */
export const sendWhen = (sources: string[], target: string, share: number, min = 0): Action => (state) =>
  sources.every((s) => owns(state, s)) && sources.reduce((n, s) => n + ships(state, s), 0) >= min
    ? { commands: [{ type: 'send', owner: 'player', sources, target, share }] }
    : null;

/** Wait until a condition on the state holds. */
export const waitFor = (test: (state: GameState) => boolean): Action => (state) => (test(state) ? {} : null);

/** Order a build once it is valid (enough ships, no build running). */
export const buildWhen = (planet: string, kind: BuildKind, target?: BuildableType): Action => (state) =>
  upgradeError(state, defaultConfig, 'player', planet, kind, target) === null
    ? { commands: [{ type: 'upgrade', owner: 'player', planet, kind, ...(target ? { target } : {}) }] }
    : null;

export const input = (e: InputEvent): Action => () => ({ input: [e] });

export { owns, ships };
