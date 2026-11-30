import type { GameConfig, MapSizeSpec } from '../config';
import type { Rng } from '../sim/rng';
import type { PlanetSize, World } from '../sim/types';
import { rotations, type Point } from './symmetry';
import { diagonal } from './world';

export type Role = 'start' | 'expansion' | 'neutral' | 'center';

/** A planet of the base sector before rotation: position, size and role. */
export interface SectorPlanet extends Point {
  size: PlanetSize;
  role: Role;
  /** Cluster index within the sector; -1 = the shared centre cluster. Absent on maps without clusters. */
  cluster?: number;
}

export class PlacementError extends Error {}

const TRIES = 400;

export function pickSize(rng: Rng, weights: Record<PlanetSize, number>): PlanetSize {
  const total = weights[1] + weights[2] + weights[3];
  let r = rng.next() * total;
  for (const s of [1, 2, 3] as const) {
    r -= weights[s];
    if (r < 0) return s;
  }
  return 3;
}

/** Total planet count within the range whose parity fits n-fold symmetry and the centre planet. */
export function pickCount(rng: Rng, spec: MapSizeSpec, n: number): number {
  const options: number[] = [];
  for (let c = spec.planets[0]; c <= spec.planets[1]; c++) {
    if ((c - (spec.center ? 1 : 0)) % n === 0) options.push(c);
  }
  if (options.length === 0) throw new PlacementError('no planet count fits the symmetry');
  return options[rng.int(0, options.length - 1)];
}

/**
 * Places sector planets so that every candidate fits together with all its rotated images; the
 * later rotation stage can then not create overlaps. Shared by the scattered and the cluster layout.
 */
export function makePlacer(world: World, n: number, config: GameConfig) {
  const g = config.mapGen;
  const radius = (s: PlanetSize) => config.radiusBySize[s];
  const placed: { p: Point; size: PlanetSize }[] = [];
  const sector: SectorPlanet[] = [];
  const centre = { x: world.width / 2, y: world.height / 2 };

  const fits = (p: Point, size: PlanetSize, images: Point[]): boolean => {
    const r = radius(size);
    for (const q of images) {
      if (q.x - r < g.edgeMargin || q.y - r < g.edgeMargin) return false;
      if (q.x + r > world.width - g.edgeMargin || q.y + r > world.height - g.edgeMargin) return false;
      for (const o of placed) {
        if (Math.hypot(q.x - o.p.x, q.y - o.p.y) < r + radius(o.size) + g.minGap) return false;
      }
    }
    for (let i = 1; i < images.length; i++) {
      if (Math.hypot(images[i].x - p.x, images[i].y - p.y) < 2 * r + g.minGap) return false;
    }
    return true;
  };

  const add = (p: Point, size: PlanetSize, role: Role, images: Point[], cluster?: number) => {
    for (const q of images) placed.push({ p: q, size });
    sector.push(cluster === undefined ? { ...p, size, role } : { ...p, size, role, cluster });
  };

  const tryPlace = (size: PlanetSize, role: Role, sample: () => Point, accept: (p: Point) => boolean = () => true, cluster?: number) => {
    for (let i = 0; i < TRIES; i++) {
      const p = sample();
      const images = rotations(p, world, n);
      if (accept(p) && fits(p, size, images)) {
        add(p, size, role, images, cluster);
        return p;
      }
    }
    throw new PlacementError(`could not place ${role} planet`);
  };

  return { sector, centre, diag: diagonal(world), add, tryPlace, radius };
}

/**
 * Stage 1 of the generator (scattered layout): places the planets of one sector uniformly with
 * minimum gaps.
 */
export function placeSector(rng: Rng, spec: MapSizeSpec, world: World, n: number, config: GameConfig): SectorPlanet[] {
  const g = config.mapGen;
  const { sector, centre, diag, add, tryPlace, radius } = makePlacer(world, n, config);

  const anywhere = () => ({ x: rng.range(0, world.width), y: rng.range(0, world.height) });

  if (spec.center) add(centre, g.centerPlanet.size, 'center', [centre]);
  // Start: far enough from the centre that the start planets are at least startMinDistance × diagonal apart.
  const minFromCentre = (g.startMinDistance * diag) / (2 * Math.sin(Math.PI / n));
  const start = tryPlace(config.start.size, 'start', anywhere, (p) => Math.hypot(p.x - centre.x, p.y - centre.y) >= minFromCentre);
  const rivalStart = rotations(start, world, n).slice(1);

  // Expansion: neutrals clearly closer to the own start than to any rival start.
  const nearStart = () => {
    const a = rng.range(0, 2 * Math.PI);
    const d = rng.range(radius(config.start.size) + 40, 0.3 * diag);
    return { x: start.x + Math.cos(a) * d, y: start.y + Math.sin(a) * d };
  };
  const isExpansion = (p: Point) => {
    const own = Math.hypot(p.x - start.x, p.y - start.y);
    return rivalStart.every((r) => own <= g.expansion.ratio * Math.hypot(p.x - r.x, p.y - r.y));
  };
  for (let i = 0; i < g.expansion.count; i++) {
    tryPlace(pickSize(rng, g.neutralSizeWeights), 'expansion', nearStart, isExpansion);
  }

  const total = pickCount(rng, spec, n);
  const perSector = (total - (spec.center ? 1 : 0)) / n;
  while (sector.filter((s) => s.role !== 'center').length < perSector) {
    tryPlace(pickSize(rng, g.neutralSizeWeights), 'neutral', anywhere);
  }
  return sector;
}
