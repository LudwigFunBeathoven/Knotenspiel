import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { applyUrlParams } from '../src/ui/params';

describe('applyUrlParams', () => {
  it('reads the fx switch', () => {
    expect(applyUrlParams(defaultConfig, '?fx=0').fx.enabled).toBe(false);
    expect(applyUrlParams(defaultConfig, '?fx=1').fx.enabled).toBe(true);
  });

  it('ignores invalid values and the removed send parameter, and leaves the default config untouched', () => {
    const c = applyUrlParams(defaultConfig, '?send=other&fx=maybe');
    expect(c).toEqual(defaultConfig);
    applyUrlParams(defaultConfig, '?fx=0');
    expect(defaultConfig.fx.enabled).toBe(true);
  });
});

describe('build time parameter (REQ-N4.09)', () => {
  it('sets the build time within 2–5 s and clamps other values', () => {
    expect(applyUrlParams(defaultConfig, '?build=4').upgrade.buildTime).toBe(4);
    expect(applyUrlParams(defaultConfig, '?build=1').upgrade.buildTime).toBe(2);
    expect(applyUrlParams(defaultConfig, '?build=9').upgrade.buildTime).toBe(5);
    expect(applyUrlParams(defaultConfig, '?build=abc').upgrade.buildTime).toBe(defaultConfig.upgrade.buildTime);
    expect(applyUrlParams(defaultConfig, '').upgrade.buildTime).toBe(defaultConfig.upgrade.buildTime);
  });
});
