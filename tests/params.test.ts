import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../src/config';
import { applyUrlParams } from '../src/ui/params';

describe('applyUrlParams', () => {
  it('reads send mode and fx switch', () => {
    const c = applyUrlParams(defaultConfig, '?send=fixed&fx=0');
    expect(c.send.mode).toBe('fixed');
    expect(c.fx.enabled).toBe(false);
  });

  it('ignores invalid values and leaves the default config untouched', () => {
    const c = applyUrlParams(defaultConfig, '?send=wild&fx=maybe');
    expect(c.send.mode).toBe(defaultConfig.send.mode);
    expect(c.fx.enabled).toBe(true);
    applyUrlParams(defaultConfig, '?send=fixed');
    expect(defaultConfig.send.mode).toBe('charge');
  });
});
