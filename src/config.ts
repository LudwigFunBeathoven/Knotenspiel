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
    /** Seconds from `min` to 100 %. */
    time: number;
    /** Shares at which the charge ring pulses. */
    pulses: number[];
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
  // Half of the values proposed in part 1 (0.5 / 1 / 1.5), approved by the PO; locked for part 2.
  productionPerSecondBySize: { 1: 0.25, 2: 0.5, 3: 0.75 },
  capBySize: { 1: 20, 2: 40, 3: 60 },
  send: { mode: 'charge', fixedShare: 0.5 },
  charge: { min: 0.1, time: 1.0, pulses: [0.25, 0.5, 0.75] },
  // Longest route on the practice map (Heimat–Gegner, 1200 units) takes 6 seconds.
  fleetSpeed: 200,
  enemyProduces: true,
  input: { minHitRadiusPx: 20, hitTolerance: 8 },
  fx: { enabled: true },
};
