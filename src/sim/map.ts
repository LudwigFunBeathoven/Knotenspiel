import type { GameConfig } from '../config';
import { buildRoutes } from './routes';
import type { MapDef, Owner, PlanetDef, PlanetSize, Route } from './types';

export class MapError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MapError';
  }
}

const OWNERS: readonly Owner[] = ['player', 'enemy', 'neutral'];
const SIZES: readonly PlanetSize[] = [1, 2, 3];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePlanet(raw: unknown, index: number): PlanetDef {
  if (!isRecord(raw)) throw new MapError(`planet ${index}: not an object`);
  const { id, name, x, y, size, owner, ships, type, level } = raw;
  if (typeof id !== 'string' || id === '') throw new MapError(`planet ${index}: invalid id`);
  if (typeof name !== 'string') throw new MapError(`planet ${id}: invalid name`);
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
    throw new MapError(`planet ${id}: invalid position`);
  }
  if (!SIZES.includes(size as PlanetSize)) throw new MapError(`planet ${id}: size must be 1, 2 or 3`);
  if (!OWNERS.includes(owner as Owner)) throw new MapError(`planet ${id}: invalid owner`);
  if (typeof ships !== 'number' || !Number.isInteger(ships) || ships < 0) {
    throw new MapError(`planet ${id}: ships must be a non-negative integer`);
  }
  const def: PlanetDef = { id, name, x, y, size: size as PlanetSize, owner: owner as Owner, ships };
  if (type !== undefined) {
    // Preset types (REQ-N5.09): shipyard, fortress or relay on level 1–2, neutral planets only.
    if (type !== 'shipyard' && type !== 'fortress' && type !== 'relay') throw new MapError(`planet ${id}: invalid type`);
    if (owner !== 'neutral') throw new MapError(`planet ${id}: only neutral planets have a preset type`);
    if (level !== 1 && level !== 2) throw new MapError(`planet ${id}: preset level must be 1 or 2`);
    def.type = type;
    def.level = level;
  }
  return def;
}

/**
 * Parses and validates raw map data. Throws MapError on any violation.
 * Maps without a `world` entry use `config.world` (the practice map).
 */
export function parseMap(raw: unknown, config: GameConfig): MapDef {
  if (!isRecord(raw)) throw new MapError('map: not an object');
  if (!Array.isArray(raw.planets)) throw new MapError('map: planets must be an array');
  const name = typeof raw.name === 'string' ? raw.name : '';
  const planets = raw.planets.map(parsePlanet);
  let world = { ...config.world };
  if (raw.world !== undefined) {
    const w = raw.world;
    if (!isRecord(w) || typeof w.width !== 'number' || typeof w.height !== 'number' || w.width <= 0 || w.height <= 0) {
      throw new MapError('map: invalid world');
    }
    world = { width: w.width, height: w.height };
  }
  const routes = raw.routes === undefined ? buildRoutes(planets) : parseRoutes(raw.routes);
  const map = { name, world, planets, routes };
  validateMap(map, config);
  return map;
}

function parseRoutes(raw: unknown): Route[] {
  if (!Array.isArray(raw)) throw new MapError('map: routes must be an array');
  return raw.map((r, i) => {
    if (!Array.isArray(r) || r.length !== 2 || typeof r[0] !== 'string' || typeof r[1] !== 'string') {
      throw new MapError(`route ${i}: must be a pair of planet ids`);
    }
    return [r[0], r[1]] as Route;
  });
}

/** Structural checks shared by the loader and the generator. Throws MapError. */
export function validateMap(map: MapDef, config: GameConfig): void {
  const { planets } = map;

  const ids = new Set<string>();
  for (const p of planets) {
    if (ids.has(p.id)) throw new MapError(`duplicate planet id ${p.id}`);
    ids.add(p.id);
  }

  for (const [a, b] of map.routes) {
    if (!ids.has(a) || !ids.has(b) || a === b) throw new MapError(`route ${a}–${b} is invalid`);
  }

  const count = (owner: Owner) => planets.filter((p) => p.owner === owner).length;
  if (count('player') !== 1) throw new MapError('map needs exactly one player planet');
  if (count('enemy') !== 1) throw new MapError('map needs exactly one enemy planet');

  const { width, height } = map.world;
  for (const p of planets) {
    const r = config.radiusBySize[p.size];
    if (p.x - r < 0 || p.y - r < 0 || p.x + r > width || p.y + r > height) {
      throw new MapError(`planet ${p.id} lies outside the world`);
    }
  }

  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      const minDist = config.radiusBySize[a.size] + config.radiusBySize[b.size];
      if (Math.hypot(a.x - b.x, a.y - b.y) < minDist) {
        throw new MapError(`planets ${a.id} and ${b.id} overlap`);
      }
    }
  }
}
