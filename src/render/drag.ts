import type { GameConfig } from '../config';
import type { DragState } from '../input/mouse';
import { sendCount } from '../sim/send';
import { findPlanet } from '../sim/state';
import type { GameState } from '../sim/types';
import { FX_DURATION } from './fx';
import { theme } from './theme';

/** Charging time in ms at which the share crosses `level`. */
function crossingMs(level: number, config: GameConfig): number {
  const { min, time } = config.charge;
  return ((level - min) / (1 - min)) * time * 1000;
}

/** Strength 0..1 of the stage pulse currently playing, if any. */
function stagePulse(drag: DragState, config: GameConfig, nowMs: number): number {
  let strength = 0;
  for (const level of config.charge.pulses) {
    const at = crossingMs(level, config);
    if (at > drag.chargedMs) continue;
    const t = (nowMs - (drag.startMs + at)) / FX_DURATION.pulse;
    if (t >= 0 && t < 1) strength = Math.max(strength, 1 - t);
  }
  return strength;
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
  }

  if (target) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = theme.dragTarget;
    ctx.beginPath();
    ctx.arc(target.x, target.y, config.radiusBySize[target.size] + theme.chargeGap, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (config.send.mode === 'charge') {
    const pulse = fxEnabled ? stagePulse(drag, config, nowMs) : 0;
    const ringR = r + theme.chargeGap + pulse * 4;
    ctx.lineWidth = 5 + pulse * 3;
    ctx.strokeStyle = theme.chargeTrack;
    ctx.beginPath();
    ctx.arc(from.x, from.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    const full = drag.share >= 1;
    if (fxEnabled && full) {
      ctx.shadowColor = theme.owner[from.owner];
      ctx.shadowBlur = 18;
    }
    const start = -Math.PI / 2;
    ctx.strokeStyle = theme.charge;
    ctx.beginPath();
    ctx.arc(from.x, from.y, ringR, start, start + drag.share * Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Count placement: above the charge ring while on the source, beside the target ring once
  // snapped to a target, otherwise next to the pointer. It never covers a planet's own number.
  const count = String(sendCount(from.ships, drag.share));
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
