import type { AiLevel, MapSize } from '../config';
import { MISSION_IDS, type MissionId } from '../tutorial/types';

/** Map sizes of a free game; the practice map gave way to the tutorial (E94). */
export type SizeChoice = MapSize;

/** Choices on the start screen. `seed` null means a random seed per game. */
export interface Settings {
  size: SizeChoice;
  ai: AiLevel;
  seed: number | null;
}

export const DEFAULT_SETTINGS: Settings = { size: 's', ai: 'normal', seed: null };

const SIZES: readonly SizeChoice[] = ['s', 'm', 'l'];
const LEVELS: readonly AiLevel[] = ['easy', 'normal', 'hard'];
const STORAGE_KEY = 'kn-settings';
const MAX_SEED = 0xffffffff;

export function parseSeed(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n <= MAX_SEED ? n : null;
}

function sanitize(raw: Partial<Record<keyof Settings, unknown>>, base: Settings): Settings {
  return {
    size: SIZES.includes(raw.size as SizeChoice) ? (raw.size as SizeChoice) : base.size,
    ai: LEVELS.includes(raw.ai as AiLevel) ? (raw.ai as AiLevel) : base.ai,
    seed: typeof raw.seed === 'number' && Number.isInteger(raw.seed) && raw.seed >= 0 && raw.seed <= MAX_SEED ? raw.seed : base.seed,
  };
}

/**
 * Reads `size`, `ai` and `seed` from the URL. Invalid values fall back to `base`.
 * `direct` is true when a valid `size` is given: the game then starts without the start screen.
 */
export function settingsFromUrl(search: string, base: Settings): { settings: Settings; direct: boolean } {
  const params = new URLSearchParams(search);
  const settings = sanitize(
    { size: params.get('size') ?? undefined, ai: params.get('ai') ?? undefined, seed: parseSeed(params.get('seed')) ?? undefined },
    base,
  );
  return { settings, direct: SIZES.includes(params.get('size') as SizeChoice) };
}

/** Last choice from localStorage; any failure yields the defaults. */
export function loadSettings(storage: Pick<Storage, 'getItem'> | null): Settings {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    if (!text) return DEFAULT_SETTINGS;
    const raw = JSON.parse(text) as Partial<Record<keyof Settings, unknown>>;
    return sanitize(raw, DEFAULT_SETTINGS);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(storage: Pick<Storage, 'setItem'> | null, settings: Settings): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage may be unavailable (private mode, blocked site data); the choice is then not remembered.
  }
}

/** Seed for "random": outside the simulation, so Math.random is allowed here. */
export function randomSeed(): number {
  return Math.floor(Math.random() * MAX_SEED);
}

export const SIZE_LABELS: Record<SizeChoice, string> = { s: 'Klein', m: 'Mittel', l: 'Groß' };

/** `?mission=1..4` starts a tutorial mission directly (REQ-N7.04). */
export function missionFromUrl(search: string): MissionId | null {
  const n = Number(new URLSearchParams(search).get('mission'));
  return MISSION_IDS.includes(n as MissionId) ? (n as MissionId) : null;
}
export const AI_LABELS: Record<AiLevel, string> = { easy: 'Leicht', normal: 'Mittel', hard: 'Schwer' };
