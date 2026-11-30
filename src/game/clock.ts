/**
 * Turns real time into simulation ticks (REQ-N3.13). The simulation always runs at `tickRate` ticks
 * per game second; at speed 2 a real second holds two game seconds. Frames longer than `maxFrameMs`
 * are clamped, so a hidden tab does not fast-forward.
 */
export class GameClock {
  speed: 1 | 2 = 1;
  private accumulator = 0;

  constructor(
    private readonly tickRate: number,
    private readonly maxFrameMs = 250,
  ) {}

  /** Number of ticks to run for `realMs` of elapsed real time. */
  advance(realMs: number): number {
    this.accumulator += Math.min(realMs, this.maxFrameMs) * this.speed;
    const tickMs = 1000 / this.tickRate;
    const ticks = Math.floor(this.accumulator / tickMs + 1e-9);
    this.accumulator -= ticks * tickMs;
    return ticks;
  }

  /** Fraction of the next tick already elapsed, for interpolation. */
  alpha(): number {
    return this.accumulator / (1000 / this.tickRate);
  }

  reset(): void {
    this.accumulator = 0;
  }
}
