import type { PlanetSize } from './sim/types';

/** All gameplay values live here. Simulation code receives a config object and never hard-codes values. */
export interface GameConfig {
  /** Fixed simulation rate in ticks per second. */
  tickRate: number;
  /** World coordinate system; the renderer scales it to the window. */
  world: { width: number; height: number };
  /** Planet radius in world units by size. */
  radiusBySize: Record<PlanetSize, number>;
}

export const defaultConfig: GameConfig = {
  tickRate: 20,
  world: { width: 1600, height: 900 },
  radiusBySize: { 1: 28, 2: 40, 3: 54 },
};
