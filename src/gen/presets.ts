import type { GameConfig } from '../config';
import { terrain } from '../ai/situation';
import { MapError } from '../sim/map';
import { createGame } from '../sim/state';
import type { Rng } from '../sim/rng';
import type { BuildableType, MapDef, PlanetDef } from '../sim/types';

/** A planet and its point-symmetric twin; the centre planet is its own twin. */
interface Unit {
  members: number[];
  choke: number;
  degree: number;
  /** Ends an inter-cluster route. */
  bridge: boolean;
  /** Lies in a neutral cluster (not home, not centre). */
  neutralCluster: boolean;
  size: number;
}

/** Counts per type by largest remainder; ties go to fortress, relay, shipyard in this order. */
export function mixCounts(slots: number, mix: GameConfig['types']['preset']['mix']): Record<BuildableType, number> {
  const order: BuildableType[] = ['fortress', 'relay', 'shipyard'];
  const exact = order.map((t) => slots * mix[t]);
  const counts = exact.map(Math.floor);
  let left = slots - counts.reduce((s, c) => s + c, 0);
  const byRemainder = order.map((_, i) => i).sort((a, b) => exact[b] - counts[b] - (exact[a] - counts[a]) || a - b);
  for (const i of byRemainder) {
    if (left <= 0) break;
    counts[i] += 1;
    left -= 1;
  }
  return { fortress: counts[0], relay: counts[1], shipyard: counts[2] };
}

/** Counts per type with each slot drawn by the mix (Klein). */
function drawCounts(slots: number, mix: GameConfig['types']['preset']['mix'], rng: Rng): Record<BuildableType, number> {
  const counts: Record<BuildableType, number> = { fortress: 0, relay: 0, shipyard: 0 };
  const order: BuildableType[] = ['fortress', 'relay', 'shipyard'];
  const total = order.reduce((s, t) => s + mix[t], 0);
  for (let k = 0; k < slots; k++) {
    let r = rng.next() * total;
    const t = order.find((type) => (r -= mix[type]) < 0) ?? 'shipyard';
    counts[t] += 1;
  }
  return counts;
}

/**
 * Stage 3b of the generator (REQ-N5.09): about `preset.share` of the planets apart from the start
 * planets get a type on level 1, symmetric per side, with a higher garrison. Fortresses go to the
 * highest chokepoint values, relays to the ends of routes between clusters (without clusters: the
 * highest route degree), shipyards to neutral clusters. Start planets and their neighbours get none.
 * When the count is odd the centre planet takes one slot as a fortress. Mutates the map's planets.
 */
export function assignPresets(map: MapDef, clusterOf: readonly string[], config: GameConfig, rng: Rng): void {
  const p = config.types.preset;
  const planets = map.planets;
  const n = planets.length;
  const { width, height } = map.world;
  const index = new Map(planets.map((q, i) => [q.id, i]));
  const adjacency: number[][] = planets.map(() => []);
  for (const [a, b] of map.routes) {
    adjacency[index.get(a)!].push(index.get(b)!);
    adjacency[index.get(b)!].push(index.get(a)!);
  }
  const { choke } = terrain(createGame(map));
  const excluded = new Set<number>();
  planets.forEach((q, i) => {
    if (q.owner === 'neutral') return;
    excluded.add(i);
    for (const j of adjacency[i]) excluded.add(j);
  });
  const twinOf = (i: number) => planets.findIndex((q) => Math.hypot(q.x - (width - planets[i].x), q.y - (height - planets[i].y)) < 1e-6);
  const bridge = (i: number) => clusterOf[i] !== '' && adjacency[i].some((j) => clusterOf[j] !== clusterOf[i]);
  const neutralCluster = (i: number) => /^[1-9]\d*\//.test(clusterOf[i]);

  const units: Unit[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) {
    if (seen.has(i)) continue;
    const t = twinOf(i);
    const members = t >= 0 && t !== i ? [i, t] : [i];
    members.forEach((m) => seen.add(m));
    if (members.some((m) => excluded.has(m) || planets[m].owner !== 'neutral')) continue;
    units.push({ members, choke: choke[i], degree: adjacency[i].length, bridge: bridge(i), neutralCluster: neutralCluster(i), size: planets[i].size });
  }

  const total = Math.round(p.share * (n - 2));
  const centre = units.find((u) => u.members.length === 1);
  const useCentre = centre !== undefined && total % 2 === 1;
  const pairs = Math.max(useCentre ? 0 : 1, Math.floor(total / 2));
  // Klein (no clusters, no centre): the type of each slot is drawn by the mix, symmetric for both
  // sides (REQ-N6.04); larger maps round the mix.
  const small = centre === undefined && clusterOf.every((c) => c === '');
  const counts = small ? drawCounts(pairs, p.mix, rng) : mixCounts(pairs + (useCentre ? 1 : 0), p.mix);
  const chosen = new Map<Unit, BuildableType>();
  if (useCentre) {
    const t: BuildableType = counts.fortress > 0 ? 'fortress' : counts.relay > 0 ? 'relay' : 'shipyard';
    chosen.set(centre!, t);
    counts[t] -= 1;
  }
  const free = () => units.filter((u) => u.members.length === 2 && !chosen.has(u));
  const take = (type: BuildableType, rank: (a: Unit, b: Unit) => number, prefer: (u: Unit) => boolean) => {
    for (let k = 0; k < counts[type]; k++) {
      const list = free().sort(rank);
      const unit = list.find(prefer) ?? list[0];
      if (unit) chosen.set(unit, type);
    }
  };
  const byChoke = (a: Unit, b: Unit) => b.choke - a.choke || a.members[0] - b.members[0];
  take('fortress', byChoke, () => true);
  take('relay', (a, b) => b.degree - a.degree || byChoke(a, b), (u) => clusterOf.every((c) => c === '') || u.bridge);
  take('shipyard', (a, b) => b.size - a.size || a.choke - b.choke || a.members[0] - b.members[0], (u) => clusterOf.every((c) => c === '') || u.neutralCluster);

  // At least one preset type per side (REQ-N5.09); otherwise the generator tries a new layout.
  if (![...chosen.keys()].some((u) => u.members.length === 2) && !useCentre) throw new MapError('no planet for a preset type');
  for (const [unit, type] of chosen) {
    for (const m of unit.members) {
      const q: PlanetDef = planets[m];
      q.type = type;
      q.level = 1;
      q.ships += p.garrisonPerSize * q.size;
    }
  }
}
