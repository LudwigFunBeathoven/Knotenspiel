import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import mapData from '../src/data/map-01.json';
import { MapError, parseMap } from '../src/sim/map';
import { createGame } from '../src/sim/state';

type RawPlanet = (typeof mapData.planets)[number];

function withPlanets(planets: unknown[]): unknown {
  return { name: 'test', planets };
}

it('uses the config world unless the map names its own', () => {
  expect(parseMap(mapData, defaultConfig).world).toEqual(defaultConfig.world);
  const own = parseMap({ ...mapData, world: { width: 2000, height: 1000 } }, defaultConfig);
  expect(own.world).toEqual({ width: 2000, height: 1000 });
  expect(() => parseMap({ ...mapData, world: { width: -1, height: 5 } }, defaultConfig)).toThrow(MapError);
});

const base: RawPlanet[] = mapData.planets;

describe('parseMap', () => {
  it('accepts the shipped map with four planets', () => {
    const map = parseMap(mapData, defaultConfig);
    expect(map.planets).toHaveLength(4);
    expect(map.planets.map((p) => p.owner).sort()).toEqual(['enemy', 'neutral', 'neutral', 'player']);
  });

  it('rejects a map without a player planet', () => {
    const planets = base.map((p) => (p.owner === 'player' ? { ...p, owner: 'neutral' } : p));
    expect(() => parseMap(withPlanets(planets), defaultConfig)).toThrow(/exactly one player/);
  });

  it('rejects a map with two player planets', () => {
    const planets = base.map((p) => (p.id === 'neutral-a' ? { ...p, owner: 'player' } : p));
    expect(() => parseMap(withPlanets(planets), defaultConfig)).toThrow(/exactly one player/);
  });

  it('rejects a preset type on an owned planet and invalid preset values (REQ-N5.09)', () => {
    const owned = base.map((p) => (p.id === 'home' ? { ...p, type: 'fortress', level: 1 } : p));
    expect(() => parseMap(withPlanets(owned), defaultConfig)).toThrow(/only neutral planets/);
    const level = base.map((p) => (p.id === 'neutral-a' ? { ...p, type: 'relay', level: 3 } : p));
    expect(() => parseMap(withPlanets(level), defaultConfig)).toThrow(/preset level/);
    const type = base.map((p) => (p.id === 'neutral-a' ? { ...p, type: 'capital', level: 1 } : p));
    expect(() => parseMap(withPlanets(type), defaultConfig)).toThrow(/invalid type/);
  });

  it('rejects a map without exactly one enemy planet', () => {
    const none = base.map((p) => (p.owner === 'enemy' ? { ...p, owner: 'neutral' } : p));
    const two = base.map((p) => (p.id === 'neutral-a' ? { ...p, owner: 'enemy' } : p));
    expect(() => parseMap(withPlanets(none), defaultConfig)).toThrow(/exactly one enemy/);
    expect(() => parseMap(withPlanets(two), defaultConfig)).toThrow(/exactly one enemy/);
  });

  it('rejects overlapping planets', () => {
    const planets = base.map((p) => (p.id === 'neutral-a' ? { ...p, x: 230, y: 470 } : p));
    expect(() => parseMap(withPlanets(planets), defaultConfig)).toThrow(/overlap/);
  });

  it('accepts planets that just touch', () => {
    // home radius 40 + neutral-a radius 28 = 68
    const planets = base.map((p) => (p.id === 'neutral-a' ? { ...p, x: 268, y: 450 } : p));
    expect(() => parseMap(withPlanets(planets), defaultConfig)).not.toThrow();
  });

  it('rejects invalid size, owner, ships and duplicate ids', () => {
    const patch = (change: Partial<Record<keyof RawPlanet, unknown>>) =>
      base.map((p) => (p.id === 'neutral-b' ? { ...p, ...change } : p));
    expect(() => parseMap(withPlanets(patch({ size: 4 })), defaultConfig)).toThrow(MapError);
    expect(() => parseMap(withPlanets(patch({ owner: 'pirate' })), defaultConfig)).toThrow(MapError);
    expect(() => parseMap(withPlanets(patch({ ships: -1 })), defaultConfig)).toThrow(MapError);
    expect(() => parseMap(withPlanets(patch({ id: 'home' })), defaultConfig)).toThrow(/duplicate/);
  });

  it('rejects planets outside the world', () => {
    const planets = base.map((p) => (p.id === 'enemy' ? { ...p, x: 1590 } : p));
    expect(() => parseMap(withPlanets(planets), defaultConfig)).toThrow(/outside/);
  });

  it('rejects non-object input', () => {
    expect(() => parseMap(null, defaultConfig)).toThrow(MapError);
    expect(() => parseMap({ planets: 'x' }, defaultConfig)).toThrow(MapError);
  });
});

describe('createGame', () => {
  it('copies planets so the map stays untouched', () => {
    const map = parseMap(mapData, defaultConfig);
    const state = createGame(map);
    state.planets[0].ships = 999;
    expect(map.planets[0].ships).not.toBe(999);
    expect(state.tick).toBe(0);
  });
});
