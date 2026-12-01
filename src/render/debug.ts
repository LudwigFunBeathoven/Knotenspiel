import type { AiController } from '../ai/controller';
import { terrain } from '../ai/situation';
import type { GameConfig } from '../config';
import { findPlanet } from '../sim/state';
import { towerOf } from '../sim/tower';
import type { GameState } from '../sim/types';
import { theme } from './theme';

/**
 * Map markers of the debug view: chokepoint value as a grey ring (thicker = stronger chokepoint),
 * per AI a dashed ring on its target, a small triangle on its front planets, "!" on threatened
 * planets and arrows for planned redistributions.
 */
export function drawAiMarkers(ctx: CanvasRenderingContext2D, state: GameState, config: GameConfig, ais: readonly AiController[], scale: number): void {
  const { choke } = terrain(state);
  const top = Math.max(...choke, 1e-9);
  state.planets.forEach((p, i) => {
    if (choke[i] <= 0) return;
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.55)';
    ctx.lineWidth = (1 + 6 * (choke[i] / top)) / scale;
    ctx.beginPath();
    ctx.arc(p.x, p.y, config.radiusBySize[p.size] + 34, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (const ai of ais) {
    const color = theme.owner[ai.faction];
    const target = ai.intent.targetId ? findPlanet(state, ai.intent.targetId) : undefined;
    if (target) {
      ctx.setLineDash([4 / scale, 4 / scale]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 / scale;
      ctx.beginPath();
      ctx.arc(target.x, target.y, config.radiusBySize[target.size] + 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Tower ranges on the AI's attack ways (REQ-N5.20).
    for (const id of ai.intent.towers) {
      const p = findPlanet(state, id);
      const tower = p ? towerOf(p, config) : null;
      if (!p || !tower) continue;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3 / scale;
      ctx.setLineDash([10 / scale, 6 / scale]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, tower.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const id of ai.intent.frontIds) {
      const p = findPlanet(state, id);
      if (!p) continue;
      const r = config.radiusBySize[p.size];
      const s = 7 / scale;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x - r - 12, p.y - r - 12 - s);
      ctx.lineTo(p.x - r - 12 - s, p.y - r - 12 + s);
      ctx.lineTo(p.x - r - 12 + s, p.y - r - 12 + s);
      ctx.closePath();
      ctx.fill();
    }
    for (const id of ai.intent.threatIds) {
      const p = findPlanet(state, id);
      if (!p) continue;
      ctx.fillStyle = color;
      ctx.font = `bold ${16 / scale}px ${theme.font}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', p.x + config.radiusBySize[p.size] + 10, p.y - config.radiusBySize[p.size]);
    }
    for (const t of ai.intent.transfers) {
      const a = findPlanet(state, t.from);
      const b = findPlanet(state, t.to);
      if (!a || !b) continue;
      drawArrow(ctx, a.x, a.y, b.x, b.y, color, scale);
    }
  }
}

function drawArrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, scale: number): void {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const head = 10 / scale;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5 / scale;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * head, y1 - uy * head);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * head - uy * head * 0.6, y1 - uy * head + ux * head * 0.6);
  ctx.lineTo(x1 - ux * head + uy * head * 0.6, y1 - uy * head - ux * head * 0.6);
  ctx.closePath();
  ctx.fill();
}
