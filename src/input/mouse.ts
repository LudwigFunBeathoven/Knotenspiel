import type { GameConfig } from '../config';
import { screenToWorld, type View } from '../render/view';
import type { Command, GameState, Planet } from '../sim/types';
import { chargeCurve, SendGesture, type GestureView } from './gesture';
import { planetAt } from './hit-test';
import { Selection, type Box } from './selection';
import type { InputEvent } from '../tutorial/facts';
import type { Locks } from '../tutorial/types';
import { applyLocks, buttonAt, commandFor, isClick, menuAfterClick, upgradeButtons, type UpgradeButton } from './upgrade-buttons';

export interface DragState extends GestureView {
  /** All planets that send (the pressed one, or the whole selection containing it). */
  sources: string[];
  /** Pointer position in world units. */
  x: number;
  y: number;
  /** Planet under the pointer other than the pressed source, or null. */
  targetId: string | null;
}

/** Drags shorter than this (screen pixels) on free space count as a click. */
const CLICK_PX = 6;

/**
 * DOM adapter for the send gesture and the box selection (REQ-N2.01, N2.09):
 * - left button on an own planet charges; drag to another planet and release to send;
 * - pressing a selected planet charges the whole selection with one share;
 * - dragging on free space draws a selection box; a click on free space clears the selection;
 * - a short click on an own planet opens its build menu (REQ-N4.07, quickfix); a click on a menu
 *   button orders the build; a click elsewhere or a right click closes the menu;
 * - right click cancels a send and clears the selection.
 */
