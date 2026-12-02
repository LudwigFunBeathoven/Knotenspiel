import type { GameConfig } from '../config';
import { MissionScript } from '../game/mission-script';
import { createMatch, type Match } from '../game/match';
import { generateMap } from '../gen/generate';
import { parseMap } from '../sim/map';
import type { Command, GameState } from '../sim/types';
import { capitalOf } from '../sim/upgrade';
import { Advisor, type AdvisorHint } from './advisor';
import { Facts, type InputEvent } from './facts';
import { StepMachine } from './steps';
import type { Demo, Locks, MissionDef } from './types';

/** What the screen shows of a mission right now (DOM-free, REQ-N7.05). */
export interface MissionView {
  goal: string;
  /** Current step line (missions 1–3), or null. */
  line: string | null;
  /** Planet to highlight, or null. */
  target: string | null;
  /** Gesture to show with the hand before the line, or null. */
  demo: Demo | null;
  hint: AdvisorHint | null;
  locks: Locks;
}

export type MissionResult = 'won' | 'lost' | null;

/** Fills `{name}` placeholders with values from the configuration (REQ-N7, section 2). */
export function fillText(text: string, config: GameConfig, vars: Record<string, string> = {}): string {
  const f = config.types.fortress;
  const values: Record<string, string> = {
    towerTargets: String(f.towerTargets[f.towerTargets.length - 1]),
    slowFactor: String(config.upgrade.slowFactor),
    ...vars,
  };
  return text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
}

/** The configuration a mission runs with: missions 1–3 may switch off the enemy's production. */
export function missionConfig(def: MissionDef, config: GameConfig): GameConfig {
  return 'passive' in def.enemy && !def.enemy.produces ? { ...config, enemyProduces: false } : config;
}

/** A new match for a mission: its map, its opponent and its configuration. */
export function createMissionMatch(def: MissionDef, config: GameConfig): Match {
  const cfg = missionConfig(def, config);
  const map = 'json' in def.map ? parseMap(def.map.json, cfg) : generateMap(def.map.size, def.map.seed, cfg);
  const controllers = 'ai' in def.enemy ? { enemy: def.enemy.ai } : {};
  const match = createMatch(map, cfg, controllers, 'seed' in def.map ? def.map.seed : def.id);
  for (const [id, owner] of Object.entries(def.owners ?? {})) {
    const p = match.state.planets.find((q) => q.id === id);
    if (p) p.owner = owner;
  }
  // Owners changed outside the simulation: the relay network follows the version.
  match.state.version += 1;
  return match;
}

/**
 * One run of a mission (REQ-N7.11): facts, step machine, script and advisor around a match. It reads
 * the state and its events and returns the script's commands; it never changes the state itself.
 */
export class MissionRun {
  readonly facts: Facts;
  readonly steps: StepMachine;
  private readonly script: MissionScript;
  readonly advisor: Advisor | null;

  constructor(
    readonly def: MissionDef,
    private readonly config: GameConfig,
    state: GameState,
  ) {
    this.facts = new Facts(state);
    this.steps = new StepMachine(def.steps);
    this.script = new MissionScript(def.waves, config.tickRate);
    this.advisor = def.advisor ? new Advisor(config) : null;
    this.steps.update(this.facts, state);
  }

  /** Commands of the mission script for the coming tick (enemy sends). */
  scriptCommands(state: GameState): Command[] {
    return this.script.tick(state, (c) => this.facts.holds(c, state), (i) => this.facts.waves.add(i));
  }

  /** After a tick: the player's accepted commands and the state with its events. */
  afterTick(state: GameState, accepted: readonly Command[]): void {
    this.facts.onCommands(accepted);
    this.facts.onTick(state);
    this.steps.update(this.facts, state);
    this.advisor?.update(state);
  }

  onInput(e: InputEvent, state: GameState): void {
    this.facts.onInput(e);
    this.steps.update(this.facts, state);
  }

  result(state: GameState): MissionResult {
    if (this.facts.holds(this.def.win, state)) return 'won';
    if (!state.planets.some((p) => p.owner === 'player') || (state.status !== 'playing' && state.winner !== 'player')) return 'lost';
    return null;
  }

  view(state: GameState): MissionView {
    const step = this.steps.current();
    let target: string | null = null;
    if (step?.target && 'planet' in step.target) target = step.target.planet;
    else if (step?.target && 'capital' in step.target) target = capitalOf(state, 'player')?.id ?? null;
    let line = step ? fillText(step.text, this.config) : null;
    // Losing the capital: the re-election line (REQ-N7.07).
    if (this.def.id === 2 && !capitalOf(state, 'player') && state.planets.some((p) => p.owner === 'player')) line = 'Wähle einen neuen Hauptplaneten. Er kostet doppelt.';
    const hint = this.advisor?.current() ?? null;
    return { goal: this.def.goal, line, target: hint?.planetId ?? target, demo: step?.demo ?? null, hint, locks: this.def.locks };
  }

  /** Measurement log (REQ-N7.13): per step seconds to done, sends and clicks in between. */
  log(state: GameState, restarts: number, aborts = 0): string {
    const s = (t: number) => (t / this.config.tickRate).toFixed(1);
    const rows = this.steps.records.map((r) => `${r.id}\t${r.doneTick === null ? 'offen' : `${s(r.doneTick - r.startTick)} s`}\t${r.sends} Sendungen\t${r.clicks} Klicks`);
    return [`Mission ${this.def.id} · ${this.def.name} · ${s(state.tick)} s · Neustarts ${restarts} · Abbrüche ${aborts}`, ...rows].join('\n');
  }
}
