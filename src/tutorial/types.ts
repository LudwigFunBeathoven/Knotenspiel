import type { BuildableType, PlanetType } from '../sim/types';

/** Missions of the tutorial (REQ-N7.04). */
export type MissionId = 1 | 2 | 3 | 4;
export const MISSION_IDS: readonly MissionId[] = [1, 2, 3, 4];

/** Gestures the tutorial shows once with a translucent hand (REQ-N7.05, principle 4). */
export type Demo = 'send' | 'box' | 'menu';

/**
 * When a step counts as done (REQ-N7.05, principle 6): declarative conditions on what happened so far.
 * They read only facts gathered from `state.events`, accepted commands, input events and the public
 * state, so a step done early or another way is done as well.
 */
export type Condition =
  | { kind: 'sent' }
  | { kind: 'sent-share'; min: number }
  | { kind: 'sent-multi'; min: number }
  | { kind: 'captured'; from?: 'neutral' | 'enemy'; planet?: string; minHops?: number }
  | { kind: 'enemy-capital-taken' }
  | { kind: 'enemy-out' }
  | { kind: 'menu-opened'; planet?: 'capital' }
  | { kind: 'capital-level'; level: number }
  | { kind: 'relocated' }
  | { kind: 'wave'; index: number }
  | { kind: 'built'; type: BuildableType; level?: number; planet?: string }
  | { kind: 'tower-hits'; min: number }
  | { kind: 'relay-flight' }
  | { kind: 'all'; of: Condition[] };

/** Where a step points: a planet (by id, or the player's capital) or nothing. */
export type Target = { planet: string } | { capital: true } | null;

export interface StepDef {
  id: string;
  /** One line, at most 70 characters; `{name}` placeholders are filled from the configuration. */
  text: string;
  done: Condition;
  target?: Target;
  demo?: Demo;
}

/** A wave of the mission script (REQ-N7.07): from enemy planets to a target, as a share of their ships. */
export interface WaveDef {
  /** Starts once this condition holds … */
  when?: Condition;
  /** Seconds between the condition holding and the launch (time to rebuild after a build). */
  delay?: number;
  /** … or at this second at the latest (alone: at this second). */
  at?: number;
  /** Sources sending together; several sources make several groups (REQ-N7.08, step 4). */
  from: string[];
  to: string;
  share: number;
}

/** Functions a mission has not introduced yet (REQ-N7.05, principle 5). */
export interface Locks {
  /** No build menu at all. */
  menu?: boolean;
  /** Build menu with these actions only. */
  actions?: readonly ('type' | 'level' | 'change' | 'capital-level' | 'relocate' | 'open-change')[];
}

export interface MissionDef {
  id: MissionId;
  name: string;
  /** One sentence for the mission selection. */
  summary: string;
  /** Shown permanently in the top bar (REQ-N7.05, principle 7). */
  goal: string;
  /** One sentence on what was learnt, for the end screen (REQ-N7.10). */
  learnt: string;
  /** Target duration in minutes (for the measurement and the playtest). */
  minutes: number;
  /**
   * Further planets owned at the start (maps allow one start planet per side). Applied after loading,
   * without type: only the start planet is a capital.
   */
  owners?: Record<string, 'player' | 'enemy'>;
  /** Hand-built map (JSON, checked by parseMap) or a generated map. */
  map: { json: unknown } | { size: 'm'; seed: number };
  /** Opponent: passive with or without production (missions 1–3, with the script) or an AI level. */
  enemy: { passive: true; produces: boolean } | { ai: 'easy' };
  steps: readonly StepDef[];
  waves: readonly WaveDef[];
  locks: Locks;
  /** The mission is won when this holds (missions 1–3: the last step). */
  win: Condition;
  /** Mission 4 has the advisor instead of steps (REQ-N7.09). */
  advisor?: boolean;
}

/** Types of planets the tutorial counts as built (shared with the facts). */
export type BuiltType = Exclude<PlanetType, 'none'>;
