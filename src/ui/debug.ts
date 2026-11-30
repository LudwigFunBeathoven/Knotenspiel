import type { AiController } from '../ai/controller';
import type { Match } from '../game/match';
import { findPlanet } from '../sim/state';
import { injectStyle } from './style';

const LEVEL: Record<string, string> = { easy: 'Leicht', normal: 'Mittel', hard: 'Schwer' };

/** Text panel of the debug view: ticks per second, seed and each AI's current intent. */
export class DebugPanel {
  private readonly el: HTMLDivElement;
  private ticks = 0;
  private windowStart = 0;
  private tps = 0;

  constructor(root: HTMLElement) {
    injectStyle();
    this.el = document.createElement('div');
    this.el.className = 'kn-debug';
    root.append(this.el);
  }

  countTick(): void {
    this.ticks += 1;
  }

  update(match: Match, seed: number | null, nowMs: number): void {
    if (nowMs - this.windowStart >= 1000) {
      this.tps = (this.ticks * 1000) / (nowMs - this.windowStart || 1);
      this.ticks = 0;
      this.windowStart = nowMs;
    }
    const lines = [
      `Ticks/s ${this.tps.toFixed(1)}`,
      `Seed ${seed ?? '–'}`,
      `Tick ${match.state.tick}`,
      'Gelber Ring: Engpasswert · Dreieck: Front · Pfeil: Umverteilung',
    ];
    for (const ai of match.controllers) lines.push('', ...this.describe(match, ai));
    this.el.textContent = lines.join('\n');
  }

  private describe(match: Match, ai: AiController): string[] {
    const name = (id: string | null) => (id ? findPlanet(match.state, id)?.name ?? id : '–');
    const { targetId, planned, expected, threatIds, frontIds, transfers } = ai.intent;
    return [
      `KI ${ai.faction} (${LEVEL[ai.level]})`,
      `  Ziel      ${name(targetId)}`,
      `  geplant   ${targetId ? planned : '–'} Schiffe`,
      `  erwartet  ${targetId ? expected : '–'} Garnison`,
      `  Bedroht   ${threatIds.length ? threatIds.map(name).join(', ') : '–'}`,
      `  Front     ${frontIds.length} Planeten`,
      `  Umverteilt ${transfers.length ? transfers.map((t) => `${name(t.from)}→${name(t.to)} ${t.ships}`).join(', ') : '–'}`,
    ];
  }
}
