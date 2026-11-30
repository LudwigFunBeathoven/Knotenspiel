import type { GameConfig, MapSize } from '../config';
import type { World } from '../sim/types';

/**
 * World size for a map size: the longest flight (seconds × fleet speed) spans
 * `routeShareOfDiagonal` of the diagonal; the aspect ratio is fixed.
 */
export function worldFor(size: MapSize, config: GameConfig): World {
  const { longestFlight } = config.mapGen.sizes[size];
  const diagonal = (longestFlight * config.fleetSpeed) / config.mapGen.routeShareOfDiagonal;
  const aspect = config.mapGen.aspect;
  const width = diagonal / Math.sqrt(1 + 1 / (aspect * aspect));
  return { width: Math.round(width), height: Math.round(width / aspect) };
}

export function diagonal(world: World): number {
  return Math.hypot(world.width, world.height);
}
