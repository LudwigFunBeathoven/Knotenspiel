import { describe, expect, it } from 'vitest';
import { chargeShare, SendGesture, type GestureConfig } from '../src/input/gesture';

const charge: GestureConfig = { mode: 'charge', fixedShare: 0.5, chargeMin: 0.1, chargeTimeMs: 1000 };
const fixed: GestureConfig = { ...charge, mode: 'fixed' };

describe('chargeShare', () => {
  it('rises linearly from the minimum to 100 % and stays there', () => {
    expect(chargeShare(0, 0.1, 1000)).toBeCloseTo(0.1);
    expect(chargeShare(500, 0.1, 1000)).toBeCloseTo(0.55);
    expect(chargeShare(1000, 0.1, 1000)).toBe(1);
    expect(chargeShare(5000, 0.1, 1000)).toBe(1);
  });

  it('reaches the 25 % mark after about 170 ms', () => {
    expect(chargeShare(166, 0.1, 1000)).toBeLessThan(0.25);
    expect(chargeShare(167, 0.1, 1000)).toBeGreaterThanOrEqual(0.25);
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
    expect(g.release('enemy', 3000)).toEqual({ kind: 'send', sourceId: 'home', targetId: 'enemy', share: 0.325 });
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
