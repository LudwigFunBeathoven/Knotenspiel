import type { SendMode } from '../config';

export interface GestureConfig {
  mode: SendMode;
  fixedShare: number;
  chargeMin: number;
  /** Milliseconds from `chargeMin` to 100 %. */
  chargeTimeMs: number;
}

/** Share after holding for `heldMs`: linear from `min` to 1 over `timeMs`, then 1. */
export function chargeShare(heldMs: number, min: number, timeMs: number): number {
  if (timeMs <= 0) return 1;
  const t = Math.min(1, Math.max(0, heldMs / timeMs));
  return min + (1 - min) * t;
}

export interface GestureView {
  sourceId: string;
  /** Share that would be sent on release. */
  share: number;
  /** Charging time counted so far (stops when frozen). */
  chargedMs: number;
  /** Wall time when charging started. */
  startMs: number;
  /** True once the pointer has left the source; the share no longer changes. */
  frozen: boolean;
}

export type GestureResult =
  | { kind: 'send'; sourceId: string; targetId: string; share: number }
  | { kind: 'cancel' };

/**
 * Press–hold–drag–release gesture (variant A). Pure state machine without DOM;
 * the caller passes hit-test results and the current time in milliseconds.
 */
export class SendGesture {
  private active: { sourceId: string; startMs: number; frozenMs: number | null } | null = null;

  constructor(private readonly config: GestureConfig) {}

  isActive(): boolean {
    return this.active !== null;
  }

  /** Starts charging if `planetId` is an own planet. Returns whether a gesture started. */
  press(planetId: string | null, isOwn: boolean, nowMs: number): boolean {
    if (this.active || !planetId || !isOwn) return false;
    this.active = { sourceId: planetId, startMs: nowMs, frozenMs: null };
    return true;
  }

  /** Pointer is now over `planetId` (or empty space). Leaving the source freezes the share. */
  move(planetId: string | null, nowMs: number): void {
    const a = this.active;
    if (!a || a.frozenMs !== null) return;
    if (planetId !== a.sourceId) a.frozenMs = nowMs - a.startMs;
  }

  view(nowMs: number): GestureView | null {
    const a = this.active;
    if (!a) return null;
    const chargedMs = a.frozenMs ?? nowMs - a.startMs;
    return {
      sourceId: a.sourceId,
      share: this.shareFor(chargedMs),
      chargedMs,
      startMs: a.startMs,
      frozen: a.frozenMs !== null,
    };
  }

  /** Ends the gesture. Sends when released over a planet other than the source. */
  release(planetId: string | null, nowMs: number): GestureResult | null {
    if (!this.active) return null;
    this.move(planetId, nowMs);
    const view = this.view(nowMs)!;
    this.active = null;
    if (!planetId || planetId === view.sourceId) return { kind: 'cancel' };
    return { kind: 'send', sourceId: view.sourceId, targetId: planetId, share: view.share };
  }

  cancel(): void {
    this.active = null;
  }

  private shareFor(chargedMs: number): number {
    if (this.config.mode === 'fixed') return this.config.fixedShare;
    return chargeShare(chargedMs, this.config.chargeMin, this.config.chargeTimeMs);
  }
}
