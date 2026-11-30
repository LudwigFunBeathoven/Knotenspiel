import type { GameConfig } from '../config';

/**
 * Applies URL overrides to a config copy: `send=charge|fixed`, `fx=0|1`.
 * Unknown or invalid values are ignored.
 */
export function applyUrlParams(config: GameConfig, search: string): GameConfig {
  const params = new URLSearchParams(search);
  const result: GameConfig = { ...config, send: { ...config.send }, fx: { ...config.fx } };
  const send = params.get('send');
  if (send === 'charge' || send === 'fixed') result.send.mode = send;
  const fx = params.get('fx');
  if (fx === '0') result.fx.enabled = false;
  if (fx === '1') result.fx.enabled = true;
  return result;
}

/** `?debug=1` shows the debug view (REQ-N2.07). */
export function debugEnabled(search: string): boolean {
  return new URLSearchParams(search).get('debug') === '1';
}
