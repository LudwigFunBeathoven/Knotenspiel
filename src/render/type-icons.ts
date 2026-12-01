import type { PlanetType } from '../sim/types';

/**
 * Type glyphs (REQ-N5.12), readable without text: gear = shipyard, shield = fortress,
 * antenna = relay, crown = capital. Drawn with the current fill and stroke style, centred on (x, y)
 * with half-size `s`.
 */
export function drawTypeIcon(ctx: CanvasRenderingContext2D, type: PlanetType, x: number, y: number, s: number): void {
  switch (type) {
    case 'shipyard':
      return gear(ctx, x, y, s);
    case 'fortress':
      return shield(ctx, x, y, s);
    case 'relay':
      return antenna(ctx, x, y, s);
    case 'capital':
      return crown(ctx, x, y, s);
    case 'none':
      return;
  }
}

function gear(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const teeth = 8;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? s : s * 0.72;
    const a0 = (i * Math.PI) / teeth;
    const a1 = ((i + 1) * Math.PI) / teeth;
    ctx.lineTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r);
    ctx.lineTo(x + Math.cos(a1) * r, y + Math.sin(a1) * r);
  }
  ctx.closePath();
  ctx.moveTo(x + s * 0.32, y);
  ctx.arc(x, y, s * 0.32, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
}

function shield(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.85, y - s * 0.65);
  ctx.lineTo(x + s * 0.75, y + s * 0.2);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.75, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 0.75, x - s * 0.75, y + s * 0.2);
  ctx.lineTo(x - s * 0.85, y - s * 0.65);
  ctx.closePath();
  ctx.fill();
}

function antenna(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const lw = Math.max(s * 0.16, 0.5);
  ctx.save();
  ctx.lineWidth = lw;
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineCap = 'round';
  // Mast with a base, and two radio arcs on each side.
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.2);
  ctx.lineTo(x, y + s);
  ctx.moveTo(x - s * 0.45, y + s);
  ctx.lineTo(x + s * 0.45, y + s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - s * 0.35, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  for (const r of [0.55, 0.9]) {
    ctx.beginPath();
    ctx.arc(x, y - s * 0.35, s * r, -Math.PI * 0.85, -Math.PI * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - s * 0.35, s * r, -Math.PI * 0.4, -Math.PI * 0.15);
    ctx.stroke();
  }
  ctx.restore();
}

function crown(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x - s, y + s * 0.6);
  ctx.lineTo(x - s, y - s * 0.5);
  ctx.lineTo(x - s * 0.5, y + s * 0.05);
  ctx.lineTo(x, y - s * 0.85);
  ctx.lineTo(x + s * 0.5, y + s * 0.05);
  ctx.lineTo(x + s, y - s * 0.5);
  ctx.lineTo(x + s, y + s * 0.6);
  ctx.closePath();
  ctx.fill();
}
