import type { GameConfig } from '../config';
import type { DragState } from '../input/mouse';
import { plan } from '../sim/routes';
import { sendCount } from '../sim/send';
import { findPlanet } from '../sim/state';
import type { GameState } from '../sim/types';
import { chargeCurve, markTimes } from '../input/gesture';
import { FX_DURATION } from './fx';
import { theme } from './theme';

/** Strength 0..1 of the stage pulse currently playing, if any. It coincides with the detent. */
function stagePulse(drag: DragState, config: GameConfig, nowMs: number): number {
  let strength = 0;
  for (const at of markTimes(chargeCurve(config))) {
    if (at > drag.chargedMs) continue;
    const t = (nowMs - (drag.startMs + at)) / FX_DURATION.pulse;
    if (t >= 0 && t < 1) strength = Math.max(strength, Math.sin(Math.PI * t));
  }
  return strength;
}

/** Small ticks on the charge track at the marks, so the detents can be aimed at. */
function drawMarkTicks(ctx: CanvasRenderingContext2D, x: number, y: number, ringR: number, marks: readonly number[]): void {
  ctx.strokeStyle = theme.chargeTick;
  ctx.lineWidth = 2;
  for (const m of marks) {
    const a = -Math.PI / 2 + m * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (ringR - 6), y + Math.sin(a) * (ringR - 6));
    ctx.lineTo(x + Math.cos(a) * (ringR + 6), y + Math.sin(a) * (ringR + 6));
    ctx.stroke();
  }
}

/** Line to the pointer, target ring, charge ring around the source and the ship count at the pointer. */
export function drawDrag(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  config: GameConfig,
  drag: DragState,
  fxEnabled: boolean,
  nowMs: number,
): void {
  const from = findPlanet(state, drag.sourceId);
  if (!from) return;
  const r = config.radiusBySize[from.size];
  const target = drag.targetId ? findPlanet(state, drag.targetId) : undefined;

  if (drag.frozen) {
    // With a target: the planned way (along routes, or a dotted line through open space).
    const way = target ? plan(state, config, from.owner, from.id, target.id) : undefined;
    const points = way ? [from, ...way.waypoints.map((id) => findPlanet(state, id)!)] : [from, { x: drag.x, y: drag.y }];
    ctx.setLineDash(way?.space ? [3, 7] : [10, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.dragLine;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    if (way) {
      ctx.font = `bold 13px ${theme.font}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.label;
      ctx.fillText(`${way.seconds.toFixed(1).replace('.', ',')} s`, (from.x + target!.x) / 2, (from.y + target!.y) / 2 - 10);
    }
  }

  if (target) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = theme.dragTarget;
    ctx.beginPath();
    ctx.arc(target.x, target.y, config.radiusBySize[target.size] + theme.chargeGap, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sources = drag.sources.map((id) => findPlanet(state, id)).filter((p): p is NonNullable<typeof p> => !!p);
  if (config.send.mode === 'charge') {
    const pulse = fxEnabled ? stagePulse(drag, config, nowMs) : 0;
    for (const src of sources) drawChargeRing(ctx, src.x, src.y, config.radiusBySize[src.size], src.owner, drag.share, pulse, fxEnabled, config);
  }

  // Count placement: above the charge ring while on the source, beside the target ring once
  // snapped to a target, otherwise next to the pointer. It never covers a planet's own number.
  const count = String(
    sources.filter((p) => p.id !== drag.targetId).reduce((sum, p) => sum + sendCount(p.ships, drag.share), 0),
  );
  const onSource = !drag.frozen;
  let x = drag.x + 16;
  let y = drag.y - 18;
  if (onSource) {
    x = from.x;
    y = from.y - r - theme.chargeGap - 20;
  } else if (target) {
    const rt = config.radiusBySize[target.size] + theme.chargeGap;
    x = target.x + rt * 0.75 + 6;
    y = target.y - rt * 0.75 - 6;
  }
  ctx.font = `bold 18px ${theme.font}`;
  ctx.textAlign = onSource ? 'center' : 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.background;
  ctx.strokeText(count, x, y);
  ctx.fillStyle = theme.text;
  ctx.fillText(count, x, y);
}

function drawChargeRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  owner: keyof typeof theme.owner,
  share: number,
  pulse: number,
  fxEnabled: boolean,
  config: GameConfig,
): void {
  const ringR = r + theme.chargeGap + pulse * 6;
  ctx.lineWidth = 5 + pulse * 5;
  ctx.strokeStyle = theme.chargeTrack;
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.stroke();
  drawMarkTicks(ctx, x, y, r + theme.chargeGap, config.charge.marks);
  ctx.lineWidth = 5 + pulse * 5;
  if (fxEnabled && share >= 1) {
    ctx.shadowColor = theme.owner[owner];
    ctx.shadowBlur = 18;
  }
  const start = -Math.PI / 2;
  ctx.strokeStyle = theme.charge;
  ctx.beginPath();
  ctx.arc(x, y, ringR, start, start + share * Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
}
