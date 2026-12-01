import type { GameConfig, MapSizeSpec } from '../config';
import type { MapDef, Owner, PlanetDef } from '../sim/types';
import { diagonal } from './world';

const dist = (a: PlanetDef, b: PlanetDef) => Math.hypot(a.x - b.x, a.y - b.y);

/** Stage 4: the generator's rules from REQ-N2.03 beyond the loader's structural checks. */
export function checkRules(map: MapDef, spec: MapSizeSpec, config: GameConfig): string[] {
  const g = config.mapGen;
  const errors: string[] = [];
  const { planets, world } = map;
  const diag = diagonal(world);

  if (planets.length < spec.planets[0] || planets.length > spec.planets[1]) {
    errors.push(`planet count ${planets.length} outside ${spec.planets[0]}–${spec.planets[1]}`);
  }

  const starts = planets.filter((p) => p.owner !== 'neutral');
  for (const s of starts) {
    if (s.size !== config.start.size || s.ships !== config.start.garrison) errors.push(`start ${s.id} not standard`);
  }
  for (let i = 0; i < starts.length; i++) {
    for (let j = i + 1; j < starts.length; j++) {
      if (dist(starts[i], starts[j]) < g.startMinDistance * diag) errors.push('start planets too close');
    }
  }

  for (const s of starts) {
    const rivals = starts.filter((r) => r !== s);
    const expansion = planets.filter(
      (p) => p.owner === 'neutral' && rivals.every((r) => dist(p, s) <= g.expansion.ratio * dist(p, r)),
    );
    if (expansion.length < g.expansion.count) errors.push(`${s.owner} has only ${expansion.length} expansion planets`);
  }

  for (let i = 0; i < planets.length; i++) {
    const a = planets[i];
    const ra = config.radiusBySize[a.size];
    if (a.x - ra < g.edgeMargin - 1e-6 || a.y - ra < g.edgeMargin - 1e-6) errors.push(`${a.id} too close to edge`);
    if (a.x + ra > world.width - g.edgeMargin + 1e-6 || a.y + ra > world.height - g.edgeMargin + 1e-6) {
      errors.push(`${a.id} too close to edge`);
    }
    for (let j = i + 1; j < planets.length; j++) {
      const b = planets[j];
      if (dist(a, b) < ra + config.radiusBySize[b.size] + g.minGap - 1e-6) errors.push(`${a.id} and ${b.id} too close`);
    }
  }

  // Point symmetry: every planet has a counterpart mirrored through the centre with equal size,
  // garrison, preset type and level (REQ-N5.09).
  const swap: Record<Owner, Owner> = { player: 'enemy', enemy: 'player', neutral: 'neutral' };
  for (const p of planets) {
    const mx = world.width - p.x;
    const my = world.height - p.y;
    const twin = planets.find((q) => Math.hypot(q.x - mx, q.y - my) < 1e-6);
    const same = twin && (twin.type ?? 'none') === (p.type ?? 'none') && (twin.level ?? 0) === (p.level ?? 0);
    if (!twin || !same || twin.size !== p.size || twin.ships !== p.ships || twin.owner !== swap[p.owner]) {
      errors.push(`${p.id} has no symmetric twin`);
    }
  }
  return errors;
}