export class MouseInput {
  readonly selection = new Selection();
  private readonly gesture: SendGesture;
  private pointerId: number | null = null;
  private pointer = { x: 0, y: 0 };
  private targetId: string | null = null;
  private sources: string[] = [];
  private box: (Box & { sx: number; sy: number; ex: number; ey: number }) | null = null;
  /** Own planet whose build menu is open (REQ-N4.07). */
  private menuId: string | null = null;
  /** The type-change submenu of the open menu is shown (REQ-N5.11). */
  private changeMenu = false;
  /** Menu button under the pointer, for the effect sentence (REQ-N5.11). */
  private hoverButton: { planetId: string; action: string; target?: string } | null = null;
  enabled = true;
  /** Functions a tutorial mission has not introduced yet (REQ-N7.05): hidden in the input, not in the simulation. */
  locks: Locks = {};
  /** Input events the tutorial listens to (menu opened, box drawn, clicks). */
  onInputEvent: (e: InputEvent) => void = () => {};

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly config: GameConfig,
    private readonly getState: () => GameState,
    private readonly getView: () => View,
    private readonly onCommand: (command: Command) => void,
  ) {
    this.gesture = new SendGesture(chargeCurve(config));
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', () => this.cancel());
    // A right click during a drag arrives as a chorded pointermove and as contextmenu; both cancel.
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancel();
      this.selection.clear();
      this.menuId = null;
    });
  }

  getDrag(nowMs: number): DragState | null {
    const view = this.gesture.view(nowMs);
    if (!view) return null;
    return { ...view, sources: this.sources, x: this.pointer.x, y: this.pointer.y, targetId: this.targetId };
  }

  /** Current selection box in world units, while dragging one. */
  getBox(): Box | null {
    return this.box;
  }

  /** Buttons of the open build menu, for drawing and clicking (none while charging). */
  getButtons(): UpgradeButton[] {
    if (this.menuId === null || this.gesture.isActive() || this.locks.menu) return [];
    const planet = this.getState().planets.find((p) => p.id === this.menuId);
    if (!planet) return [];
    const scale = this.getView().scale;
    const { minHitRadiusPx, hitTolerance } = this.config.input;
    const hit = Math.max(this.config.radiusBySize[planet.size] + hitTolerance, minHitRadiusPx / scale);
    return applyLocks(upgradeButtons(this.getState(), this.config, planet.id, 'player', hit, minHitRadiusPx / scale, this.changeMenu), this.locks);
  }

  /** The menu button under the pointer, if the menu still shows it. */
  getHoverButton(): UpgradeButton | null {
    const h = this.hoverButton;
    if (!h) return null;
    return this.getButtons().find((b) => b.planetId === h.planetId && b.action === h.action && b.target === h.target) ?? null;
  }

  /** Keeps the selection in line with the state (lost planets drop out). */
  sync(): void {
    this.selection.prune(this.getState(), 'player');
    // The menu closes when its planet is lost.
    if (this.menuId !== null && this.getState().planets.find((p) => p.id === this.menuId)?.owner !== 'player') this.menuId = null;
  }

  cancel(): void {
    if (this.pointerId !== null && this.canvas.hasPointerCapture(this.pointerId)) {
      this.canvas.releasePointerCapture(this.pointerId);
    }
    this.gesture.cancel();
    this.pointerId = null;
    this.targetId = null;
    this.sources = [];
    this.box = null;
  }

  private planetUnder(e: PointerEvent): Planet | null {
    const rect = this.canvas.getBoundingClientRect();
    const view = this.getView();
    this.pointer = screenToWorld(view, e.clientX - rect.left, e.clientY - rect.top);
    const { minHitRadiusPx, hitTolerance } = this.config.input;
    return planetAt(this.getState().planets, this.config, this.pointer.x, this.pointer.y, hitTolerance, minHitRadiusPx / view.scale);
  }

  private capture(e: PointerEvent): void {
    this.pointerId = e.pointerId;
    this.canvas.setPointerCapture(e.pointerId);
  }

  private onDown(e: PointerEvent): void {
    if (e.button === 2) {
      this.cancel();
      this.selection.clear();
      this.menuId = null;
      return;
    }
    if (!this.enabled || e.button !== 0 || this.pointerId !== null) return;
    if (this.getState().status !== 'playing') return;
    this.onInputEvent({ type: 'click' });
    const planet = this.planetUnder(e);
    // Menu buttons take precedence where they are shown; a greyed-out button does nothing.
    const button = buttonAt(this.getButtons(), this.pointer.x, this.pointer.y);
    if (button) {
      if (button.action === 'open-change' && button.enabled) {
        this.changeMenu = true;
        return;
      }
      const command = commandFor(button, 'player');
      if (command) {
        this.onCommand(command);
        this.changeMenu = false;
      }
      return;
    }
    // A press anywhere else closes the menu, except on its own planet (a click there toggles it on release).
    if (planet?.id !== this.menuId) this.menuId = null;
    this.changeMenu = false;
    if (planet?.owner === 'player') {
      if (!this.selection.has(planet.id)) this.selection.clear();
      this.gesture.press(planet.id, true, performance.now());
      this.sources = this.selection.sourcesFor(planet.id);
      this.targetId = null;
      this.capture(e);
    } else if (!planet) {
      const { x, y } = this.pointer;
      this.box = { x0: x, y0: y, x1: x, y1: y, sx: e.clientX, sy: e.clientY, ex: e.clientX, ey: e.clientY };
      this.capture(e);
    }
  }

  private onMove(e: PointerEvent): void {
    if (this.pointerId === null) {
      this.planetUnder(e);
      const b = buttonAt(this.getButtons(), this.pointer.x, this.pointer.y);
      this.hoverButton = b ? { planetId: b.planetId, action: b.action, target: b.target } : null;
      return;
    }
    if (e.pointerId !== this.pointerId) return;
    if (e.button === 2) {
      this.cancel();
      this.selection.clear();
      return;
    }
    const planet = this.planetUnder(e);
    if (this.box) {
      this.box = { ...this.box, x1: this.pointer.x, y1: this.pointer.y, ex: e.clientX, ey: e.clientY };
      return;
    }
    if (!this.gesture.isActive()) return;
    this.gesture.move(planet?.id ?? null, performance.now());
    const anchor = this.gesture.view(performance.now())?.sourceId;
    this.targetId = planet && planet.id !== anchor ? planet.id : null;
  }

  private onUp(e: PointerEvent): void {
    if (e.button !== 0 || e.pointerId !== this.pointerId) return;
    const planet = this.planetUnder(e);
    if (this.box) {
      const box = this.box;
      const click = Math.hypot(box.ex - box.sx, box.ey - box.sy) < CLICK_PX;
      if (click) this.selection.clear();
      else {
        this.selection.selectBox(this.getState(), 'player', { ...box, x1: this.pointer.x, y1: this.pointer.y });
        this.onInputEvent({ type: 'box-drawn', count: this.selection.list().length });
      }
      this.cancel();
      return;
    }
    const now = performance.now();
    const view = this.gesture.view(now);
    const result = this.gesture.release(planet?.id ?? null, now);
    const sources = this.sources;
    this.cancel();
    // A short click on the own planet opens (or closes) its build menu.
    if (result?.kind === 'cancel' && view && planet?.id === view.sourceId && isClick(view, this.config.input.clickMs)) {
      if (this.locks.menu) return;
      this.menuId = menuAfterClick(this.menuId, view.sourceId);
      if (this.menuId !== null) this.onInputEvent({ type: 'menu-opened', planetId: this.menuId });
      return;
    }
    if (result?.kind !== 'send') return;
    // The target itself never sends, even when it is part of the selection.
    const from = sources.filter((id) => id !== result.targetId);
    if (from.length === 0) return;
    this.onCommand({ type: 'send', owner: 'player', sources: from, target: result.targetId, share: result.share });
  }
}
