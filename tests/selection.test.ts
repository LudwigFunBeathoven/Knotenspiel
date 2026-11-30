import { describe, expect, it } from 'vitest';
import { Selection } from '../src/input/selection';
import { newGame, planet } from './helpers';

describe('Selection', () => {
  it('selects the own planets inside a box, in any drag direction', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    const s = new Selection();
    s.selectBox(state, 'player', { x0: 600, y0: 600, x1: 100, y1: 100 });
    expect(s.list()).toEqual(['home', 'neutral-a']);
  });

  it('ignores foreign planets in the box', () => {
    const state = newGame();
    const s = new Selection();
    s.selectBox(state, 'player', { x0: 0, y0: 0, x1: 1600, y1: 900 });
    expect(s.list()).toEqual(['home']);
  });

  it('sends from the whole selection only when the anchor is part of it', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    const s = new Selection();
    s.selectBox(state, 'player', { x0: 0, y0: 0, x1: 600, y1: 600 });
    expect(s.sourcesFor('home')).toEqual(['home', 'neutral-a']);
    expect(s.sourcesFor('neutral-b')).toEqual(['neutral-b']);
  });

  it('drops planets that were lost', () => {
    const state = newGame();
    planet(state, 'neutral-a').owner = 'player';
    const s = new Selection();
    s.selectBox(state, 'player', { x0: 0, y0: 0, x1: 600, y1: 600 });
    planet(state, 'neutral-a').owner = 'enemy';
    s.prune(state, 'player');
    expect(s.list()).toEqual(['home']);
    s.clear();
    expect(s.list()).toEqual([]);
  });
});
