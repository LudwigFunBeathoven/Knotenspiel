import type { GameConfig } from '../config';
import { screenToWorld, type View } from '../render/view';
import type { Command, GameState } from '../sim/types';
import { planetAt } from './hit-test';

/** Extra hit radius in world units, to avoid near-misses on drag start and release. */
const HIT_TOLERANCE = 16;

export interface DragState {
  fromId: string;
  /** Pointer position in world units. */
  x: number;
  y: number;
  /** Planet currently under the pointer (other than the source), or null. */
  targetId: string | null;
}

/**
 * Drag from an own planet to another planet with the left mouse button to send ships.
 * Releasing over empty space cancels.
 */
export class MouseInput {
  private drag: DragState | null = null;
  private pointerId: number | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly config: GameConfig,
    private readonly getState: () => GameState,
    private readonly getView: () => View,
    private readonly onCommand: (command: Command) => void,
  ) {
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', () => this.cancel());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  getDrag(): DragState | null {
    return this.drag;
  }

  cancel(): void {
    if (this.pointerId !== null && this.canvas.hasPointerCapture(this.pointerId)) {
      this.canvas.releasePointerCapture(this.pointerId);
    }
    this.drag = null;
    this.pointerId = null;
  }

  private toWorld(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return screenToWorld(this.getView(), e.clientX - rect.left, e.clientY - rect.top);
  }

  private onDown(e: PointerEvent): void {
    if (e.button !== 0 || this.drag) return;
    const state = this.getState();
    if (state.status !== 'playing') return;
    const { x, y } = this.toWorld(e);
    const planet = planetAt(state.planets, this.config, x, y, HIT_TOLERANCE);
    if (!planet || planet.owner !== 'player') return;
    this.drag = { fromId: planet.id, x, y, targetId: null };
    this.pointerId = e.pointerId;
    this.canvas.setPointerCapture(e.pointerId);
  }

  private onMove(e: PointerEvent): void {
    if (!this.drag || e.pointerId !== this.pointerId) return;
    const { x, y } = this.toWorld(e);
    const target = planetAt(this.getState().planets, this.config, x, y, HIT_TOLERANCE);
    this.drag.x = x;
    this.drag.y = y;
    this.drag.targetId = target && target.id !== this.drag.fromId ? target.id : null;
  }

  private onUp(e: PointerEvent): void {
    if (!this.drag || e.pointerId !== this.pointerId) return;
    this.onMove(e);
    const { fromId, targetId } = this.drag;
    this.cancel();
    if (targetId) this.onCommand({ type: 'send', from: fromId, to: targetId });
  }
}
