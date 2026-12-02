import { MISSIONS } from '../data/missions';
import type { Progress } from '../tutorial/progress';
import { MISSION_IDS, type MissionId } from '../tutorial/types';
import { formatDuration } from './hud';
import { button, copyText, injectStyle } from './style';

export interface MissionUiActions {
  start: (id: MissionId) => void;
  back: () => void;
  freeGame: () => void;
}

const STATUS_LABEL = { offen: 'offen', geschafft: 'geschafft', gesperrt: 'gesperrt' } as const;

/**
 * DOM parts of the tutorial (REQ-N7.04, N7.05, N7.09, N7.10): mission selection, goal in the top bar,
 * the step line, the advisor's hint and the mission end screen. Shows what it is given; no rules.
 */
export class MissionUi {
  private readonly select: HTMLDivElement;
  private readonly list: HTMLDivElement;
  private readonly goal: HTMLDivElement;
  private readonly line: HTMLDivElement;
  private readonly hint: HTMLButtonElement;
  private readonly end: HTMLDivElement;
  private readonly endTitle: HTMLHeadingElement;
  private readonly endDetails: HTMLParagraphElement;
  private readonly endLearnt: HTMLParagraphElement;
  private readonly endRow: HTMLDivElement;
  private readonly endLog: HTMLTextAreaElement;
  onHintClick: () => void = () => {};

  constructor(
    root: HTMLElement,
    private readonly progress: Progress,
    private readonly actions: MissionUiActions,
  ) {
    injectStyle();
    this.select = document.createElement('div');
    this.select.className = 'kn-overlay';
    this.select.hidden = true;
    const panel = document.createElement('div');
    panel.className = 'kn-panel';
    const title = document.createElement('h1');
    title.textContent = 'Tutorial';
    const sub = document.createElement('p');
    sub.className = 'sub';
    sub.textContent = 'Vier Missionen, der Reihe nach. Freie Partien bleiben jederzeit möglich.';
    this.list = document.createElement('div');
    this.list.className = 'kn-missions';
    const row = document.createElement('div');
    row.className = 'kn-actions';
    row.append(
      button('Alle freischalten', () => {
        this.progress.unlockAll();
        this.renderList();
      }),
      button('Zurück', actions.back),
    );
    panel.append(title, sub, this.list, row);
    this.select.append(panel);

    this.goal = document.createElement('div');
    this.goal.className = 'kn-chip kn-corner kn-bottom-left kn-goal';
    this.goal.hidden = true;
    this.line = document.createElement('div');
    this.line.className = 'kn-hint kn-step';
    this.line.hidden = true;
    this.hint = document.createElement('button');
    this.hint.type = 'button';
    this.hint.className = 'kn-hint kn-advice';
    this.hint.hidden = true;
    this.hint.addEventListener('click', () => this.onHintClick());

    this.end = document.createElement('div');
    this.end.className = 'kn-overlay';
    this.end.hidden = true;
    const endPanel = document.createElement('div');
    endPanel.className = 'kn-panel';
    this.endTitle = document.createElement('h1');
    this.endDetails = document.createElement('p');
    this.endDetails.className = 'sub';
    this.endLearnt = document.createElement('p');
    this.endRow = document.createElement('div');
    this.endRow.className = 'kn-actions';
    this.endLog = document.createElement('textarea');
    this.endLog.className = 'kn-log';
    this.endLog.readOnly = true;
    this.endLog.hidden = true;
    endPanel.append(this.endTitle, this.endDetails, this.endLearnt, this.endLog, this.endRow);
    this.end.append(endPanel);
    root.append(this.select, this.goal, this.line, this.hint, this.end);
  }

  showSelect(): void {
    this.renderList();
    this.select.hidden = false;
  }

  hideSelect(): void {
    this.select.hidden = true;
  }

  /** In-game parts: goal, step line, advisor hint; null hides. */
  setPlaying(goal: string | null, line: string | null, hint: string | null): void {
    this.goal.hidden = goal === null;
    if (goal !== null && this.goal.textContent !== goal) this.goal.textContent = goal;
    this.line.hidden = line === null || hint !== null;
    if (line !== null && this.line.textContent !== line) this.line.textContent = line;
    this.hint.hidden = hint === null;
    if (hint !== null && this.hint.textContent !== hint) this.hint.textContent = hint;
  }

  hideAll(): void {
    this.setPlaying(null, null, null);
    this.end.hidden = true;
    this.select.hidden = true;
  }

  /** Mission end (REQ-N7.10); `log` is the measurement text with ?debug=1 (REQ-N7.13), else null. */
  showEnd(id: MissionId, won: boolean, seconds: number, onRestart: () => void, log: string | null): void {
    const def = MISSIONS[id];
    this.setPlaying(null, null, null);
    this.endTitle.textContent = won ? 'Mission geschafft' : 'Mission verloren';
    this.endTitle.dataset.result = won ? 'win' : 'loss';
    this.endDetails.textContent = `${def.name} · Dauer ${formatDuration(seconds)}`;
    this.endLearnt.textContent = won ? def.learnt : 'Versuche es noch einmal; die Schritte beginnen von vorn.';
    const next = MISSION_IDS.find((m) => m === id + 1);
    this.endRow.replaceChildren(
      ...(won
        ? [next ? button('Nächste Mission', () => this.actions.start(next), 'kn-button primary') : button('Freie Partie', this.actions.freeGame, 'kn-button primary')]
        : [button(id === 4 ? 'Erneut versuchen' : 'Neu starten', onRestart, 'kn-button primary')]),
      button('Zur Auswahl', () => {
        this.end.hidden = true;
        this.showSelect();
      }),
      ...(log ? [button('Protokoll kopieren', () => void copyText(log))] : []),
    );
    this.endLog.hidden = log === null;
    this.endLog.value = log ?? '';
    this.end.hidden = false;
  }

  private renderList(): void {
    this.list.replaceChildren(
      ...MISSION_IDS.map((id) => {
        const def = MISSIONS[id];
        const status = this.progress.status(id);
        const item = document.createElement('div');
        item.className = 'kn-mission';
        const text = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = `${id}. ${def.name}`;
        const summary = document.createElement('span');
        summary.textContent = def.summary;
        const state = document.createElement('em');
        state.textContent = STATUS_LABEL[status];
        state.dataset.status = status;
        text.append(name, summary, state);
        const start = button('Starten', () => this.actions.start(id), status === 'offen' ? 'kn-button primary' : 'kn-button');
        start.disabled = status === 'gesperrt';
        item.append(text, start);
        return item;
      }),
    );
  }
}
