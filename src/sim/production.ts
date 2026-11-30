import type { GameConfig } from '../config';
import type { GameState, Planet } from './types';

// Guards against float drift when summing per-tick fractions such as 0.025.
const EPSILON = 1e-9;

function produces(planet: Planet, config: GameConfig): boolean {
  if (planet.owner === 'player') return true;
  if (planet.owner === 'enemy') return config.enemyProduces;
  return false;
}

/** Advances production on all planets by one tick. Mutates the state. */
export function produce(state: GameState, config: GameConfig): void {
  // With siegeProduction a besieged planet keeps producing; new ships join the defence at once.
  const besieged = new Set(config.battle.siegeProduction ? [] : state.battles.map((b) => b.planetId));
  for (const planet of state.planets) {
    if (!produces(planet, config) || besieged.has(planet.id)) continue;
    const cap = config.capBySize[planet.size];
    if (planet.ships >= cap) {
      planet.productionProgress = 0;
      continue;
    }
    planet.productionProgress += config.productionPerSecondBySize[planet.size] / config.tickRate;
    while (planet.productionProgress >= 1 - EPSILON && planet.ships < cap) {
      planet.ships += 1;
      if (planet.owner !== 'neutral') state.produced[planet.owner] += 1;
      planet.productionProgress = Math.max(0, planet.productionProgress - 1);
    }
  }
}
