import type { GameState } from './types';

/**
 * Checksum over the whole state (REQ-N6.12): FNV-1a (32 bit) over its JSON form. Equal checksums
 * after the same seed and commands show that a run is deterministic.
 */
export function checksum(state: GameState): string {
  const text = JSON.stringify(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
