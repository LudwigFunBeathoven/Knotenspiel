import type { ClusterSpec, GameConfig, MapSizeSpec } from '../config';
import type { Rng } from '../sim/rng';
import type { PlanetDef, Route, World } from '../sim/types';
import { makePlacer, pickCount, pickSize, PlacementError, type SectorPlanet } from './place';
import { rotations, type Point } from './symmetry';

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const TRIES = 400;

/**
 * Stage 1 of the generator, cluster layout (map experiment): per sector a home cluster around the
 * start planet and neutral clusters, plus a shared centre cluster around the centre planet. Cluster
 * centres keep `spacing` apart (also from their rotated images), so clusters read as groups.
 */
export function placeClusterSector(rng: Rng, spec: MapSizeSpec, cs: ClusterSpec, world: World, n: number, config: GameConfig): SectorPlanet[] {
  const g = config.mapGen;
  const { sector, centre, diag, add, tryPlace } = makePlacer(world, n, config);
  const total = pickCount(rng, spec, n);
  const perSector = (total - 1) / n;

  // Cluster centres: centre cluster at the middle, home cluster far from it, neutral clusters elsewhere.
  const centres: Point[] = [centre];
  const free = (p: Point) => rotations(p, world, n).every((q, i) => centres.every((c) => dist(q, c) >= cs.spacing) && (i === 0 || dist(q, p) >= cs.spacing));
  const inside = (p: Point) => p.x >= cs.radius * 0.6 && p.y >= cs.radius * 0.6 && p.x <= world.width - cs.radius * 0.6 && p.y <= world.height - cs.radius * 0.6;
  const pickCentre = (accept: (p: Point) => boolean): Point => {
    for (let i = 0; i < TRIES; i++) {
      const p = { x: rng.range(0, world.width), y: rng.range(0, world.height) };
      if (inside(p) && free(p) && accept(p)) {
        centres.push(...rotations(p, world, n));
        return p;
      }
    }
    throw new PlacementError('could not place a cluster centre');
  };
  const minFromCentre = (g.startMinDistance * diag) / (2 * Math.sin(Math.PI / n)) + cs.radius * 0.5;
  const home = pickCentre((p) => dist(p, centre) >= minFromCentre);
  const neutral: Point[] = [];
  for (let k = 0; k < cs.neutralPerSector; k++) neutral.push(pickCentre(() => true));

  const around = (c: Point, r: number) => () => {
    const a = rng.range(0, 2 * Math.PI);
    const d = Math.sqrt(rng.next()) * r;
    return { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d };
  };

  // Centre cluster (index -1): the big centre planet plus a few planets around it.
  add(centre, g.centerPlanet.size, 'center', [centre], -1);
  for (let k = 0; k < cs.centrePerSector; k++) {
    tryPlace(pickSize(rng, g.neutralSizeWeights), 'neutral', around(centre, cs.radius), () => true, -1);
  }
  // Home cluster (index 0): start near its middle, expansion planets around it.
  const start = tryPlace(config.start.size, 'start', around(home, cs.radius * 0.4), (p) => dist(p, centre) >= minFromCentre - cs.radius * 0.5, 0);
  const rivals = rotations(start, world, n).slice(1);
  const extra = rng.int(cs.homeExtra[0], cs.homeExtra[1]);
  const expansion = (p: Point) => rivals.every((r) => dist(p, start) <= g.expansion.ratio * dist(p, r));
  for (let k = 0; k < extra; k++) tryPlace(pickSize(rng, g.neutralSizeWeights), 'expansion', around(home, cs.radius), expansion, 0);

  // Neutral clusters (index 1…): the remaining planets, spread evenly.
  const left = perSector - 1 - extra - cs.centrePerSector;
  if (left < 2 * neutral.length) throw new PlacementError('too few planets for the neutral clusters');
  for (let k = 0; k < left; k++) {
    const c = k % neutral.length;
    tryPlace(pickSize(rng, g.neutralSizeWeights), 'neutral', around(neutral[c], cs.radius), () => true, 1 + c);
  }
  return sector;
}

/**
 * Route network of a cluster map: inside a cluster the Gabriel graph of its planets; between
 * clusters one route per neighbouring pair (Gabriel graph of the cluster centroids), joining the
 * closest two planets. Few long routes between dense groups.
 */
export function buildClusterRoutes(planets: readonly PlanetDef[], clusterOf: readonly string[]): Route[] {
  const routes: Route[] = [];
  const n = planets.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (clusterOf[i] !== clusterOf[j]) continue;
      const mid = { x: (planets[i].x + planets[j].x) / 2, y: (planets[i].y + planets[j].y) / 2 };
      const d = dist(planets[i], planets[j]);
      if (!planets.some((r, k) => k !== i && k !== j && dist(mid, r) < d / 2 - 1e-9)) routes.push([planets[i].id, planets[j].id]);
    }
  }
  const keys = [...new Set(clusterOf)].sort();
  const centroid = new Map(
    keys.map((k) => {
      const members = planets.filter((_, i) => clusterOf[i] === k);
      return [k, { x: members.reduce((s, p) => s + p.x, 0) / members.length, y: members.reduce((s, p) => s + p.y, 0) / members.length }];
    }),
  );
  for (let a = 0; a < keys.length; a++) {
    for (let b = a + 1; b < keys.length; b++) {
      const ca = centroid.get(keys[a])!;
      const cb = centroid.get(keys[b])!;
      const mid = { x: (ca.x + cb.x) / 2, y: (ca.y + cb.y) / 2 };
      const d = dist(ca, cb);
      if (keys.some((k, c) => c !== a && c !== b && dist(mid, centroid.get(k)!) < d / 2 - 1e-9)) continue;
      let best: Route | null = null;
      let bestD = Infinity;
      planets.forEach((p, i) => {
        if (clusterOf[i] !== keys[a]) return;
        planets.forEach((q, j) => {
          if (clusterOf[j] !== keys[b]) return;
          const pq = dist(p, q);
          if (pq < bestD - 1e-9) {
            bestD = pq;
            best = [p.id, q.id];
          }
        });
      });
      if (best) routes.push(best);
    }
  }
  return routes;
}
