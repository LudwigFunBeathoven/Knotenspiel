import type { GameConfig } from '../config';
import type { GameState } from '../sim/types';

function formatDuration(seconds: number): string {
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const STYLE = `
.hud-restart { position: fixed; top: 16px; right: 16px; }
.hud-button { font: 600 15px system-ui, sans-serif; color: #fff; background: #1e2638;
  border: 1px solid #3a4560; border-radius: 6px; padding: 8px 14px; cursor: pointer; }
.hud-button:hover { background: #2a3550; }
.hud-overlay { position: fixed; inset: 0; display: none; align-items: center; justify-content: center;
  background: rgba(5, 8, 14, 0.7); }
.hud-overlay.visible { display: flex; }
.hud-panel { text-align: center; color: #fff; font-family: system-ui, sans-serif;
  background: #121826; border: 1px solid #3a4560; border-radius: 10px; padding: 28px 40px; }
.hud-panel h1 { margin: 0 0 8px; font-size: 32px; color: #3b82f6; }
.hud-panel p { margin: 0 0 20px; color: #9aa3b5; font-size: 16px; }
`;

/** DOM overlay: restart button during the game and victory screen at the end. */
export class Hud {
  private readonly overlay: HTMLDivElement;
  private readonly duration: HTMLParagraphElement;

  constructor(
    root: HTMLElement,
    private readonly config: GameConfig,
    onRestart: () => void,
  ) {
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.append(style);

    const restart = document.createElement('button');
    restart.className = 'hud-button hud-restart';
    restart.textContent = 'Neu starten';
    restart.addEventListener('click', onRestart);

    this.overlay = document.createElement('div');
    this.overlay.className = 'hud-overlay';
    const panel = document.createElement('div');
    panel.className = 'hud-panel';
    const title = document.createElement('h1');
    title.textContent = 'Sieg';
    this.duration = document.createElement('p');
    const again = document.createElement('button');
    again.className = 'hud-button';
    again.textContent = 'Neue Partie';
    again.addEventListener('click', onRestart);
    panel.append(title, this.duration, again);
    this.overlay.append(panel);

    root.append(restart, this.overlay);
  }

  update(state: GameState): void {
    const won = state.status === 'won' && state.endTick !== null;
    this.overlay.classList.toggle('visible', won);
    if (won) {
      this.duration.textContent = `Spieldauer: ${formatDuration(state.endTick! / this.config.tickRate)}`;
    }
  }
}
