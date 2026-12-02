import type { Demo } from '../tutorial/types';
import { theme } from './theme';

/** A gesture shown once by a translucent hand (REQ-N7.05, principle 4); world units. */
export interface DemoAnimation {
  kind: Demo;
  from: { x: number; y: number };
  to: { x: number; y: number };
  startMs: number;
  durationMs: number;
}

export const DEMO_MS: Record<Demo, number> = { send: 2600, box: 2400, menu: 1800 };

/** Pulsing ring around the highlighted planet (REQ-N7.05, principle 3); no dimming. */
export function drawHighlight(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, scale: number, nowMs: number): void {
  const px = 1 / scale;
  const pulse = 0.5 + 0.5 * Math.sin(nowMs / 220);
  ctx.save();
  ctx.strokeStyle = theme.upgrade;
  ctx.globalAlpha = 0.45 + 0.45 * pulse;
  ctx.lineWidth = 3 * px;
  ctx.beginPath();
  ctx.arc(x, y, radius + (14 + 8 * pulse) * px, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * The hand of a demonstration: press and hold on the source, drag to the target, release (send);
 * draw a rectangle (box); two short taps (menu). Drawing only; it never issues a command.
 */
export function drawDemo(ctx: CanvasRenderingContext2D, demo: DemoAnimation, scale: number, nowMs: number): void {
  const t = Math.min(1, Math.max(0, (nowMs - demo.startMs) / demo.durationMs));
  const px = 1 / scale;
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const ease = (k: number) => k * k * (3 - 2 * k);
  let x = demo.from.x;
  let y = demo.from.y;
  let pressed = false;
  ctx.save();
  ctx.strokeStyle = theme.text;
  ctx.fillStyle = theme.text;
  if (demo.kind === 'send') {
    // 0–0.4 hold (charge ring grows), 0.4–0.85 drag, then release.
    pressed = t < 0.85;
    const k = ease(Math.min(1, Math.max(0, (t - 0.4) / 0.45)));
    x = lerp(demo.from.x, demo.to.x, k);
    y = lerp(demo.from.y, demo.to.y, k);
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2 * px;
    ctx.beginPath();
    ctx.arc(demo.from.x, demo.from.y, (12 + 20 * Math.min(1, t / 0.4)) * px, 0, Math.PI * 2);
    ctx.stroke();
    if (t > 0.4) {
      ctx.setLineDash([6 * px, 5 * px]);
      ctx.beginPath();
      ctx.moveTo(demo.from.x, demo.from.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  } else if (demo.kind === 'box') {
    pressed = t < 0.9;
    const k = ease(Math.min(1, t / 0.8));
    x = lerp(demo.from.x, demo.to.x, k);
    y = lerp(demo.from.y, demo.to.y, k);
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.5 * px;
    ctx.strokeRect(Math.min(demo.from.x, x), Math.min(demo.from.y, y), Math.abs(x - demo.from.x), Math.abs(y - demo.from.y));
  } else {
    // Two short taps.
    pressed = (t > 0.2 && t < 0.35) || (t > 0.6 && t < 0.75);
  }
  drawHand(ctx, x, y, px, pressed);
  ctx.restore();
}

/** A simple hand: a fingertip disc with a short stem, translucent. */
function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, px: number, pressed: boolean): void {
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = theme.text;
  ctx.beginPath();
  ctx.arc(x, y, (pressed ? 9 : 11) * px, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x + 2 * px, y + 4 * px, 16 * px, 26 * px, 7 * px);
  ctx.fill();
  if (pressed) {
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = theme.upgrade;
    ctx.beginPath();
    ctx.arc(x, y, 18 * px, 0, Math.PI * 2);
    ctx.stroke();
  }
}
