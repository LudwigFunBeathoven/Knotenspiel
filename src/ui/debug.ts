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
      'Ausbau/Hauptstadt: Planet (Kosten/Wert)',
    ];
    for (const ai of match.controllers) lines.push('', ...this.describe(match, ai));
    this.el.textContent = lines.join('\n');
  }

  private describe(match: Match, ai: AiController): string[] {
    const name = (id: string | null) => (id ? findPlanet(match.state, id)?.name ?? id : '–');
    const { targetId, planned, expected, threatIds, frontIds, transfers, upgrade } = ai.intent;
    const list = (items: { id: string; cost: number; score: number }[]) =>
      items.length ? items.map((c) => `${name(c.id)} (${c.cost}/${c.score})`).join(', ') : '–';
    const kind = (k: string) => (k === 'capital' ? 'Hauptstadt' : 'Stufe');
    const next = upgrade.ordered.length
      ? upgrade.ordered.map((o) => `${kind(o.kind)} ${name(o.id)}`).join(', ')
      : upgrade.waiting ? `spart für Hauptstadt ${name(upgrade.waiting)}` : upgrade.levels[0] ? `Stufe ${name(upgrade.levels[0].id)} (wartet)` : '–';
    return [
      `KI ${ai.faction} (${LEVEL[ai.level]})`,
      `  Ziel      ${name(targetId)}`,
      `  geplant   ${targetId ? planned : '–'} Schiffe`,
      `  erwartet  ${targetId ? expected : '–'} Garnison`,
      `  Bedroht   ${threatIds.length ? threatIds.map(name).join(', ') : '–'}`,
      `  Front     ${frontIds.length} Planeten`,
      `  Umverteilt ${transfers.length ? transfers.map((t) => `${name(t.from)}→${name(t.to)} ${t.ships}`).join(', ') : '–'}`,
      `  Ausbau    ${ai.upgrades ? list(upgrade.levels) : 'aus'}`,
      `  Hauptst.  ${ai.upgrades ? list(upgrade.capital) : 'aus'}`,
      `  Nächster  ${ai.upgrades ? next : '–'}`,
    ];
  }
}
