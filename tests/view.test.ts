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
