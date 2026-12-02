import { hostileBorder, terrain } from '../ai/situation';
import type { GameConfig } from '../config';
import { totalShips } from '../sim/state';
import type { GameState } from '../sim/types';
import { capOf, capitalOf } from '../sim/upgrade';

export type AdvisorTrigger = 'start' | 'capital-idle' | 'attack' | 'choke' | 'full' | 'weak-enemy' | 'capital-lost';

export interface AdvisorHint {
  trigger: AdvisorTrigger;
  text: string;
  /** Planet the hint names; a click on the hint highlights it. */
  planetId: string | null;
  /** Tick at which the hint appeared. */
  since: number;
}

/** Rules of the advisor (REQ-N7.09). */
export const ADVISOR = { gapSeconds: 20, showSeconds: 8, maxPerTrigger: 2, capitalIdleSeconds: 60, fullSeconds: 20, strongFactor: 2 };

/**
 * Advisor of mission 4 (REQ-N7.09): one hint at a time from the public state, at least 20 s apart,
 * each trigger at most twice per game, closed after 8 s or by a click. Reads the AI's terrain picture
 * (chokepoints, hostile border) without changing anything.
 */
export class Advisor {
  private hint: AdvisorHint | null = null;
  private lastShown: number | null = null;
  private readonly count = new Map<AdvisorTrigger, number>();
  /** Ticks since each own planet has been at its cap. */
  private readonly fullSince = new Map<string, number>();
  private hadCapital = true;
  /** A lost capital waits for the current hint to close, so the advice is not missed. */
  private capitalLostPending = false;

  constructor(private readonly config: GameConfig) {}

  current(): AdvisorHint | null {
    return this.hint;
  }

  /** Closes the current hint (click). */
  dismiss(): void {
    this.hint = null;
  }

  /** Times each trigger fired (for tests). */
  fired(trigger: AdvisorTrigger): number {
    return this.count.get(trigger) ?? 0;
  }

  update(state: GameState): void {
    const rate = this.config.tickRate;
    if (this.hint && state.tick - this.hint.since >= ADVISOR.showSeconds * rate) this.hint = null;
    for (const p of state.planets) {
      if (p.owner === 'player' && p.ships >= capOf(p, this.config)) {
        if (!this.fullSince.has(p.id)) this.fullSince.set(p.id, state.tick);
      } else this.fullSince.delete(p.id);
    }
    const capital = capitalOf(state, 'player');
    if (this.hadCapital && !capital && state.planets.some((p) => p.owner === 'player')) this.capitalLostPending = true;
    if (capital) this.capitalLostPending = false;
    this.hadCapital = capital !== undefined;
    const lost = this.capitalLostPending;
    // Triggers are evaluated once a second, and on the very first tick.
    if (this.hint || (state.tick % rate !== 0 && state.tick > 1 && !lost)) return;
    if (this.lastShown !== null && state.tick - this.lastShown < ADVISOR.gapSeconds * rate && !lost) return;
    const next = this.find(state, lost);
    if (!next) return;
    if (next.trigger === 'capital-lost') this.capitalLostPending = false;
    this.count.set(next.trigger, (this.count.get(next.trigger) ?? 0) + 1);
    this.hint = { ...next, since: state.tick };
    this.lastShown = state.tick;
  }

  /** The most urgent trigger that holds and has not fired twice yet. */
  private find(state: GameState, capitalLost: boolean): Omit<AdvisorHint, 'since'> | null {
    const may = (t: AdvisorTrigger) => (this.count.get(t) ?? 0) < ADVISOR.maxPerTrigger;
    const rate = this.config.tickRate;
    const name = (id: string) => state.planets.find((p) => p.id === id)?.name ?? id;
    if (capitalLost && may('capital-lost')) return { trigger: 'capital-lost', text: 'Wähle einen neuen Hauptplaneten.', planetId: null };
    if (may('attack')) {
      for (const f of state.fleets) {
        const p = state.planets.find((q) => q.id === f.targetId);
        if (f.owner === 'enemy' && p?.owner === 'player' && f.ships > p.ships) return { trigger: 'attack', text: `Angriff auf ${p.name}. Schicke Verstärkung.`, planetId: p.id };
      }
    }
    if (state.tick <= 1 && may('start')) return { trigger: 'start', text: 'Nimm zuerst die nahen neutralen Planeten.', planetId: null };
    const capital = capitalOf(state, 'player');
    if (capital && capital.level === 0 && !capital.build && state.tick >= ADVISOR.capitalIdleSeconds * rate && may('capital-idle')) {
      return { trigger: 'capital-idle', text: 'Baue deinen Hauptplaneten aus.', planetId: capital.id };
    }
    if (may('choke')) {
      const { chokepoints } = terrain(state);
      const border = hostileBorder(state, 'player');
      const p = state.planets.find((q, i) => q.owner === 'player' && q.type === 'none' && !q.build && chokepoints.has(i) && border.has(q.id));
      if (p) return { trigger: 'choke', text: 'Eine Festung hier hält den Engpass.', planetId: p.id };
    }
    if (may('full')) {
      const id = [...this.fullSince].find(([, since]) => state.tick - since >= ADVISOR.fullSeconds * rate)?.[0];
      if (id) return { trigger: 'full', text: `${name(id)} ist voll und produziert nicht. Setze die Schiffe ein.`, planetId: id };
    }
    if (may('weak-enemy') && state.planets.some((p) => p.owner === 'enemy') && totalShips(state, 'player') >= ADVISOR.strongFactor * totalShips(state, 'enemy')) {
      return { trigger: 'weak-enemy', text: 'Der Gegner ist schwach. Greif an.', planetId: null };
    }
    return null;
  }
}
