import type { GameConfig } from '../config';
import type { Match } from '../game/match';
import type { Faction } from '../sim/types';
import { drawHistory } from './end-chart';
import { VERSION } from './version';
import { button, copyText, injectStyle } from './style';

const FACTION_LABELS: Record<Faction, string> = { player: 'Du', enemy: 'Gegner' };

export function formatDuration(seconds: number): string {
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface GameInfo {
  sizeLabel: string;
  aiLabel: string | null;
  /** Null in tutorial missions. */
  seed: number | null;
}

export interface HudActions {
  /** Same map, same difficulty. */
  onRestart: () => void;
  /** Same size and difficulty, new random seed. */
  onNewMap: () => void;
  onMenu: () => void;
  onPause: () => void;
  onResume: () => void;
  /** Game speed (REQ-N3.13). */
  onSpeed: (speed: 1 | 2) => void;
}

/** Seconds a start hint stays visible. */
const HINT_SECONDS = 10;

/** In-game controls (restart, menu, seed) and the end screen. */
export class Hud {
  private readonly controls: HTMLDivElement;
  private readonly seedChip: HTMLButtonElement;
  private readonly overlay: HTMLDivElement;
  private readonly pauseOverlay: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  private hintTimer: number | null = null;
  private readonly speedButtons: HTMLButtonElement[] = [];
  private readonly title: HTMLHeadingElement;
  private readonly details: HTMLParagraphElement;
  private readonly stats: HTMLTableElement;
  private readonly chart: HTMLCanvasElement;
  private info: GameInfo = { sizeLabel: '', aiLabel: null, seed: null };
  private readonly menuButton: HTMLButtonElement;
  /** In a tutorial mission the mission screens replace the end screen (REQ-N7.10). */
  private mission = false;

  constructor(
    root: HTMLElement,
    private readonly config: GameConfig,
    actions: HudActions,
  ) {
    injectStyle();
    this.controls = document.createElement('div');
    this.controls.className = 'kn-corner kn-top-right';
    const speed = document.createElement('div');
    speed.className = 'kn-seg kn-speed';
    speed.setAttribute('aria-label', 'Spielgeschwindigkeit');
    for (const value of [1, 2] as const) {
      const b = button(`${value}×`, () => {
        actions.onSpeed(value);
        this.setSpeed(value);
      }, '');
      this.speedButtons.push(b);
      speed.append(b);
    }
    this.menuButton = button('Menü', actions.onMenu);
    this.controls.append(speed, button('Pause', actions.onPause), button('Neu starten', actions.onRestart), this.menuButton);

    this.hint = document.createElement('div');
    this.hint.className = 'kn-hint';
    this.hint.hidden = true;

    this.pauseOverlay = document.createElement('div');
    this.pauseOverlay.className = 'kn-overlay';
    this.pauseOverlay.hidden = true;
    const pausePanel = document.createElement('div');
    pausePanel.className = 'kn-panel';
    const pauseTitle = document.createElement('h1');
    pauseTitle.textContent = 'Pause';
    const pauseRow = document.createElement('div');
    pauseRow.className = 'kn-actions';
    pauseRow.append(button('Fortsetzen', actions.onResume, 'kn-button primary'));
    pausePanel.append(pauseTitle, pauseRow);
    this.pauseOverlay.append(pausePanel);

    this.seedChip = document.createElement('button');
    this.seedChip.type = 'button';
    this.seedChip.className = 'kn-chip kn-corner kn-bottom-left';
    this.seedChip.title = 'Seed kopieren';
    this.seedChip.addEventListener('click', () => this.copySeed(this.seedChip));

    this.overlay = document.createElement('div');
    this.overlay.className = 'kn-overlay';
    this.overlay.hidden = true;
    const panel = document.createElement('div');
    panel.className = 'kn-panel';
    this.title = document.createElement('h1');
    this.details = document.createElement('p');
    this.details.className = 'sub';
    const row = document.createElement('div');
    row.className = 'kn-actions';
    row.append(
      button('Gleiche Karte', actions.onRestart, 'kn-button primary'),
      button('Neue Karte', actions.onNewMap),
      button('Startbildschirm', actions.onMenu),
    );
    this.stats = document.createElement('table');
    this.stats.className = 'kn-stats';
    this.chart = document.createElement('canvas');
    this.chart.className = 'kn-chart';
    this.chart.setAttribute('aria-label', 'Verlauf der Gesamtschiffe je Fraktion');
    panel.append(this.title, this.details, this.stats, this.chart, row);
    this.overlay.append(panel);

    root.append(this.controls, this.seedChip, this.hint, this.overlay, this.pauseOverlay);
    this.setSpeed(1);
    this.setVisible(false);
  }

  setGame(info: GameInfo): void {
    this.info = info;
    this.seedChip.hidden = info.seed === null;
    this.seedChip.textContent = `Seed ${info.seed ?? ''}`;
    this.overlay.hidden = true;
  }

  /** Mission mode (REQ-N7.04): "Mission verlassen" instead of "Menü", no end screen of a free game. */
  setMission(on: boolean): void {
    this.mission = on;
    document.body.classList.toggle('kn-in-mission', on);
    this.menuButton.textContent = on ? 'Mission verlassen' : 'Menü';
  }

  setSpeed(value: 1 | 2): void {
    this.speedButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === value)));
  }

  /** Shows one-line hints at the bottom one after another, each for a few seconds (REQ-N3.15, N4.17); empty hides. */
  showHints(texts: readonly string[]): void {
    if (this.hintTimer !== null) window.clearTimeout(this.hintTimer);
    this.hintTimer = null;
    const [text, ...rest] = texts;
    this.hint.textContent = text ?? '';
    this.hint.hidden = text === undefined;
    if (text !== undefined) this.hintTimer = window.setTimeout(() => (rest.length ? this.showHints(rest) : (this.hint.hidden = true)), HINT_SECONDS * 1000);
  }

  setPaused(paused: boolean): void {
    this.pauseOverlay.hidden = !paused;
    this.controls.hidden = paused;
  }

  /** Shows or hides the in-game controls (hidden while the start screen is open). */
  setVisible(visible: boolean): void {
    this.controls.hidden = !visible;
    this.seedChip.hidden = !visible || this.info.seed === null;
    if (!visible) {
      this.overlay.hidden = true;
      this.pauseOverlay.hidden = true;
      this.hint.hidden = true;
    }
  }

  update(match: Match): void {
    const { state } = match;
    const ended = state.status !== 'playing' && state.endTick !== null;
    if (!ended || this.mission) {
      this.overlay.hidden = true;
      return;
    }
    if (!this.overlay.hidden) return;
    this.title.textContent = state.winner === 'player' ? 'Sieg' : state.winner === null ? 'Unentschieden' : 'Niederlage';
    this.title.dataset.result = state.winner === 'player' ? 'win' : 'loss';
    const parts = [
      `Dauer ${formatDuration(state.endTick! / this.config.tickRate)}`,
      this.info.sizeLabel,
      ...(this.info.aiLabel ? [this.info.aiLabel] : []),
      ...(this.info.seed !== null ? [`Seed ${this.info.seed}`] : []),
      `Bauzeit ${String(this.config.upgrade.buildTime).replace('.', ',')} s`,
      VERSION,
    ];
    this.details.textContent = parts.join(' · ');
    this.renderStats(match);
    this.overlay.hidden = false;
    drawHistory(this.chart, match.history, state.factions);
  }

  private renderStats(match: Match): void {
    const { state } = match;
    const rows: [string, (f: Faction) => number][] = [
      ['Produziert', (f) => state.produced[f]],
      ['Verloren', (f) => state.lost[f]],
      ['Höchste Planetenzahl', (f) => match.maxPlanets[f]],
    ];
    const head = `<tr><th></th>${state.factions.map((f) => `<th class="f-${f}">${FACTION_LABELS[f]}</th>`).join('')}</tr>`;
    const body = rows.map(([label, value]) => `<tr><td>${label}</td>${state.factions.map((f) => `<td>${value(f)}</td>`).join('')}</tr>`);
    this.stats.innerHTML = head + body.join('');
  }

  private async copySeed(target: HTMLElement): Promise<void> {
    if (this.info.seed === null) return;
    const ok = await copyText(String(this.info.seed));
    target.textContent = ok ? 'Seed kopiert' : `Seed ${this.info.seed}`;
    window.setTimeout(() => {
      target.textContent = `Seed ${this.info.seed}`;
    }, 1200);
  }
}
