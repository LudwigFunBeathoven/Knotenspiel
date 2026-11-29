import type { GameConfig } from '../config';
import { screenToWorld, type View } from '../render/view';
import type { Command, GameState, Planet } from '../sim/types';
import { SendGesture, type GestureView } from './gesture';
import { planetAt } from './hit-test';

export interface DragState extends GestureView {
  /** Pointer position in world units. */
  x: number;
  y: number;
  /** Planet under the pointer other than the source, or null. */
  targetId: string | null;
}

/**
 * DOM adapter for the send gesture: left button on an own planet charges,
 * dragging to another planet and releasing sends. Right click cancels.
 */
export class MouseInput {
  private readonly gesture: SendGesture;
  private pointerId: number | null = null;
  private pointer = { x: 0, y: 0 };
  private targetId: string | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly config: GameConfig,
    private readonly getState: () => GameState,
    private readonly getView: () => View,
    private readonly onCommand: (command: Command) => void,
  ) {
    this.gesture = new SendGesture({
      mode: config.send.mode,
      fixedShare: config.send.fixedShare,
      chargeMin: config.charge.min,
      chargeTimeMs: config.charge.time * 1000,
    });
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', () => this.cancel());
    // A right click during a drag arrives as a chorded pointermove and as contextmenu; both cancel.
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cancel();
    });
  }

  getDrag(nowMs: number): DragState | null {
    const view = this.gesture.view(nowMs);
    if (!view) return null;
    return { ...view, x: this.pointer.x, y: this.pointer.y, targetId: this.targetId };
  }

  cancel(): void {
    if (this.pointerId !== null && this.canvas.hasPointerCapture(this.pointerId)) {
      this.canvas.releasePointerCapture(this.pointerId);
    }
    this.gesture.cancel();
    this.pointerId = null;
    this.targetId = null;
  }

  private planetUnder(e: PointerEvent): Planet | null {
    const rect = this.canvas.getBoundingClientRect();
    const view = this.getView();
    this.pointer = screenToWorld(view, e.clientX - rect.left, e.clientY - rect.top);
    const { minHitRadiusPx, hitTolerance } = this.config.input;
    return planetAt(
      this.getState().planets,
      this.config,
      this.pointer.x,
      this.pointer.y,
      hitTolerance,
      minHitRadiusPx / view.scale,
    );
  }

  private onDown(e: PointerEvent): void {
    if (e.button === 2) {
      this.cancel();
      return;
    }
    if (e.button !== 0 || this.gesture.isActive()) return;
    if (this.getState().status !== 'playing') return;
    const planet = this.planetUnder(e);
    if (!this.gesture.press(planet?.id ?? null, planet?.owner === 'player', performance.now())) return;
    this.pointerId = e.pointerId;
    this.targetId = null;
    this.canvas.setPointerCapture(e.pointerId);
  }

  private onMove(e: PointerEvent): void {
    if (!this.gesture.isActive() || e.pointerId !== this.pointerId) return;
    if (e.button === 2) {
      this.cancel();
      return;
    }
    const planet = this.planetUnder(e);
    this.gesture.move(planet?.id ?? null, performance.now());
    const source = this.gesture.view(performance.now())?.sourceId;
    this.targetId = planet && planet.id !== source ? planet.id : null;
  }

  private onUp(e: PointerEvent): void {
    if (e.button !== 0 || !this.gesture.isActive() || e.pointerId !== this.pointerId) return;
    const planet = this.planetUnder(e);
    const result = this.gesture.release(planet?.id ?? null, performance.now());
    this.cancel();
    if (result?.kind === 'send') {
      this.onCommand({
        type: 'send',
        owner: 'player',
        sources: [result.sourceId],
        target: result.targetId,
        share: result.share,
      });
    }
  }
}
