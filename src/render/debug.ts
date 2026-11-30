import type { AiController } from '../ai/controller';
import type { GameConfig } from '../config';
import { findPlanet } from '../sim/state';
import type { GameState } from '../sim/types';
import { theme } from './theme';

/** Map markers of the debug view: dashed ring on each AI's target, "!" on planets it sees threatened. */
export function drawAiMarkers(ctx: CanvasRenderingContext2D, state: GameState, config: GameConfig, ais: readonly AiController[], scale: number): void {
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
    for (const id of ai.intent.threatIds) {
      const p = findPlanet(state, id);
      if (!p) continue;
      ctx.fillStyle = color;
      ctx.font = `bold ${16 / scale}px ${theme.font}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', p.x + config.radiusBySize[p.size] + 10, p.y - config.radiusBySize[p.size]);
    }
  }
}
