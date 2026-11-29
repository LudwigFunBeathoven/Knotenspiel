import type { GameConfig } from '../config';
import type { GameState } from '../sim/types';
import { button, copyText, injectStyle } from './style';

export function formatDuration(seconds: number): string {
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface GameInfo {
  sizeLabel: string;
  aiLabel: string | null;
  /** Null on the practice map. */
  seed: number | null;
}

export interface HudActions {
  /** Same map, same difficulty. */
  onRestart: () => void;
  /** Same size and difficulty, new random seed. */
  onNewMap: () => void;
  onMenu: () => void;
}

/** In-game controls (restart, menu, seed) and the end screen. */
export class Hud {
  private readonly controls: HTMLDivElement;
  private readonly seedChip: HTMLButtonElement;
  private readonly overlay: HTMLDivElement;
  private readonly title: HTMLHeadingElement;
  private readonly details: HTMLParagraphElement;
  private info: GameInfo = { sizeLabel: '', aiLabel: null, seed: null };

  constructor(
    root: HTMLElement,
    private readonly config: GameConfig,
    actions: HudActions,
  ) {
    injectStyle();
    this.controls = document.createElement('div');
    this.controls.className = 'kn-corner kn-top-right';
    this.controls.append(button('Neu starten', actions.onRestart), button('Menü', actions.onMenu));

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
    panel.append(this.title, this.details, row);
    this.overlay.append(panel);

    root.append(this.controls, this.seedChip, this.overlay);
    this.setVisible(false);
  }

  setGame(info: GameInfo): void {
    this.info = info;
    this.seedChip.hidden = info.seed === null;
    this.seedChip.textContent = `Seed ${info.seed ?? ''}`;
    this.overlay.hidden = true;
  }

  /** Shows or hides the in-game controls (hidden while the start screen is open). */
  setVisible(visible: boolean): void {
    this.controls.hidden = !visible;
    this.seedChip.hidden = !visible || this.info.seed === null;
    if (!visible) this.overlay.hidden = true;
  }

  update(state: GameState): void {
    const ended = state.status !== 'playing' && state.endTick !== null;
    if (!ended) {
      this.overlay.hidden = true;
      return;
    }
    if (!this.overlay.hidden) return;
    this.title.textContent = 'Sieg';
    const parts = [
      `Dauer ${formatDuration(state.endTick! / this.config.tickRate)}`,
      this.info.sizeLabel,
      ...(this.info.aiLabel ? [this.info.aiLabel] : []),
      ...(this.info.seed !== null ? [`Seed ${this.info.seed}`] : []),
    ];
    this.details.textContent = parts.join(' · ');
    this.overlay.hidden = false;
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
