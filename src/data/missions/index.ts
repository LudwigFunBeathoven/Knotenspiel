import type { MissionDef, MissionId } from '../../tutorial/types';
import m1 from './m1.json';
import m2 from './m2.json';
import m3 from './m3.json';

/**
 * The four tutorial missions (REQ-N7.06 to N7.09), declarative: map, opponent, steps with their
 * conditions and lines, script waves, locks. Lines name values only through `{placeholders}` filled
 * from the configuration (REQ-N7, section 2).
 */
export const MISSIONS: Record<MissionId, MissionDef> = {
  1: {
    id: 1,
    name: 'Erster Kontakt',
    summary: 'Flotten senden, Planeten erobern, Routen nutzen.',
    goal: 'Ziel: Erobere den gegnerischen Planeten',
    learnt: 'Du sendest Flotten, wählst den Anteil und eroberst über Routen.',
    minutes: 4,
    map: { json: m1 },
    enemy: { passive: true, produces: false },
    locks: { menu: true },
    waves: [],
    steps: [
      { id: 'senden', text: 'Halte deinen Planeten gedrückt und ziehe auf das Ziel.', done: { kind: 'sent' }, target: { planet: 'vega' }, demo: 'send' },
      { id: 'erobern', text: 'Mehr Schiffe als die Besatzung erobern den Planeten.', done: { kind: 'captured', from: 'neutral' }, target: { planet: 'vega' } },
      { id: 'anteil', text: 'Je länger du hältst, desto mehr Schiffe fliegen.', done: { kind: 'sent-share', min: 0.75 } },
      { id: 'routen', text: 'Schiffe fliegen über Routen, nie durch fremde Planeten.', done: { kind: 'captured', minHops: 2 }, target: { planet: 'deneb' } },
      { id: 'mehrere', text: 'Ziehe ein Rechteck um mehrere Planeten und sende aus allen.', done: { kind: 'sent-multi', min: 2 }, demo: 'box' },
      { id: 'sieg', text: 'Erobere den gegnerischen Planeten.', done: { kind: 'enemy-out' }, target: { planet: 'enemy' } },
    ],
    win: { kind: 'enemy-out' },
  },
  2: {
    id: 2,
    name: 'Heimatwelt',
    summary: 'Den Hauptplaneten ausbauen und ins Hinterland verlegen.',
    goal: 'Ziel: Halte stand und erobere den Gegner',
    learnt: 'Der Hauptplanet trägt deine Wirtschaft; im Hinterland ist er sicher.',
    minutes: 5,
    map: { json: m2 },
    owners: { haven: 'player' },
    enemy: { passive: true, produces: true },
    locks: { actions: ['capital-level', 'relocate'] },
    waves: [
      { when: { kind: 'capital-level', level: 2 }, delay: 25, at: 120, from: ['enemy'], to: 'home', share: 1 },
      { when: { kind: 'relocated' }, delay: 20, at: 300, from: ['enemy'], to: 'home', share: 0.8 },
    ],
    steps: [
      { id: 'baumenue', text: 'Klicke kurz auf deinen Hauptplaneten.', done: { kind: 'menu-opened', planet: 'capital' }, target: { capital: true }, demo: 'menu' },
      { id: 'ausbau', text: 'Ausbau kostet Schiffe und Zeit und hebt die Produktion.', done: { kind: 'capital-level', level: 1 }, target: { capital: true } },
      { id: 'stufe2', text: 'Jede Stufe dauert länger und bringt mehr.', done: { kind: 'capital-level', level: 2 }, target: { capital: true } },
      { id: 'bedrohung', text: 'Der Gegner greift an. Dein Hauptplanet liegt an der Front.', done: { kind: 'wave', index: 0 }, target: { planet: 'enemy' } },
      { id: 'verlegen', text: 'Verlege den Hauptplaneten ins Hinterland. Das geht nur einmal.', done: { kind: 'relocated' }, target: { planet: 'haven' } },
      { id: 'sieg', text: 'Halte stand und erobere den Gegner.', done: { kind: 'enemy-out' }, target: { planet: 'enemy' } },
    ],
    win: { kind: 'enemy-out' },
  },
  3: {
    id: 3,
    name: 'Spezialisierung',
    summary: 'Werft, Festung und Relais am richtigen Ort.',
    goal: 'Ziel: Erobere den gegnerischen Hauptplaneten',
    learnt: 'Werft im Hinterland, Festung am Engpass, Relais für schnelle Wege.',
    minutes: 7,
    map: { json: m3 },
    owners: { yard: 'player', post: 'player', choke: 'player', north: 'enemy', south: 'enemy' },
    enemy: { passive: true, produces: true },
    locks: {},
    waves: [
      { when: { kind: 'built', type: 'fortress', planet: 'choke' }, delay: 20, at: 150, from: ['enemy'], to: 'choke', share: 0.6 },
      { when: { kind: 'built', type: 'fortress', planet: 'choke', level: 2 }, delay: 15, at: 330, from: ['enemy', 'north', 'south'], to: 'choke', share: 0.6 },
    ],
    steps: [
      { id: 'werft', text: 'Eine Werft im Hinterland liefert mehr Schiffe.', done: { kind: 'built', type: 'shipyard' }, target: { planet: 'yard' } },
      { id: 'festung', text: 'Eine Festung am Engpass hält mit weniger Schiffen.', done: { kind: 'built', type: 'fortress', planet: 'choke' }, target: { planet: 'choke' } },
      { id: 'turm', text: 'Der Turm trifft jede Flotte in Reichweite.', done: { kind: 'tower-hits', min: 10 }, target: { planet: 'choke' } },
      {
        id: 'stufe2',
        text: 'Auf Stufe 2 trifft der Turm {towerTargets} Flotten zugleich.',
        done: { kind: 'all', of: [{ kind: 'built', type: 'fortress', planet: 'choke', level: 2 }, { kind: 'wave', index: 1 }, { kind: 'tower-hits', min: 20 }] },
        target: { planet: 'choke' },
      },
      { id: 'relais', text: 'Ein Relais beschleunigt Flüge in seinem Netz und Angriffe.', done: { kind: 'all', of: [{ kind: 'built', type: 'relay' }, { kind: 'relay-flight' }] }, target: { planet: 'post' } },
      { id: 'typ', text: 'Planeten mit Typ sind wertvoll und schwer zu nehmen.', done: { kind: 'captured', planet: 'bastion' }, target: { planet: 'bastion' } },
      { id: 'sieg', text: 'Erobere den gegnerischen Hauptplaneten.', done: { kind: 'enemy-capital-taken' }, target: { planet: 'enemy' } },
    ],
    win: { kind: 'enemy-capital-taken' },
  },
  4: {
    id: 4,
    name: 'Bewährung',
    summary: 'Eine ganze Partie gegen Leicht, mit einem Berater.',
    goal: 'Ziel: Besiege den Gegner',
    learnt: 'Du kennst alles, was eine Partie braucht. Viel Erfolg!',
    minutes: 12,
    map: { size: 'm', seed: 27 },
    enemy: { ai: 'easy' },
    locks: {},
    waves: [],
    steps: [],
    win: { kind: 'enemy-out' },
    advisor: true,
  },
};
