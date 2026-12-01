import type { GameConfig, MapSize } from '../config';
import { MapError, validateMap } from '../sim/map';
import { createRng, deriveSeed, shuffled, type Rng } from '../sim/rng';
import { buildRoutes } from '../sim/routes';
import type { MapDef, Owner, PlanetDef, World } from '../sim/types';
import { STAR_NAMES } from './names';
import { buildClusterRoutes, placeClusterSector } from './clusters';
import { PlacementError, placeSector, type SectorPlanet } from './place';
import { assignPresets } from './presets';
import { checkRules } from './rules';
import { rotations } from './symmetry';
import { worldFor } from './world';

/** Number of factions; sets the rotational symmetry. Part 2 has one AI opponent. */
export const FACTIONS = 2;
const OWNERS: readonly Owner[] = ['player', 'enemy'];

export class GenerationError extends Error {}

interface RotatedPlanet extends SectorPlanet {
  /** Index of the planet in the base sector. */
  base: number;
  /** Rotation index (0 = base sector). */
  image: number;
}

/** Stage 2: rotates the base sector n times about the centre. The centre planet appears once. */
export function rotateSector(sector: SectorPlanet[], world: World, n: number): RotatedPlanet[] {
  const result: RotatedPlanet[] = [];
  sector.forEach((planet, base) => {
    if (planet.role === 'center') {
      result.push({ ...planet, base, image: 0 });
      return;
    }
    rotations(planet, world, n).forEach((p, image) => result.push({ ...planet, x: p.x, y: p.y, base, image }));
  });
  return result;
}

function garrisonFor(planet: SectorPlanet, rng: Rng, config: GameConfig): number {
  const g = config.mapGen;
  if (planet.role === 'start') return config.start.garrison;
  if (planet.role === 'center') return g.centerPlanet.garrison;
  return Math.max(1, Math.round(g.garrisonBase[planet.size] * rng.range(g.garrisonFactor[0], g.garrisonFactor[1])));
}

/**
 * Stage 3: owners, garrisons and names. A garrison is drawn once per sector planet and copied
 * to its images, so every faction faces the same targets.
 */
function assignValues(planets: RotatedPlanet[], sector: SectorPlanet[], rng: Rng, config: GameConfig): PlanetDef[] {
  const garrisons = sector.map((p) => garrisonFor(p, rng, config));
  const names = shuffled(STAR_NAMES, rng);
  return planets.map((p, i) => ({
    id: `p${i}`,
    name: names[i],
    x: p.x,
    y: p.y,
    size: p.size,
    owner: p.role === 'start' ? OWNERS[p.image] : 'neutral',
    ships: garrisons[p.base],
  }));
}

/** One pass of the pipeline: placement → rotation → values → routes → preset types → checks. Throws on any violation. */
function attempt(size: MapSize, seed: number, config: GameConfig): MapDef {
  const rng = createRng(seed);
  const world = worldFor(size, config);
  const spec = config.mapGen.sizes[size];
  const sector = spec.clusters
    ? placeClusterSector(rng, spec, spec.clusters, world, FACTIONS, config)
    : placeSector(rng, spec, world, FACTIONS, config);
  const rotated = rotateSector(sector, world, FACTIONS);
  const planets = assignValues(rotated, sector, rng, config);
  // Stage 4: route network; cluster maps link clusters by few long routes.
  const clusterOf = rotated.map((p) => (p.cluster === undefined ? '' : p.cluster < 0 ? 'centre' : `${p.cluster}/${p.image}`));
  const routes = spec.clusters ? buildClusterRoutes(planets, clusterOf) : buildRoutes(planets);
  const map: MapDef = { name: `${size}-${seed}`, world, planets, routes };
  // Stage 3b: preset types at chokepoints, cluster links and neutral clusters (REQ-N5.09); share 0
  // turns them off (bot runner `--no-presets`, REQ-N6.13).
  if (config.types.preset.share > 0) assignPresets(map, clusterOf, config, rng);
  validateMap(map, config);
  const violations = checkRules(map, spec, config);
  if (violations.length > 0) throw new MapError(violations.join('; '));
  return map;
}

/**
 * Generates a map for a size and seed. A map that breaks a rule is replaced by a new attempt with
 * a derived seed, at most `mapGen.maxAttempts` times. Same size and seed give the same map.
 */
export function generateMap(size: MapSize, seed: number, config: GameConfig): MapDef {
  let lastError = '';
  for (let i = 0; i < config.mapGen.maxAttempts; i++) {
    try {
      return attempt(size, i === 0 ? seed >>> 0 : deriveSeed(seed, i), config);
    } catch (e) {
      if (!(e instanceof PlacementError || e instanceof MapError)) throw e;
      lastError = e.message;
    }
  }
  throw new GenerationError(`no valid map for size ${size}, seed ${seed}: ${lastError}`);
}
