import type { PlanetSize } from './sim/types';

/** All gameplay values live here. Simulation code receives a config object and never hard-codes values. */
export interface GameConfig {
  /** Fixed simulation rate in ticks per second. */
  tickRate: number;
  /** World coordinate system; the renderer scales it to the window. */
  world: { width: number; height: number };
  /** Planet radius in world units by size. */
  radiusBySize: Record<PlanetSize, number>;
  /** Ships produced per second by size. */
  productionPerSecondBySize: Record<PlanetSize, number>;
  /** Stock above which a planet stops producing, by size. */
  capBySize: Record<PlanetSize, number>;
  /** Share of the source stock sent per drag (rounded down, at least 1). */
  sendRatio: number;
  /** Fleet speed in world units per second. */
  fleetSpeed: number;
  /** Whether the passive enemy's planets produce ships. */
  enemyProduces: boolean;
}

export const defaultConfig: GameConfig = {
  tickRate: 20,
  world: { width: 1600, height: 900 },
  radiusBySize: { 1: 28, 2: 40, 3: 54 },
  // Half of the values proposed in the requirements (0.5 / 1 / 1.5), approved by the PO,
  // to reach the targeted match length of 2–4 minutes.
  productionPerSecondBySize: { 1: 0.25, 2: 0.5, 3: 0.75 },
  capBySize: { 1: 20, 2: 40, 3: 60 },
  sendRatio: 0.5,
  // Longest route on map-01 (Heimat–Gegner, 1200 units) takes 6 seconds.
  fleetSpeed: 200,
  enemyProduces: true,
};
