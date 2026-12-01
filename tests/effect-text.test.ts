import { describe, expect, it } from 'vitest';
import { upgradeButtons } from '../src/input/upgrade-buttons';
import { effectText, typeEffect } from '../src/ui/effect-text';
import { config, newGame, planet } from './helpers';

const cfg = config();

describe('effect sentences of menu buttons (REQ-N5.11)', () => {
  it('describe each type per level', () => {
    expect(typeEffect(cfg, 'fortress', 2)).toBe('Festung St. 2: Verteidiger kämpfen ×1,5, Turm 1 Schiff/s im Radius 140');
    expect(typeEffect(cfg, 'fortress', 1)).toBe('Festung St. 1: Verteidiger kämpfen ×1,25, Turm 0,5 Schiffe/s im Radius 100');
    expect(typeEffect(cfg, 'shipyard', 2)).toBe('Werft St. 2: Produktion und Obergrenze +100 %');
    expect(typeEffect(cfg, 'relay', 1)).toBe('Relais St. 1: eigene Routen am Relais ×1,5 schneller');
  });

  it('exist for every button of every menu', () => {
    const state = newGame();
    Object.assign(planet(state, 'neutral-a'), { owner: 'player', ships: 100 });
    Object.assign(planet(state, 'neutral-b'), { owner: 'player', ships: 100, type: 'relay', level: 1 });
    const menus = [
      upgradeButtons(state, cfg, 'home', 'player', 48, 20),
      upgradeButtons(state, cfg, 'neutral-a', 'player', 48, 20),
      upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20),
      upgradeButtons(state, cfg, 'neutral-b', 'player', 48, 20, true),
    ];
    const texts = menus.flat().map((b) => effectText(cfg, state, b));
    expect(texts.every((t) => t.length > 10)).toBe(true);
    expect(texts).toContain('Hauptplanet St. 1: Produktion +50 %, Obergrenze +100 %');
    expect(texts.some((t) => t.startsWith('Hauptplanet hierher'))).toBe(true);
    expect(texts.some((t) => t.startsWith('Wechsel zu Festung'))).toBe(true);
  });
});
