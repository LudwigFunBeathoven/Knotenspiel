import type { AiController } from '../ai/controller';
import type { Match } from '../game/match';
import { findPlanet } from '../sim/state';
import { injectStyle } from './style';

const LEVEL: Record<string, string> = { easy: 'Leicht', normal: 'Mittel', hard: 'Schwer' };
const KIND: Record<string, string> = { type: 'Typ', level: 'Stufe', change: 'Wechsel zu', 'capital-level': 'Hauptplanet-Stufe', relocate: 'Hauptplanet hierher' };
const TYPE: Record<string, string> = { shipyard: 'Werft', fortress: 'Festung', relay: 'Relais' };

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
      'Ausbau/Hauptplanet: Planet: Bau (Kosten/Wert je Schiff) [Wert je Typ, Schwer]',
    ];
    for (const ai of match.controllers) lines.push('', ...this.describe(match, ai));
    this.el.textContent = lines.join('\n');
  }

  private describe(match: Match, ai: AiController): string[] {
    const name = (id: string | null) => (id ? findPlanet(match.state, id)?.name ?? id : '–');
    const { targetId, planned, expected, threatIds, frontIds, transfers, upgrade, towers } = ai.intent;
    const what = (c: { kind: string; target?: string }) => `${KIND[c.kind] ?? c.kind}${c.target ? ` ${TYPE[c.target]}` : ''}`;
    const values = (v?: Partial<Record<string, number>>) => (v ? ` [${Object.entries(v).map(([t, x]) => `${TYPE[t]} ${x}`).join(' · ')}]` : '');
    const list = (items: { id: string; kind: string; target?: string; cost: number; score: number; values?: Partial<Record<string, number>> }[]) =>
      items.length ? items.map((c) => `${name(c.id)}: ${what(c)} (${c.cost}/${c.score})${values(c.values)}`).join(', ') : '–';
    const next = upgrade.ordered.length
      ? upgrade.ordered.map((o) => `${what(o)} ${name(o.id)}`).join(', ')
      : upgrade.waiting ? `spart für Hauptplanet ${name(upgrade.waiting)}` : upgrade.levels[0] ? `${what(upgrade.levels[0])} ${name(upgrade.levels[0].id)} (wartet)` : '–';
    return [
      `KI ${ai.faction} (${LEVEL[ai.level]})`,
      `  Ziel      ${name(targetId)}`,
      `  geplant   ${targetId ? planned : '–'} Schiffe`,
      `  erwartet  ${targetId ? expected : '–'} Garnison`,
      `  Bedroht   ${threatIds.length ? threatIds.map(name).join(', ') : '–'}`,
      `  Front     ${frontIds.length} Planeten`,
      `  Umverteilt ${transfers.length ? transfers.map((t) => `${name(t.from)}→${name(t.to)} ${t.ships}`).join(', ') : '–'}`,
      `  Ausbau    ${ai.upgrades ? list(upgrade.levels) : 'aus'}`,
      `  Hauptpl.  ${ai.upgrades ? list(upgrade.capital) : 'aus'}`,
      `  Nächster  ${ai.upgrades ? next : '–'}`,
      `  Türme     ${towers.length ? towers.map(name).join(', ') : '–'} (auf Angriffswegen: gemieden oder eingerechnet)`,
    ];
  }
}
