import type { GameConfig } from '../config';
import type { GameState, Planet } from '../sim/types';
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

  draw(state: GameState): void {
    const { ctx, view } = this;
    ctx.save();
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);
    for (const planet of state.planets) this.drawPlanet(planet);
    ctx.restore();
  }

  private drawPlanet(p: Planet): void {
    const { ctx } = this;
    const r = this.config.radiusBySize[p.size];
    const color = theme.owner[p.owner];

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(r * 0.6)}px ${theme.font}`;
    ctx.fillText(String(p.ships), p.x, p.y);

    ctx.fillStyle = theme.label;
    ctx.font = `14px ${theme.font}`;
    ctx.fillText(p.name, p.x, p.y + r + 18);
  }
}
