import type { GameConfig } from '../config';
import type { DragState } from '../input/mouse';
import { findPlanet } from '../sim/state';
import type { GameState, Planet } from '../sim/types';
import { drawFleet } from './fleets';
import { theme } from './theme';
import { computeView, type View } from './view';

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private view: View = { scale: 1, offsetX: 0, offsetY: 0 };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly config: GameConfig,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D not available');
    this.ctx = ctx;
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
    this.view = computeView(w, h, this.config.world.width, this.config.world.height);
  }

  /** `alpha` is the fraction of the current tick already elapsed, for interpolation. */
  draw(state: GameState, drag: DragState | null, alpha: number): void {
    const { ctx, view } = this;
    ctx.save();
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);
    if (drag) this.drawDrag(state, drag);
    for (const planet of state.planets) this.drawPlanet(planet);
    for (const fleet of state.fleets) drawFleet(ctx, state, this.config, fleet, alpha);
    ctx.restore();
  }

  private drawPlanet(p: Planet): void {
    const { ctx } = this;
    const r = this.config.radiusBySize[p.size];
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

    if (p.owner !== 'neutral') this.drawCapRing(p, r, color);

    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(r * 0.6)}px ${theme.font}`;
    ctx.fillText(String(p.ships), p.x, p.y);

    ctx.fillStyle = theme.label;
    ctx.font = `14px ${theme.font}`;
    ctx.fillText(p.name, p.x, p.y + r + 24);
  }

  /** Outer ring filled in proportion to stock / cap; a closed ring means the planet is full. */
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

  private drawDrag(state: GameState, drag: DragState): void {
    const { ctx } = this;
    const from = findPlanet(state, drag.fromId);
    if (!from) return;
    const target = drag.targetId ? findPlanet(state, drag.targetId) : undefined;
    const endX = target ? target.x : drag.x;
    const endY = target ? target.y : drag.y;

    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.dragLine;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (target) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.dragTarget;
      ctx.beginPath();
      ctx.arc(target.x, target.y, this.config.radiusBySize[target.size] + theme.ringGap + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
