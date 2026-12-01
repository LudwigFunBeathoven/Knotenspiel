import type { GameConfig } from '../config';

const BUILD_MIN = 2;
const BUILD_MAX = 5;

/**
 * Applies URL overrides to a config copy: `fx=0|1`, `build=<seconds>`. Unknown or invalid values (and the removed
 * `send` parameter) are ignored.
 */
export function applyUrlParams(config: GameConfig, search: string): GameConfig {
  const params = new URLSearchParams(search);
  const result: GameConfig = { ...config, fx: { ...config.fx }, upgrade: { ...config.upgrade } };
  // ?build=<seconds>: build time for playtests, limited to 2–5 s (REQ-N4.09).
  const build = Number(params.get('build'));
  if (params.has('build') && Number.isFinite(build)) result.upgrade.buildTime = Math.min(BUILD_MAX, Math.max(BUILD_MIN, build));
  const fx = params.get('fx');
  if (fx === '0') result.fx.enabled = false;
  if (fx === '1') result.fx.enabled = true;
  return result;
}

/** `?debug=1` shows the debug view (REQ-N2.07). */
export function debugEnabled(search: string): boolean {
  return new URLSearchParams(search).get('debug') === '1';
}
