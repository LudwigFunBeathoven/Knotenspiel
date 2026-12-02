import type { AiController } from '../ai/controller';
import type { GameConfig } from '../config';
import { drawAiMarkers } from './debug';
import type { DragState } from '../input/mouse';
import type { Box } from '../input/selection';
import { findPlanet } from '../sim/state';
import { capOf } from '../sim/upgrade';
import type { GameState, Planet, World } from '../sim/types';
import { drawDrag } from './drag';
import { drawBattle, drawFleet, drawRouteBattle } from './fleets';
import { relayFactor } from '../sim/types-effects';
import { drawPlanetUpgrade, drawTooltip, drawTowerRanges, drawUpgradeButtons } from './upgrades';
import type { UpgradeButton } from '../input/upgrade-buttons';
import type { FxSystem } from './fx';
import { theme } from './theme';
import { computeView, type View } from './view';
import { drawDemo, drawHighlight, type DemoAnimation } from './tutorial';

/** Keeps the top row (restart, menu) and the bottom row (seed) clear of planets. */
const VIEW_INSETS = { top: 64, right: 16, bottom: 48, left: 16 };
/** Planet names are drawn at a constant screen size. */
const LABEL_PX = 12;

export interface FrameInput {
  state: GameState;
  /** AI controllers whose intent is drawn (debug view), or empty. */
  debugAis: readonly AiController[];
  /** Selected planets and the selection box being dragged (REQ-N2.09). */
  selected: readonly string[];
  box: Box | null;
  /** Buttons of the open build menu (REQ-N5.11) and the effect sentence of the button under the pointer. */
  buttons: readonly UpgradeButton[];
  tooltip: { button: UpgradeButton; text: string } | null;
  drag: DragState | null;
  /** Fraction of the current tick already elapsed, for interpolation. */
  alpha: number;
  fx: FxSystem;
  nowMs: number;
  /** Tutorial: planet to highlight and a running hand demonstration (REQ-N7.05). */
  tutorial?: { target: string | null; demo: DemoAnimation | null };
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
    const { state, drag, alpha, fx, nowMs, debugAis, selected, box, buttons, tooltip } = frame;
    ctx.save();
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);
    this.drawRoutes(state);
    drawTowerRanges(ctx, state, this.config, view.scale);
    for (const planet of state.planets) {
      // Sources and selected planets pulse gently (a steady state, not a timed effect).
      const marked = selected.includes(planet.id) || drag?.sources.includes(planet.id);
      const select = fx.enabled && marked ? 1 + 0.05 * Math.sin(nowMs / 110) : 1;
      if (selected.includes(planet.id)) this.drawSelectionMark(planet);
      this.drawPlanet(planet, fx.planetScale(planet.id, nowMs) * select, fx.numberScale(planet.id, nowMs));
    }
    fx.draw(ctx, state, this.config, nowMs);
    for (const battle of state.battles) drawBattle(ctx, state, this.config, battle, nowMs);
    for (const fleet of state.fleets) {
      if (fleet.battleId !== null) continue;
      drawFleet(ctx, state, this.config, fleet, alpha, fx.fleetSpread(fleet.id, nowMs));
    }
    for (const battle of state.routeBattles) drawRouteBattle(ctx, state, battle, nowMs);
    if (drag) drawDrag(ctx, state, this.config, drag, fx.enabled, nowMs);
    if (box) this.drawBox(box);
    drawUpgradeButtons(ctx, buttons, view.scale);
    if (tooltip) drawTooltip(ctx, tooltip.button, tooltip.text, view.scale, this.world.width);
    const target = frame.tutorial?.target ? findPlanet(state, frame.tutorial.target) : undefined;
    if (target) drawHighlight(ctx, target.x, target.y, this.config.radiusBySize[target.size], view.scale, nowMs);
    if (frame.tutorial?.demo) drawDemo(ctx, frame.tutorial.demo, view.scale, nowMs);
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
    drawPlanetUpgrade(ctx, p, r0, this.view.scale, this.config.tickRate);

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

  /**
   * Routes: thin grey lines; routes inside one faction's network in its colour; routes a relay
   * boosts brighter and thicker (REQ-N5.12).
   */
  private drawRoutes(state: GameState): void {
    const { ctx } = this;
    for (const [a, b] of state.routes) {
      const p = findPlanet(state, a);
      const q = findPlanet(state, b);
      if (!p || !q) continue;
      const own = p.owner === q.owner && p.owner !== 'neutral';
      const boosted = own && relayFactor(state, this.config, a, b) > 1;
      ctx.strokeStyle = own ? theme.owner[p.owner] : theme.route;
      ctx.globalAlpha = boosted ? 0.95 : own ? 0.45 : 1;
      ctx.lineWidth = (boosted ? 4 : 2) / this.view.scale;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawSelectionMark(p: Planet): void {
    const { ctx } = this;
    ctx.strokeStyle = theme.selection;
    ctx.lineWidth = 2 / this.view.scale;
    ctx.setLineDash([6 / this.view.scale, 4 / this.view.scale]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, this.config.radiusBySize[p.size] + theme.ringGap + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private drawBox(box: Box): void {
    const { ctx } = this;
    const x = Math.min(box.x0, box.x1);
    const y = Math.min(box.y0, box.y1);
    const w = Math.abs(box.x1 - box.x0);
    const h = Math.abs(box.y1 - box.y0);
    ctx.fillStyle = theme.boxFill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = theme.selection;
    ctx.lineWidth = 1.5 / this.view.scale;
    ctx.strokeRect(x, y, w, h);
  }

  /** Thin ring filled in proportion to stock / cap; a closed ring means the planet is full. */
  private drawCapRing(p: Planet, r: number, color: string): void {
    const { ctx } = this;
    const ringR = r + theme.ringGap;
    const fill = Math.min(1, p.ships / capOf(p, this.config));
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
