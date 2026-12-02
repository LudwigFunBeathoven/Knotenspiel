import type { GameConfig, MapSize } from '../config';
import { generateMap } from '../gen/generate';
import { createRng, deriveSeed } from '../sim/rng';
import type { BuildKind, BuildableType, Command, Faction, GameState, Owner } from '../sim/types';
import { createMatch, stepMatch } from './match';

const KINDS: readonly BuildKind[] = ['type', 'level', 'change', 'capital-level', 'relocate'];
const TARGETS: readonly (BuildableType | undefined)[] = ['shipyard', 'fortress', 'relay', undefined];
const SHARES = [0, 0.1, 0.5, 1, 1.5, -1, Number.NaN];

/**
 * Random commands for the robustness test (REQ-N6.12): sends and builds of every kind, valid and
 * invalid alike (foreign or unknown planets, odd shares, wrong owners). Uses only the seeded RNG.
 */
export function randomCommands(state: GameState, rng: ReturnType<typeof createRng>, faction: Faction, count: number): Command[] {
  const ids = [...state.planets.map((p) => p.id), 'nowhere'];
  const pick = <T>(xs: readonly T[]): T => xs[rng.int(0, xs.length - 1)];
  // Mostly the faction's own orders, sometimes in the neutral name (always invalid). Orders in the
  // opposing AI's name would be valid and spend its ships behind its back.
  const owner = (): Owner => (rng.next() < 0.9 ? faction : 'neutral');
  const out: Command[] = [];
  for (let i = 0; i < count; i++) {
    if (rng.next() < 0.5) {
      const sources = Array.from({ length: rng.int(0, 3) }, () => pick(ids));
      out.push({ type: 'send', owner: owner(), sources, target: pick(ids), share: pick(SHARES) });
    } else {
      const target = pick(TARGETS);
      out.push({ type: 'upgrade', owner: owner(), planet: pick(ids), kind: pick(KINDS), ...(target ? { target } : {}) });
    }
  }
  return out;
}

export interface ChaosResult {
  seed: number;
  ticks: number;
  commands: number;
  rejected: number;
  violations: string[];
}

/** One game: the random bot as `player` against Mittel, with the invariant check after every tick. */
export function playChaos(size: MapSize, seed: number, config: GameConfig, maxMinutes: number): ChaosResult {
  const match = createMatch(generateMap(size, seed, config), config, { enemy: 'normal' }, seed, { check: true });
  const rng = createRng(deriveSeed(seed, 77));
  const limit = maxMinutes * 60 * config.tickRate;
  let commands = 0;
  let rejected = 0;
  while (match.state.status === 'playing' && match.state.tick < limit) {
    const batch = randomCommands(match.state, rng, 'player', rng.int(0, 3));
    commands += batch.length;
    const before = match.rejectedAi;
    rejected += stepMatch(match, batch).length;
    if (match.rejectedAi !== before) throw new Error(`AI command rejected at tick ${match.state.tick}`);
  }
  return { seed, ticks: match.state.tick, commands, rejected, violations: match.checker!.violations };
}
