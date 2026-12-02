import { describe, expect, it } from 'vitest';
import { buildWhen, input, owns, playMission, sendWhen, waitFor, type Action } from './mission-helpers';

const M1: Action[] = [
  // Half the ships fall short of Vega's garrison …
  sendWhen(['home'], 'vega', 0.5),
  waitFor((s) => !s.fleets.some((f) => f.owner === 'player') && s.battles.length === 0),
  // … most of them take it.
  sendWhen(['home'], 'vega', 0.7, 22),
  waitFor((s) => owns(s, 'vega')),
  sendWhen(['vega'], 'deneb', 1, 16),
  waitFor((s) => owns(s, 'deneb')),
  sendWhen(['home', 'vega'], 'rigel', 0.6, 20),
  sendWhen(['deneb'], 'lyra', 0.5, 12),
  waitFor((s) => owns(s, 'lyra') && owns(s, 'rigel')),
  sendWhen(['home', 'vega', 'deneb', 'rigel', 'lyra'], 'enemy', 1, 60),
];

const M2: Action[] = [
  input({ type: 'menu-opened', planetId: 'home' }),
  buildWhen('home', 'capital-level'),
  waitFor((s) => s.planets.find((p) => p.id === 'home')!.level >= 1),
  buildWhen('home', 'capital-level'),
  waitFor((s) => s.fleets.some((f) => f.owner === 'enemy')),
  // After the first wave: ships to the hinterland, then the relocation there.
  waitFor((s) => !s.fleets.some((f) => f.owner === 'enemy') && s.battles.length === 0),
  sendWhen(['home'], 'haven', 0.6),
  waitFor((s) => !s.fleets.some((f) => f.owner === 'player')),
  buildWhen('haven', 'relocate'),
  waitFor((s) => s.planets.find((p) => p.id === 'haven')!.type === 'capital'),
  sendWhen(['home', 'haven'], 'enemy', 0.9, 80),
];

const level = (id: string) => (s: Parameters<Action>[0]) => s.planets.find((p) => p.id === id)!;
const M3: Action[] = [
  buildWhen('yard', 'type', 'shipyard'),
  waitFor((s) => level('yard')(s).type === 'shipyard'),
  buildWhen('choke', 'type', 'fortress'),
  waitFor((s) => level('choke')(s).type === 'fortress'),
  // Keep the chokepoint garrisoned while the first wave comes.
  sendWhen(['home'], 'choke', 0.8, 30),
  buildWhen('choke', 'level'),
  waitFor((s) => level('choke')(s).level >= 2),
  sendWhen(['home'], 'choke', 0.8, 30),
  buildWhen('post', 'type', 'relay'),
  waitFor((s) => level('post')(s).type === 'relay'),
  sendWhen(['home'], 'choke', 0.6, 20),
  sendWhen(['yard'], 'bastion', 1, 80),
  waitFor((s) => owns(s, 'bastion')),
  sendWhen(['choke', 'home', 'yard', 'bastion', 'post'], 'mid', 0.3, 60),
  waitFor((s) => owns(s, 'mid')),
  sendWhen(['choke', 'home', 'yard', 'bastion', 'post', 'mid'], 'enemy', 1, 220),
];

describe('model solutions (REQ-N7.12)', () => {
  it('mission 1 is won with every step in order', () => {
    const r = playMission(1, M1, 600);
    console.log('M1', r.result, r.seconds, r.stuckAt, r.run.steps.doneOrder());
    expect(r.result).toBe('won');
    expect(r.run.steps.doneOrder()).toEqual(['senden', 'erobern', 'anteil', 'routen', 'mehrere', 'sieg']);
  });

  it('mission 2 is won with every step in order', () => {
    const r = playMission(2, M2, 900);
    console.log('M2', r.result, r.seconds, r.stuckAt, r.run.steps.doneOrder(), r.match.state.planets.map((p) => `${p.id}:${p.owner}:${p.ships}:${p.type}${p.level}`).join(' '));
    expect(r.result).toBe('won');
    expect(r.run.steps.doneOrder()).toEqual(['baumenue', 'ausbau', 'stufe2', 'bedrohung', 'verlegen', 'sieg']);
  });

  it('mission 3 is won with every step in order', () => {
    const r = playMission(3, M3, 900);
    console.log('M3', r.result, r.seconds, r.stuckAt, r.run.steps.doneOrder(), r.run.facts.towerHits, r.match.state.planets.map((p) => `${p.id}:${p.owner}:${p.ships}:${p.type}${p.level}`).join(' '));
    expect(r.result).toBe('won');
    expect(r.run.steps.doneOrder()).toEqual(['werft', 'festung', 'turm', 'stufe2', 'relais', 'typ', 'sieg']);
  });
});
