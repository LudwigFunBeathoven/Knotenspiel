import type { UpgradeButton } from '../input/upgrade-buttons';
import type { GameConfig } from '../config';
import { towerOf } from '../sim/tower';
import type { GameState, Planet } from '../sim/types';
import { theme } from './theme';
import { drawTypeIcon } from './type-icons';

/**
 * Type marks of a planet, visible for every faction (REQ-N5.12): the type glyph as a badge on the
 * planet's rim (upper left, clear of the ship count), one dot per level above the planet, a gold
 * progress ring while building.
 */
export function drawPlanetUpgrade(ctx: CanvasRenderingContext2D, p: Planet, r: number, scale: number, tickRate: number): void {
  const px = 1 / scale;
  if (p.type !== 'none') {
    const badge = Math.max(9 * px, r * 0.3);
    const bx = p.x - r * Math.SQRT1_2;
    const by = p.y - r * Math.SQRT1_2;
    ctx.fillStyle = theme.buttonFill;
    ctx.strokeStyle = theme.upgrade;
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.arc(bx, by, badge, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.upgrade;
    drawTypeIcon(ctx, p.type, bx, by, badge * 0.62);
  }
  ctx.fillStyle = theme.upgrade;
  const top = p.y - r - theme.ringGap - 9 * px;
  for (let i = 0; i < p.level; i++) {
    const x = p.x + (i - (p.level - 1) / 2) * 11 * px;
    ctx.beginPath();
    ctx.arc(x, top, 3.5 * px, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.build) {
    const t = 1 - p.build.ticksLeft / p.build.totalTicks;
    // Seconds left next to the ring, so long builds on high levels stay readable (REQ-N6.07).
    ctx.font = `bold ${Math.round(11 * px)}px ${theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.ceil(p.build.ticksLeft / tickRate)} s`, p.x + r * Math.SQRT1_2 + 4 * px, p.y - r * Math.SQRT1_2);
    ctx.strokeStyle = theme.upgrade;
    ctx.lineWidth = 3 * px;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 3 * px, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
    ctx.stroke();
  }
}

/** Buttons of the open build menu (REQ-N5.11): glyph of the type, level or arrows, cost or progress. */
export function drawUpgradeButtons(ctx: CanvasRenderingContext2D, buttons: readonly UpgradeButton[], scale: number): void {
  const px = 1 / scale;
  for (const b of buttons) {
    ctx.globalAlpha = b.enabled || b.progress !== null ? 1 : 0.4;
    ctx.fillStyle = theme.buttonFill;
    ctx.strokeStyle = theme.upgrade;
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.upgrade;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const iconY = b.y - b.r * 0.3;
    const icon = b.r * 0.3;
    if (b.action === 'type' || b.action === 'change') drawTypeIcon(ctx, b.target!, b.x, iconY, icon);
    else if (b.action === 'relocate') drawTypeIcon(ctx, 'capital', b.x, iconY, icon);
    else if (b.action === 'open-change') {
      ctx.font = `bold ${Math.round(b.r * 0.62)}px ${theme.font}`;
      ctx.fillText('⇄', b.x, b.y);
    } else {
      ctx.font = `bold ${Math.round(b.r * 0.5)}px ${theme.font}`;
      ctx.fillText(`St. ${b.nextLevel}`, b.x, iconY);
    }
    if (b.action !== 'open-change') {
      ctx.fillStyle = theme.text;
      ctx.font = `${Math.round(b.r * 0.5)}px ${theme.font}`;
      // Cost and build time; while building the seconds left (REQ-N6.07).
      ctx.font = `${Math.round(b.r * 0.42)}px ${theme.font}`;
      ctx.fillText(b.progress !== null ? `noch ${b.seconds} s` : `${b.cost} · ${b.seconds} s`, b.x, b.y + b.r * 0.42);
    }
    if (b.progress !== null) {
      ctx.strokeStyle = theme.upgrade;
      ctx.lineWidth = 3 * px;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 3 * px, -Math.PI / 2, -Math.PI / 2 + b.progress * Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

/** Tower range of every fortress as a faint dashed circle in its owner's colour (REQ-N5.12). */
export function drawTowerRanges(ctx: CanvasRenderingContext2D, state: GameState, config: GameConfig, scale: number): void {
  const px = 1 / scale;
  ctx.lineWidth = 1.5 * px;
  ctx.setLineDash([5 * px, 5 * px]);
  for (const p of state.planets) {
    const tower = towerOf(p, config);
    if (!tower || tower.rate <= 0) continue;
    ctx.strokeStyle = theme.owner[p.owner];
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(p.x, p.y, tower.range, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

/** The effect sentence of a menu button, in a box above it, at a constant screen size (REQ-N5.11). */
export function drawTooltip(ctx: CanvasRenderingContext2D, b: UpgradeButton, text: string, scale: number, worldWidth: number): void {
  const px = 1 / scale;
  const size = 13 * px;
  ctx.font = `${size}px ${theme.font}`;
  const w = ctx.measureText(text).width + 16 * px;
  const h = size + 12 * px;
  const x = Math.min(Math.max(0, b.x - w / 2), worldWidth - w);
  const above = b.y - b.r - 10 * px - h;
  const y = above >= 0 ? above : b.y + b.r + 10 * px;
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = theme.buttonFill;
  ctx.strokeStyle = theme.upgrade;
  ctx.lineWidth = 1 * px;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
}
