import { describe, expect, it } from 'vitest';
import { chargeShare, markTimes, SendGesture, type ChargeCurve, type GestureConfig } from '../src/input/gesture';

const linear: ChargeCurve = { min: 0.1, timeMs: 1000, marks: [], detentMs: 0 };
const detent: ChargeCurve = { min: 0.1, timeMs: 2000, marks: [0.25, 0.5, 0.75], detentMs: 200 };
const charge: GestureConfig = { ...linear, mode: 'charge', fixedShare: 0.5 };
const fixed: GestureConfig = { ...charge, mode: 'fixed' };

describe('chargeShare', () => {
  it('rises linearly from the minimum to 100 % and stays there', () => {
    expect(chargeShare(0, linear)).toBeCloseTo(0.1);
    expect(chargeShare(500, linear)).toBeCloseTo(0.55);
    expect(chargeShare(1000, linear)).toBe(1);
    expect(chargeShare(5000, linear)).toBe(1);
  });

  it('rests at each mark for the detent time and still reaches 100 % on time', () => {
    // ramp time 2000 - 3 × 200 = 1400 ms for 90 % of share
    const [t25, t50, t75] = markTimes(detent);
    expect(t25).toBeCloseTo(233.3, 0);
    expect(t50).toBeCloseTo(622.2 + 200, 0);
    expect(t75).toBeCloseTo(1011.1 + 400, 0);
    expect(chargeShare(t25 + 1, detent)).toBe(0.25);
    expect(chargeShare(t25 + 199, detent)).toBe(0.25);
    expect(chargeShare(t25 + 250, detent)).toBeGreaterThan(0.25);
    expect(chargeShare(t50 + 100, detent)).toBe(0.5);
    expect(chargeShare(t75 + 100, detent)).toBe(0.75);
    expect(chargeShare(1999, detent)).toBeLessThan(1);
    expect(chargeShare(2000, detent)).toBe(1);
  });

  it('is monotonic', () => {
    let last = 0;
    for (let t = 0; t <= 2100; t += 7) {
      const s = chargeShare(t, detent);
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
  });
});

describe('SendGesture in charge mode', () => {
  it('starts only on own planets', () => {
    const g = new SendGesture(charge);
    expect(g.press('enemy', false, 0)).toBe(false);
    expect(g.press(null, false, 0)).toBe(false);
    expect(g.press('home', true, 0)).toBe(true);
  });

  it('charges while the pointer stays on the source', () => {
    const g = new SendGesture(charge);
    g.press('home', true, 1000);
    g.move('home', 1500);
    expect(g.view(1500)?.share).toBeCloseTo(0.55);
    expect(g.view(1500)?.frozen).toBe(false);
  });

  it('freezes the share when the pointer leaves the source', () => {
    const g = new SendGesture(charge);
    g.press('home', true, 0);
    g.move(null, 250);
    expect(g.view(900)?.share).toBeCloseTo(0.325);
    g.move('home', 900); // coming back does not resume charging
    expect(g.view(2000)?.share).toBeCloseTo(0.325);
    const result = g.release('enemy', 3000);
    expect(result?.kind === 'send' && result.share).toBeCloseTo(0.325);
  });

  it('sends the minimum share when dragged out immediately', () => {
    const g = new SendGesture(charge);
    g.press('home', true, 0);
    g.move('enemy', 0);
    const result = g.release('enemy', 400);
    expect(result?.kind === 'send' && result.share).toBeCloseTo(0.1);
  });

  it('sends 100 % after holding for the full charge time', () => {
    const g = new SendGesture(charge);
    g.press('home', true, 0);
    g.move('home', 1200);
    g.move('neutral-a', 1300);
    expect(g.release('neutral-a', 1400)).toEqual({ kind: 'send', sourceId: 'home', targetId: 'neutral-a', share: 1 });
  });

  it('cancels on release over empty space or the source, and on cancel()', () => {
    const g = new SendGesture(charge);
    g.press('home', true, 0);
    expect(g.release(null, 500)).toEqual({ kind: 'cancel' });
    g.press('home', true, 0);
    expect(g.release('home', 500)).toEqual({ kind: 'cancel' });
    g.press('home', true, 0);
    g.move(null, 100);
    expect(g.release('home', 500)).toEqual({ kind: 'cancel' });
    g.press('home', true, 0);
    g.cancel();
    expect(g.isActive()).toBe(false);
    expect(g.release('enemy', 500)).toBeNull();
  });
});

describe('SendGesture in fixed mode', () => {
  it('always sends the fixed share, like part 1', () => {
    const g = new SendGesture(fixed);
    g.press('home', true, 0);
    expect(g.view(0)?.share).toBe(0.5);
    g.move('home', 2000);
    expect(g.release('enemy', 2100)).toEqual({ kind: 'send', sourceId: 'home', targetId: 'enemy', share: 0.5 });
  });
});
