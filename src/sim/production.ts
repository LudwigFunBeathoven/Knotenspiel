import type { GameConfig } from '../config';
import type { GameState, Owner, PlanetSize, PlanetType } from './types';
import { capOf, rateOf } from './upgrade';

// Guards against float drift when summing per-tick fractions such as 0.025.
const EPSILON = 1e-9;

export interface ProducerLike {
  owner: Owner;
  size: PlanetSize;
  ships: number;
  productionProgress: number;
  type?: PlanetType;
  level?: number;
}

/** Whether a planet's owner produces at all (neutral never; the enemy only if enabled). */
export function producesFor(owner: Owner, config: GameConfig): boolean {
  if (owner === 'player') return true;
  if (owner === 'enemy') return config.enemyProduces;
  return false;
}

/**
 * One tick of production for one planet, shared with the AI forecast. Returns ships produced and
 * the production lost because the planet is full (in ships, fractional).
 */
export function productionTick(planet: ProducerLike, config: GameConfig): { produced: number; wasted: number } {
  if (!producesFor(planet.owner, config)) return { produced: 0, wasted: 0 };
  // Type and level multiply rate and cap (REQ-N5.01).
  const rate = rateOf(planet, config) / config.tickRate;
  const cap = capOf(planet, config);
  if (planet.ships >= cap) {
    planet.productionProgress = 0;
    return { produced: 0, wasted: rate };
  }
  let produced = 0;
  planet.productionProgress += rate;
  while (planet.productionProgress >= 1 - EPSILON && planet.ships < cap) {
    planet.ships += 1;
    produced += 1;
    planet.productionProgress = Math.max(0, planet.productionProgress - 1);
  }
  return { produced, wasted: 0 };
}

/** Advances production on all planets by one tick. Mutates the state. */
export function produce(state: GameState, config: GameConfig): void {
  // With siegeProduction a besieged planet keeps producing; new ships join the defence at once.
  const besieged = new Set(config.battle.siegeProduction ? [] : state.battles.map((b) => b.planetId));
  for (const planet of state.planets) {
    if (besieged.has(planet.id) || planet.owner === 'neutral') continue;
    const { produced, wasted } = productionTick(planet, config);
    state.produced[planet.owner] += produced;
    state.wasted[planet.owner] += wasted;
  }
}
