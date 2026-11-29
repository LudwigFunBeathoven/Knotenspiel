import type { GameConfig, SendMode } from '../config';

export interface ChargeCurve {
  /** Share when charging starts. */
  min: number;
  /** Milliseconds from `min` to 100 %, detents included. */
  timeMs: number;
  /** Shares at which charging rests (ascending, between min and 1). */
  marks: readonly number[];
  /** Milliseconds of rest at each mark. */
  detentMs: number;
}

export interface GestureConfig extends ChargeCurve {
  mode: SendMode;
  fixedShare: number;
}

export function chargeCurve(config: GameConfig): ChargeCurve {
  return {
    min: config.charge.min,
    timeMs: config.charge.time * 1000,
    marks: config.charge.marks,
    detentMs: config.charge.detent * 1000,
  };
}

function rampMs(curve: ChargeCurve): number {
  return Math.max(0, curve.timeMs - curve.marks.length * curve.detentMs);
}

/** Charging time at which each mark is reached (the start of its detent). */
export function markTimes(curve: ChargeCurve): number[] {
  const perShare = rampMs(curve) / (1 - curve.min);
  return curve.marks.map((m, i) => (m - curve.min) * perShare + i * curve.detentMs);
}

/**
 * Share after charging for `heldMs`: rises linearly from `min`, rests for `detentMs` at each mark,
 * and reaches 1 after `timeMs`.
 */
export function chargeShare(heldMs: number, curve: ChargeCurve): number {
  const ramp = rampMs(curve);
  if (ramp <= 0 || heldMs >= curve.timeMs) return 1;
  const perShare = ramp / (1 - curve.min);
  let t = Math.max(0, heldMs);
  let share = curve.min;
  for (const mark of curve.marks) {
    const toMark = (mark - share) * perShare;
    if (t < toMark) return share + t / perShare;
    t -= toMark;
    share = mark;
    if (t < curve.detentMs) return share;
    t -= curve.detentMs;
  }
  return Math.min(1, share + t / perShare);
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
    return chargeShare(chargedMs, this.config);
  }
}
