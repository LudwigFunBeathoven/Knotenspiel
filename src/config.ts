import type { PlanetSize } from './sim/types';

export type SendMode = 'charge' | 'fixed';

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
  send: {
    /** `charge`: hold time sets the share; `fixed`: always `fixedShare` (behaviour of part 1). */
    mode: SendMode;
    fixedShare: number;
  };
  charge: {
    /** Share at the start of charging; also the lowest share the simulation accepts. */
    min: number;
    /** Seconds from `min` to 100 %, including the detents. */
    time: number;
    /** Shares at which charging rests briefly (detent) and the ring pulses. */
    marks: number[];
    /** Seconds the share rests at each mark. */
    detent: number;
  };
  battle: {
    /** Exchange rate in ships per second (each side loses this many): base + perShip × all ships involved. */
    baseRate: number;
    perShip: number;
  };
  /** Fleet speed in world units per second. */
  fleetSpeed: number;
  /** Whether the passive enemy's planets produce ships. */
  enemyProduces: boolean;
  input: {
    /** Every planet is selectable within at least this radius in screen pixels. */
    minHitRadiusPx: number;
    /** Extra hit radius around the drawn planet, in world units. */
    hitTolerance: number;
  };
  fx: {
    /** Visual feedback effects (render only). */
    enabled: boolean;
  };
}

export const defaultConfig: GameConfig = {
  tickRate: 20,
  world: { width: 1600, height: 900 },
  radiusBySize: { 1: 28, 2: 40, 3: 54 },
  // Back to the values proposed in part 1 after the N2.1 playtest ("units appear too slowly").
  productionPerSecondBySize: { 1: 0.5, 2: 1, 3: 1.5 },
  capBySize: { 1: 20, 2: 40, 3: 60 },
  send: { mode: 'charge', fixedShare: 0.5 },
  charge: { min: 0.1, time: 2.0, marks: [0.25, 0.5, 0.75], detent: 0.2 },
  // 20 vs 20 lasts about 3.3 s, 30 vs 10 about 1.7 s, 100 vs 100 about 4.5 s.
  battle: { baseRate: 2, perShip: 0.1 },
  // Slowed by 30 % after the N2.1 playtest; longest route on the practice map (1200 units) ≈ 8.6 s.
  fleetSpeed: 140,
  enemyProduces: true,
  input: { minHitRadiusPx: 20, hitTolerance: 8 },
  fx: { enabled: true },
};
