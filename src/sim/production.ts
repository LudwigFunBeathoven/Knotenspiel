import type { GameConfig } from '../config';
import type { GameState, Planet } from './types';

// Guards against float drift when summing per-tick fractions such as 0.0125.
const EPSILON = 1e-9;

function produces(planet: Planet, config: GameConfig): boolean {
  if (planet.owner === 'player') return true;
  if (planet.owner === 'enemy') return config.enemyProduces;
  return false;
}

/** Advances production on all planets by one tick. Mutates the state. */
export function produce(state: GameState, config: GameConfig): void {
  for (const planet of state.planets) {
    if (!produces(planet, config)) continue;
    const cap = config.capBySize[planet.size];
    if (planet.ships >= cap) {
      planet.productionProgress = 0;
      continue;
    }
    planet.productionProgress += config.productionPerSecondBySize[planet.size] / config.tickRate;
    while (planet.productionProgress >= 1 - EPSILON && planet.ships < cap) {
      planet.ships += 1;
      planet.productionProgress = Math.max(0, planet.productionProgress - 1);
    }
  }
}
