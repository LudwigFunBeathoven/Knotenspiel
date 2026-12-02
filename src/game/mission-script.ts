import { findPlanet } from '../sim/state';
import type { Command, GameState } from '../sim/types';
import type { Condition, WaveDef } from '../tutorial/types';

/**
 * Scripted opponent of missions 2 and 3 (REQ-N7.07, N7.11): sends waves at a given second or once a
 * condition of the tutorial holds, whichever comes first, as ordinary send commands of the enemy. No rules of
 * its own and no randomness; a wave whose sources are lost is skipped.
 */
export class MissionScript {
  private readonly launched = new Set<number>();
  /** Tick at which each wave's condition first held. */
  private readonly armed = new Map<number, number>();

  constructor(
    private readonly waves: readonly WaveDef[],
    private readonly tickRate: number,
  ) {}

  /** Commands of this tick; `holds` evaluates a tutorial condition. Calls `onLaunch` per wave. */
  tick(state: GameState, holds: (c: Condition) => boolean, onLaunch: (index: number) => void = () => {}): Command[] {
    const out: Command[] = [];
    const seconds = state.tick / this.tickRate;
    this.waves.forEach((w, i) => {
      if (this.launched.has(i)) return;
      if (w.when !== undefined && !this.armed.has(i) && holds(w.when)) this.armed.set(i, state.tick);
      const armedAt = this.armed.get(i);
      const byStep = armedAt !== undefined && state.tick - armedAt >= (w.delay ?? 0) * this.tickRate;
      const byTime = w.at !== undefined && seconds >= w.at;
      if (!byStep && !byTime) return;
      this.launched.add(i);
      onLaunch(i);
      // Each source sends on its own: several sources make several groups.
      for (const id of w.from) {
        const p = findPlanet(state, id);
        if (p?.owner === 'enemy' && p.ships > 0 && findPlanet(state, w.to)) out.push({ type: 'send', owner: 'enemy', sources: [id], target: w.to, share: w.share });
      }
    });
    return out;
  }

  launchedCount(): number {
    return this.launched.size;
  }
}
