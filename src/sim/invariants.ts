import type { GameConfig } from '../config';
import { findPlanet } from './state';
import type { GameState } from './types';
import { relayNetConsistent } from './types-effects';
import { capOf, isBuildable, maxLevelOf } from './upgrade';

/**
 * Invariant check after a tick (REQ-N6.12). Keeps the ships of the previous tick to tell production
 * from arrivals: a planet may stand above its cap only by reinforcement, never by production.
 */
export class InvariantChecker {
  private previous = new Map<string, number>();
  readonly violations: string[] = [];

  constructor(private readonly config: GameConfig) {}

  /** Checks the state after a tick; returns this tick's violations and keeps them. */
  check(state: GameState): string[] {
    const out: string[] = [];
    const at = `Tick ${state.tick}`;
    const bad = (x: number) => !Number.isFinite(x) || x < 0;
    const touched = new Set<string>();
    for (const e of state.events) if (e.type === 'arrival' || e.type === 'battle-end' || e.type === 'type-capture') touched.add(e.planetId);
    const capitals = new Map<string, number>();
    for (const p of state.planets) {
      if (bad(p.ships)) out.push(`${at}: ${p.id} Bestand ${p.ships}`);
      const before = this.previous.get(p.id);
      const cap = capOf(p, this.config);
      if (before !== undefined && !touched.has(p.id) && p.ships > Math.max(before, cap + 1)) out.push(`${at}: ${p.id} über der Obergrenze (${p.ships} > ${cap})`);
      if (p.type === 'none' ? p.level !== 0 : !(isBuildable(p.type) || p.type === 'capital') || p.level < 0 || p.level > maxLevelOf(this.config, p.type))
        out.push(`${at}: ${p.id} ungültig ${p.type} Stufe ${p.level}`);
      if (isBuildable(p.type) && p.level < 1) out.push(`${at}: ${p.id} ${p.type} ohne Stufe`);
      if (p.build && (p.build.ticksLeft < 0 || p.build.ticksLeft > p.build.totalTicks)) out.push(`${at}: ${p.id} Bau ${p.build.ticksLeft}/${p.build.totalTicks}`);
      if (p.type === 'capital') capitals.set(p.owner, (capitals.get(p.owner) ?? 0) + 1);
    }
    for (const [owner, n] of capitals) if (owner !== 'neutral' && n > 1) out.push(`${at}: ${n} Hauptplaneten für ${owner}`);
    const routes = new Set(state.routes.map(([a, b]) => (a < b ? `${a}|${b}` : `${b}|${a}`)));
    for (const f of state.fleets) {
      if (!(f.ships > 0) || !Number.isFinite(f.ships)) out.push(`${at}: Flotte ${f.id} mit ${f.ships} Schiffen`);
      if (!findPlanet(state, f.fromId) || !findPlanet(state, f.toId)) out.push(`${at}: Flotte ${f.id} ohne Planeten`);
      else if (!f.space && !routes.has(f.fromId < f.toId ? `${f.fromId}|${f.toId}` : `${f.toId}|${f.fromId}`)) out.push(`${at}: Flotte ${f.id} abseits der Routen`);
      if (!(f.progress >= 0 && f.progress <= 1 + 1e-9)) out.push(`${at}: Flotte ${f.id} Fortschritt ${f.progress}`);
    }
    if (!relayNetConsistent(state)) out.push(`${at}: Relaisnetz passt nicht zu state.version ${state.version}`);
    this.previous = new Map(state.planets.map((p) => [p.id, p.ships]));
    this.violations.push(...out);
    return out;
  }
}
