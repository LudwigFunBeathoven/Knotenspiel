import type { UpgradeButton } from '../input/upgrade-buttons';
import type { Planet } from '../sim/types';
import { theme } from './theme';

function star(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : outer * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Upgrade marks of a planet, visible for every faction (REQ-N4.08): one dot per level above the
 * planet, a star for the capital, a gold progress ring while building.
 */
export function drawPlanetUpgrade(ctx: CanvasRenderingContext2D, p: Planet, r: number, scale: number): void {
  const px = 1 / scale;
  ctx.fillStyle = theme.upgrade;
  const top = p.y - r - theme.ringGap - 9 * px;
  for (let i = 0; i < p.level; i++) {
    const x = p.x + (i - (p.level - 1) / 2) * 11 * px + (p.capital ? 14 * px : 0);
    ctx.beginPath();
    ctx.arc(x, top, 3.5 * px, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.capital) star(ctx, p.x - (p.level > 0 ? 10 * px : 0), top, 8 * px);
  if (p.build) {
    const t = 1 - p.build.ticksLeft / p.build.totalTicks;
    ctx.strokeStyle = theme.upgrade;
    ctx.lineWidth = 3 * px;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 3 * px, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
    ctx.stroke();
  }
}

/** Upgrade buttons next to the hovered planet (REQ-N4.07). */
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
    if (b.kind === 'capital') star(ctx, b.x, b.y - b.r * 0.3, b.r * 0.38);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (b.kind === 'level') {
      ctx.font = `bold ${Math.round(b.r * 0.5)}px ${theme.font}`;
      ctx.fillText(`St. ${b.nextLevel}`, b.x, b.y - b.r * 0.28);
    }
    ctx.fillStyle = theme.text;
    ctx.font = `${Math.round(b.r * 0.5)}px ${theme.font}`;
    ctx.fillText(b.progress !== null ? `${Math.round(b.progress * 100)} %` : String(b.cost), b.x, b.y + b.r * 0.38);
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
