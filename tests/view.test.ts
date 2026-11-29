import { describe, expect, it } from 'vitest';
import { computeView } from '../src/render/view';

describe('computeView', () => {
  it('letterboxes a wide canvas horizontally', () => {
    const v = computeView(3200, 900, 1600, 900);
    expect(v.scale).toBe(1);
    expect(v.offsetX).toBe(800);
    expect(v.offsetY).toBe(0);
  });

  it('scales down to fit a small canvas', () => {
    const v = computeView(800, 800, 1600, 900);
    expect(v.scale).toBe(0.5);
    expect(v.offsetY).toBe(175);
  });
});

describe('computeView with insets', () => {
  it('keeps the insets free and centres the world in the rest', () => {
    const v = computeView(1000, 600, 1000, 500, { top: 60, right: 0, bottom: 40, left: 0 });
    expect(v.scale).toBe(1);
    expect(v.offsetY).toBe(60 + (500 - 500) / 2);
    const w = computeView(1000, 600, 2000, 500, { top: 60, right: 0, bottom: 40, left: 0 });
    expect(w.scale).toBe(0.5);
    expect(w.offsetY).toBeCloseTo(60 + (500 - 250) / 2);
  });
});
