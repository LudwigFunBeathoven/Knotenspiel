import type { HistoryPoint } from '../game/match';
import { theme } from '../render/theme';
import type { Faction } from '../sim/types';

/** Draws total ships per faction over time (REQ-N2.06), so the turning point of the game is visible. */
export function drawHistory(canvas: HTMLCanvasElement, history: readonly HistoryPoint[], factions: readonly Faction[]): void {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx || history.length < 2) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 34, r: 8, t: 8, b: 20 };
  const tMax = history[history.length - 1].t || 1;
  const yMax = Math.max(10, ...history.flatMap((p) => factions.map((f) => p.ships[f])));
  const x = (t: number) => pad.l + (t / tMax) * (w - pad.l - pad.r);
  const y = (v: number) => h - pad.b - (v / yMax) * (h - pad.t - pad.b);

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.fillStyle = theme.label;
  ctx.font = `11px ${theme.font}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const v of [0, Math.round(yMax / 2), Math.round(yMax)]) {
    ctx.beginPath();
    ctx.moveTo(pad.l, y(v));
    ctx.lineTo(w - pad.r, y(v));
    ctx.stroke();
    ctx.fillText(String(v), pad.l - 6, y(v));
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('0:00', pad.l, h - pad.b + 5);
  const m = Math.floor(tMax / 60);
  const s = Math.floor(tMax % 60);
  ctx.fillText(`${m}:${String(s).padStart(2, '0')}`, w - pad.r - 12, h - pad.b + 5);

  for (const f of factions) {
    ctx.strokeStyle = theme.owner[f];
    ctx.lineWidth = 2;
    ctx.beginPath();
    history.forEach((p, i) => (i === 0 ? ctx.moveTo(x(p.t), y(p.ships[f])) : ctx.lineTo(x(p.t), y(p.ships[f]))));
    ctx.stroke();
  }
}
