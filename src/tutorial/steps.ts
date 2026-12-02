import type { GameState } from '../sim/types';
import type { Facts } from './facts';
import type { Demo, StepDef } from './types';

/** Per step: when it became current and done, with the sends and clicks in between (REQ-N7.13). */
export interface StepRecord {
  id: string;
  startTick: number;
  doneTick: number | null;
  sends: number;
  clicks: number;
}

/**
 * The step machine of missions 1–3 (REQ-N7.05). A step done once stays done; the current step is the
 * first one not done, so a step done early or another way is skipped. It has no rules of its own and
 * never changes the state.
 */
export class StepMachine {
  private readonly done = new Set<string>();
  readonly records: StepRecord[] = [];
  private currentId: string | null = null;

  constructor(private readonly steps: readonly StepDef[]) {}

  /** Re-evaluates all steps after a tick or an input event. */
  update(facts: Facts, state: GameState): void {
    for (const s of this.steps) if (!this.done.has(s.id) && facts.holds(s.done, state)) this.done.add(s.id);
    const next = this.steps.find((s) => !this.done.has(s.id)) ?? null;
    const rec = this.records.find((r) => r.id === this.currentId);
    if (rec && this.done.has(rec.id) && rec.doneTick === null) {
      rec.doneTick = state.tick;
      rec.sends = facts.sends - rec.sends;
      rec.clicks = facts.clicks - rec.clicks;
    }
    // Steps skipped on the way count as done at once.
    for (const s of this.steps) {
      if (this.done.has(s.id) && !this.records.some((r) => r.id === s.id)) this.records.push({ id: s.id, startTick: state.tick, doneTick: state.tick, sends: 0, clicks: 0 });
    }
    if (next && next.id !== this.currentId) {
      this.currentId = next.id;
      if (!this.records.some((r) => r.id === next.id)) this.records.push({ id: next.id, startTick: state.tick, doneTick: null, sends: facts.sends, clicks: facts.clicks });
    }
    if (!next) this.currentId = null;
  }

  current(): StepDef | null {
    return this.steps.find((s) => s.id === this.currentId) ?? null;
  }

  isDone(id: string): boolean {
    return this.done.has(id);
  }

  doneCount(): number {
    return this.done.size;
  }

  /** Order in which the steps were done (for tests). */
  doneOrder(): string[] {
    return this.records.filter((r) => r.doneTick !== null).sort((a, b) => a.doneTick! - b.doneTick!).map((r) => r.id);
  }
}

/** Gestures already shown with the hand; kept across restarts of the page session (REQ-N7.10). */
export const shownDemos = new Set<Demo>();
