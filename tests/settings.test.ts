import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, parseSeed, saveSettings, settingsFromUrl } from '../src/ui/settings';

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  } as Storage;
}

describe('settingsFromUrl', () => {
  it('reads valid size, ai and seed and starts directly', () => {
    expect(settingsFromUrl('?size=l&ai=hard&seed=42', DEFAULT_SETTINGS)).toEqual({
      settings: { size: 'l', ai: 'hard', seed: 42 },
      direct: true,
    });
    // The practice map gave way to the tutorial (E94); ?size=uebung no longer starts a game.
    expect(settingsFromUrl('?size=uebung', DEFAULT_SETTINGS).direct).toBe(false);
  });

  it('falls back to the base for invalid values', () => {
    const result = settingsFromUrl('?size=xl&ai=godlike&seed=-3', DEFAULT_SETTINGS);
    expect(result).toEqual({ settings: DEFAULT_SETTINGS, direct: false });
    expect(settingsFromUrl('?seed=12', DEFAULT_SETTINGS)).toEqual({
      settings: { ...DEFAULT_SETTINGS, seed: 12 },
      direct: false,
    });
  });
});

describe('parseSeed', () => {
  it('accepts non-negative integers up to 2^32 - 1', () => {
    expect(parseSeed('0')).toBe(0);
    expect(parseSeed(' 4294967295 ')).toBe(4294967295);
    expect(parseSeed('4294967296')).toBeNull();
    expect(parseSeed('')).toBeNull();
    expect(parseSeed('1.5')).toBeNull();
    expect(parseSeed('abc')).toBeNull();
  });
});

describe('stored settings', () => {
  it('round-trips through storage under the kn- prefix', () => {
    const s = memory();
    saveSettings(s, { size: 'm', ai: 'easy', seed: 7 });
    expect(s.getItem('kn-settings')).not.toBeNull();
    expect(loadSettings(s)).toEqual({ size: 'm', ai: 'easy', seed: 7 });
  });

  it('survives missing, broken or throwing storage', () => {
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
    const broken = memory();
    broken.setItem('kn-settings', '{nope');
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadSettings(throwing)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(throwing, DEFAULT_SETTINGS)).not.toThrow();
  });
});
