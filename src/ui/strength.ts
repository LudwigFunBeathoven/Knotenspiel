import { totalShips } from '../sim/state';
import type { Faction, GameState } from '../sim/types';
import { injectStyle } from './style';

const LABEL: Record<Faction, string> = { player: 'Du', enemy: 'Gegner' };

/** Bar at the top: total ships and planet count per faction (REQ-N2.10). */
export class StrengthBar {
  private readonly el: HTMLDivElement;
  private readonly bar: HTMLDivElement;
  private readonly legend: HTMLDivElement;
  private lastUpdate = -Infinity;

  constructor(root: HTMLElement) {
    injectStyle();
    this.el = document.createElement('div');
    this.el.className = 'kn-strength';
    this.el.setAttribute('aria-label', 'Kräfteverhältnis');
    this.bar = document.createElement('div');
    this.bar.className = 'kn-strength-bar';
    this.legend = document.createElement('div');
    this.legend.className = 'kn-strength-legend';
    this.el.append(this.bar, this.legend);
    root.append(this.el);
  }

  setVisible(visible: boolean): void {
    this.el.hidden = !visible;
  }

  /** Redraws at most four times a second. */
  update(state: GameState, nowMs: number): void {
    if (nowMs - this.lastUpdate < 250) return;
    this.lastUpdate = nowMs;
    const rows = state.factions.map((f) => ({
      f,
      ships: totalShips(state, f),
      planets: state.planets.filter((p) => p.owner === f).length,
    }));
    const total = rows.reduce((s, r) => s + r.ships, 0) || 1;
    this.bar.innerHTML = rows.map((r) => `<span class="f-${r.f}" style="flex-grow:${r.ships / total}"></span>`).join('');
    this.legend.innerHTML = rows
      .map((r) => `<span class="f-${r.f}">${LABEL[r.f]}: ${r.ships} Schiffe · ${r.planets} Planeten</span>`)
      .join('');
  }
}
