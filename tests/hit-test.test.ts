import { describe, expect, it } from 'vitest';
import { planetAt } from '../src/input/hit-test';
import { config, newGame } from './helpers';

const cfg = config();

describe('planetAt', () => {
  const { planets } = newGame();

  it('finds a planet by its centre and edge', () => {
    expect(planetAt(planets, cfg, 200, 450, 0)?.id).toBe('home');
    expect(planetAt(planets, cfg, 240, 450, 0)?.id).toBe('home');
  });

  it('honours the tolerance', () => {
    expect(planetAt(planets, cfg, 250, 450, 0)).toBeNull();
    expect(planetAt(planets, cfg, 250, 450, 16)?.id).toBe('home');
  });

  it('honours a minimum hit radius for small drawn planets', () => {
    // neutral-a has radius 28 at (480, 260)
    expect(planetAt(planets, cfg, 480 + 45, 260, 0)).toBeNull();
    expect(planetAt(planets, cfg, 480 + 45, 260, 0, 50)?.id).toBe('neutral-a');
  });

  it('returns null on empty space', () => {
    expect(planetAt(planets, cfg, 800, 100, 16)).toBeNull();
  });
});
