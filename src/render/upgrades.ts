import type { UpgradeButton } from '../input/upgrade-buttons';
import type { Planet } from '../sim/types';
import { theme } from './theme';
import { drawTypeIcon } from './type-icons';

/**
 * Type marks of a planet, visible for every faction (REQ-N5.12): the type glyph inside the planet
 * above the ship count, one dot per level above the planet, a gold progress ring while building.
 */
export function drawPlanetUpgrade(ctx: CanvasRenderingContext2D, p: Planet, r: number, scale: number): void {
  const px = 1 / scale;
  ctx.fillStyle = theme.upgrade;
  if (p.type !== 'none') {
    ctx.globalAlpha = 0.9;
    drawTypeIcon(ctx, p.type, p.x, p.y - r * 0.58, Math.max(r * 0.2, 5 * px));
    ctx.globalAlpha = 1;
  }
  const top = p.y - r - theme.ringGap - 9 * px;
  for (let i = 0; i < p.level; i++) {
    const x = p.x + (i - (p.level - 1) / 2) * 11 * px;
    ctx.beginPath();
    ctx.arc(x, top, 3.5 * px, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.build) {
    const t = 1 - p.build.ticksLeft / p.build.totalTicks;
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
      ctx.fillText(b.progress !== null ? `${Math.round(b.progress * 100)} %` : String(b.cost), b.x, b.y + b.r * 0.42);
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
