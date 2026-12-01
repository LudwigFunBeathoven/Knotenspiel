import type { AiLevel } from '../config';
import { AI_LABELS, parseSeed, randomSeed, SIZE_LABELS, type Settings, type SizeChoice } from './settings';
import { VERSION } from './version';
import { button, injectStyle } from './style';

/** Start screen: map size, difficulty and seed (REQ-N2.04). */
export class StartScreen {
  private readonly overlay: HTMLDivElement;
  private readonly sizeButtons = new Map<SizeChoice, HTMLButtonElement>();
  private readonly aiButtons = new Map<AiLevel, HTMLButtonElement>();
  private readonly seedInput: HTMLInputElement;
  private readonly note: HTMLDivElement;
  private settings: Settings;

  constructor(root: HTMLElement, initial: Settings, onStart: (settings: Settings) => void) {
    injectStyle();
    this.settings = { ...initial };
    this.overlay = document.createElement('div');
    this.overlay.className = 'kn-overlay';
    const panel = document.createElement('div');
    panel.className = 'kn-panel';
    const title = document.createElement('h1');
    title.textContent = 'Knotenspiel';
    const sub = document.createElement('p');
    sub.className = 'sub';
    sub.textContent = `Erobere alle gegnerischen Planeten. · ${VERSION}`;

    const sizeSeg = this.segment(Object.keys(SIZE_LABELS) as SizeChoice[], SIZE_LABELS, this.sizeButtons, (v) => {
      this.settings.size = v;
      this.refresh();
    });
    const aiSeg = this.segment(Object.keys(AI_LABELS) as AiLevel[], AI_LABELS, this.aiButtons, (v) => {
      this.settings.ai = v;
      this.refresh();
    });
    this.note = document.createElement('div');
    this.note.className = 'kn-note';

    this.seedInput = document.createElement('input');
    this.seedInput.id = 'kn-seed';
    this.seedInput.className = 'kn-input';
    this.seedInput.inputMode = 'numeric';
    this.seedInput.placeholder = 'leer = Zufall';
    this.seedInput.value = initial.seed === null ? '' : String(initial.seed);
    const dice = button('Würfeln', () => {
      this.seedInput.value = String(randomSeed());
    });
    const seedRow = document.createElement('div');
    seedRow.className = 'kn-row';
    seedRow.append(this.seedInput, dice);

    const start = button('Spiel starten', () => {
      this.settings.seed = parseSeed(this.seedInput.value);
      onStart({ ...this.settings });
    }, 'kn-button primary');
    const actions = document.createElement('div');
    actions.className = 'kn-actions';
    actions.append(start);

    panel.append(
      title,
      sub,
      this.field('Karte', sizeSeg),
      this.field('Schwierigkeit', aiSeg, this.note),
      this.field('Seed', seedRow),
      actions,
    );
    this.overlay.append(panel);
    root.append(this.overlay);
    this.refresh();
  }

  show(settings: Settings): void {
    this.settings = { ...settings };
    this.seedInput.value = settings.seed === null ? '' : String(settings.seed);
    this.refresh();
    this.overlay.hidden = false;
  }

  hide(): void {
    this.overlay.hidden = true;
  }

  private field(label: string, ...content: HTMLElement[]): HTMLElement {
    const wrap = document.createElement('div');
    wrap.className = 'kn-field';
    const span = document.createElement('span');
    span.textContent = label;
    wrap.append(span, ...content);
    return wrap;
  }

  private segment<T extends string>(
    values: T[],
    labels: Record<T, string>,
    store: Map<T, HTMLButtonElement>,
    onPick: (value: T) => void,
  ): HTMLElement {
    const seg = document.createElement('div');
    seg.className = 'kn-seg';
    for (const v of values) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = labels[v];
      b.addEventListener('click', () => onPick(v));
      store.set(v, b);
      seg.append(b);
    }
    return seg;
  }

  private refresh(): void {
    for (const [v, b] of this.sizeButtons) b.setAttribute('aria-pressed', String(v === this.settings.size));
    const practice = this.settings.size === 'uebung';
    for (const [v, b] of this.aiButtons) {
      b.setAttribute('aria-pressed', String(v === this.settings.ai));
      b.disabled = practice;
    }
    this.seedInput.disabled = practice;
    this.note.textContent = practice ? 'Übungskarte: Der Gegner bleibt passiv; Schwierigkeit und Seed wirken nicht.' : '';
  }
}
