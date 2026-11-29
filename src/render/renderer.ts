import type { AiController } from '../ai/controller';
import type { GameConfig } from '../config';
import { drawAiMarkers } from './debug';
import type { DragState } from '../input/mouse';
import type { GameState, Planet, World } from '../sim/types';
import { drawDrag } from './drag';
import { drawBattle, drawFleet } from './fleets';
import type { FxSystem } from './fx';
import { theme } from './theme';
import { computeView, type View } from './view';

/** Keeps the top row (restart, menu) and the bottom row (seed) clear of planets. */
const VIEW_INSETS = { top: 64, right: 16, bottom: 48, left: 16 };
/** Planet names are drawn at a constant screen size. */
const LABEL_PX = 12;

export interface FrameInput {
  state: GameState;
  /** AI controllers whose intent is drawn (debug view), or empty. */
  debugAis: readonly AiController[];
  drag: DragState | null;
  /** Fraction of the current tick already elapsed, for interpolation. */
  alpha: number;
  fx: FxSystem;
  nowMs: number;
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private view: View = { scale: 1, offsetX: 0, offsetY: 0 };
  private world: World;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly config: GameConfig,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D not available');
    this.ctx = ctx;
    this.world = { ...config.world };
  }

  /** Sets the world of the current map and refits the view. */
  setWorld(world: World): void {
    this.world = { ...world };
    this.resize();
  }

  /** Current view in CSS pixels, for input mapping. */
  getView(): View {
    return this.view;
  }

  /** Matches the backing store to the element size and device pixel ratio. */
  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.view = computeView(w, h, this.world.width, this.world.height, VIEW_INSETS);
  }

  draw(frame: FrameInput): void {
    const { ctx, view } = this;
    const { state, drag, alpha, fx, nowMs, debugAis } = frame;
    ctx.save();
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);
    for (const planet of state.planets) {
      // Selected source pulses gently while the gesture lasts (a steady state, not a timed effect).
      const select = fx.enabled && drag?.sourceId === planet.id ? 1 + 0.05 * Math.sin(nowMs / 110) : 1;
      this.drawPlanet(planet, fx.planetScale(planet.id, nowMs) * select, fx.numberScale(planet.id, nowMs));
    }
    fx.draw(ctx, state, this.config, nowMs);
    for (const battle of state.battles) drawBattle(ctx, state, this.config, battle, nowMs);
    for (const fleet of state.fleets) {
      drawFleet(ctx, state, this.config, fleet, alpha, fx.fleetSpread(fleet.id, nowMs));
    }
    if (drag) drawDrag(ctx, state, this.config, drag, fx.enabled, nowMs);
    if (debugAis.length > 0) drawAiMarkers(ctx, state, this.config, debugAis, view.scale);
    ctx.restore();
  }

  private drawPlanet(p: Planet, scale: number, numberScale: number): void {
    const { ctx } = this;
    const r0 = this.config.radiusBySize[p.size];
    const r = r0 * scale;
    const color = theme.owner[p.owner];

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = theme.background;
    ctx.fill();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();

    if (p.owner !== 'neutral') this.drawCapRing(p, r0, color);

    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(r0 * 0.6 * numberScale)}px ${theme.font}`;
    ctx.fillText(String(p.ships), p.x, p.y);

    const labelSize = LABEL_PX / this.view.scale;
    ctx.fillStyle = theme.label;
    ctx.font = `${labelSize}px ${theme.font}`;
    ctx.fillText(p.name, p.x, p.y + r0 + theme.ringGap + 4 + labelSize * 0.6);
  }

  /** Thin ring filled in proportion to stock / cap; a closed ring means the planet is full. */
  private drawCapRing(p: Planet, r: number, color: string): void {
    const { ctx } = this;
    const ringR = r + theme.ringGap;
    const fill = Math.min(1, p.ships / this.config.capBySize[p.size]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = theme.capTrack;
    ctx.stroke();
    if (fill <= 0) return;
    const start = -Math.PI / 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ringR, start, start + fill * Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}
