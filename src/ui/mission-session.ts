import type { GameConfig } from '../config';
import { MISSIONS } from '../data/missions';
import type { Match } from '../game/match';
import { DEMO_MS, type DemoAnimation } from '../render/tutorial';
import { findPlanet } from '../sim/state';
import type { Command, GameState } from '../sim/types';
import { capitalOf } from '../sim/upgrade';
import type { InputEvent } from '../tutorial/facts';
import { createMissionMatch, fillText, MissionRun, type MissionResult } from '../tutorial/mission';
import { shownDemos } from '../tutorial/steps';
import type { Demo, Locks, MissionId } from '../tutorial/types';

/** Seconds a planet named by an advisor hint stays highlighted after a click on the hint. */
const HINT_HIGHLIGHT_MS = 3000;
/** Seconds the one-time line on the type change stays (REQ-N7.08). */
const CHANGE_LINE_MS = 8000;
/** The type-change line is shown once per page session. */
let changeLineShown = false;

/**
 * One tutorial mission in the browser (REQ-N7.04 to N7.10): the match, the mission run, the hand
 * demonstration and what the screen shows. Real time is used only for the presentation (demo,
 * highlight), never for the steps (REQ-N7.05, principle 6).
 */
export class MissionSession {
  readonly match: Match;
  readonly run: MissionRun;
  private demo: DemoAnimation | null = null;
  private highlight: { planetId: string; untilMs: number } | null = null;
  private outcome: MissionResult = null;
  private changeLineUntil = 0;

  constructor(
    readonly id: MissionId,
    private readonly config: GameConfig,
    readonly restarts: number,
  ) {
    const def = MISSIONS[id];
    this.match = createMissionMatch(def, config);
    this.run = new MissionRun(def, config, this.match.state);
  }

  get locks(): Locks {
    return MISSIONS[this.id].locks;
  }

  /** Outside commands of the next tick: the player's plus the script's. */
  commands(player: readonly Command[]): Command[] {
    return [...player, ...this.run.scriptCommands(this.match.state)];
  }

  /** After a tick: the player's commands that were not rejected. Returns the result once it is decided. */
  afterTick(player: readonly Command[], rejected: readonly Command[]): MissionResult {
    if (this.outcome) return this.outcome;
    this.run.afterTick(this.match.state, player.filter((c) => !rejected.includes(c)));
    this.outcome = this.run.result(this.match.state);
    return this.outcome;
  }

  onInput(e: InputEvent): void {
    this.run.onInput(e, this.match.state);
  }

  /** The pointer rests on a menu button; in mission 3 the first rest on "Typ wechseln" explains it once. */
  hovered(action: string | null, nowMs: number): void {
    if (this.id !== 3 || action !== 'open-change' || changeLineShown) return;
    changeLineShown = true;
    this.changeLineUntil = nowMs + CHANGE_LINE_MS;
  }

  hintClicked(nowMs: number): void {
    const hint = this.run.advisor?.current();
    if (hint?.planetId) this.highlight = { planetId: hint.planetId, untilMs: nowMs + HINT_HIGHLIGHT_MS };
    this.run.advisor?.dismiss();
  }

  /** What to draw and show this frame. The line waits while the hand shows a new gesture. */
  frame(nowMs: number): { goal: string; line: string | null; hint: string | null; target: string | null; demo: DemoAnimation | null } {
    const state = this.match.state;
    const view = this.run.view(state);
    if (this.demo && nowMs >= this.demo.startMs + this.demo.durationMs) {
      shownDemos.add(this.demo.kind);
      this.demo = null;
    }
    if (!this.demo && view.demo && !shownDemos.has(view.demo) && view.line) this.demo = this.startDemo(view.demo, view.target, nowMs);
    if (this.highlight && nowMs > this.highlight.untilMs) this.highlight = null;
    return {
      goal: view.goal,
      line: this.demo ? null : nowMs < this.changeLineUntil ? fillText('Ein Typwechsel kostet eine Stufe und dauert {slowFactor}-mal so lang.', this.config) : view.line,
      hint: view.hint?.text ?? null,
      target: this.highlight?.planetId ?? view.target,
      demo: this.demo,
    };
  }

  /** Path of the hand: from the own capital to the target (send), around own planets (box), on the capital (menu). */
  private startDemo(kind: Demo, target: string | null, nowMs: number): DemoAnimation | null {
    const state: GameState = this.match.state;
    const home = capitalOf(state, 'player') ?? state.planets.find((p) => p.owner === 'player');
    if (!home) return null;
    let from = { x: home.x, y: home.y };
    let to = from;
    if (kind === 'send') {
      const t = (target ? findPlanet(state, target) : undefined) ?? state.planets.find((p) => p.owner === 'neutral');
      if (t) to = { x: t.x, y: t.y };
    } else if (kind === 'box') {
      const own = state.planets.filter((p) => p.owner === 'player');
      const pad = 70;
      from = { x: Math.min(...own.map((p) => p.x)) - pad, y: Math.min(...own.map((p) => p.y)) - pad };
      to = { x: Math.max(...own.map((p) => p.x)) + pad, y: Math.max(...own.map((p) => p.y)) + pad };
    }
    return { kind, from, to, startMs: nowMs, durationMs: DEMO_MS[kind] };
  }

  seconds(): number {
    return this.match.state.tick / this.config.tickRate;
  }
}
