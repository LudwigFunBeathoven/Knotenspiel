import type { GameConfig } from '../config';
import type { UpgradeButton } from '../input/upgrade-buttons';
import type { BuildableType, GameState } from '../sim/types';
import { capitalOf } from '../sim/upgrade';

const NAME: Record<BuildableType, string> = { shipyard: 'Werft', fortress: 'Festung', relay: 'Relais' };
const num = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
const pct = (x: number) => `${Math.round(x * 100)} %`;

/** What a type does on a level, in one line (REQ-N5.11). */
export function typeEffect(config: GameConfig, type: BuildableType, level: number): string {
  const t = config.types;
  const i = Math.min(Math.max(1, level), 2) - 1;
  switch (type) {
    case 'shipyard':
      return `Werft St. ${level}: Produktion und Obergrenze +${pct(t.shipyard.production * level)}`;
    case 'fortress': {
      const rate = t.fortress.towerRate[i];
      const targets = t.fortress.towerTargets[Math.min(i, t.fortress.towerTargets.length - 1)];
      const spread = targets > 1 ? ` auf bis zu ${targets} Ziele` : '';
      return `Festung St. ${level}: Verteidiger kämpfen ×${num(t.fortress.strength[i])}, Turm ${num(rate)} ${rate === 1 ? 'Schiff' : 'Schiffe'}/s${spread} im Radius ${t.fortress.towerRange[i]}`;
    }
    case 'relay': {
      const reach = level >= 2 ? 'bis zwei Knoten weit' : 'am Relais';
      const attack = t.relay.attackFactor > 1 ? `, Angriffe von dort ×${num(t.relay.attackFactor)}` : '';
      return `Relais St. ${level}: eigene Routen ${reach} ×${num(t.relay.factor)} schneller${attack}`;
    }
  }
}

/** The sentence shown while the pointer rests on a menu button. */
export function effectText(config: GameConfig, state: GameState, b: UpgradeButton): string {
  switch (b.action) {
    case 'type':
      return typeEffect(config, b.target!, 1);
    case 'level':
      return typeEffect(config, b.target!, b.nextLevel);
    case 'change':
      return `Wechsel zu ${NAME[b.target!]}, doppelte Bauzeit · ${typeEffect(config, b.target!, b.nextLevel)}`;
    case 'open-change':
      return 'Typ wechseln: eine Stufe geht verloren (mindestens Stufe 1), doppelte Bauzeit';
    case 'capital-level': {
      const c = config.types.capital;
      return `Hauptplanet St. ${b.nextLevel}: Produktion +${pct(c.production * b.nextLevel)}, Obergrenze +${pct(c.cap * b.nextLevel)}`;
    }
    case 'relocate': {
      const owner = state.planets.find((p) => p.id === b.planetId)?.owner ?? 'neutral';
      return capitalOf(state, owner)
        ? 'Hauptplanet hierher (einmal je Partie): Typ und Stufen dieses Planeten und des alten Hauptplaneten entfallen'
        : 'Neuer Hauptplanet (Neuwahl nach Verlust): beginnt auf Stufe 0';
    }
  }
}
