export type Owner = 'player' | 'enemy' | 'neutral';
export type PlanetSize = 1 | 2 | 3;
/** Planet type (REQ-N5.01): without type, shipyard, fortress, relay, or the faction's capital ("Hauptplanet"). */
export type PlanetType = 'none' | 'shipyard' | 'fortress' | 'relay' | 'capital';
/** Types a planet can be given or changed to (not the capital). */
export type BuildableType = 'shipyard' | 'fortress' | 'relay';

/** Static description of a planet as stored in a map file. */
export interface PlanetDef {
  id: string;
  name: string;
  x: number;
  y: number;
  size: PlanetSize;
  owner: Owner;
  ships: number;
  /** Preset type and level (REQ-N5.09); absent = without type. */
  type?: PlanetType;
  level?: number;
}

export interface World {
  width: number;
  height: number;
}

/** Undirected space route between two planets (ids). */
export type Route = [string, string];

export interface MapDef {
  name: string;
  world: World;
  planets: PlanetDef[];
  routes: Route[];
}

/**
 * What a build does (REQ-N5.02, N5.07): choose a type (level 1), next level, change the type,
 * next capital level, or make the planet the capital (relocation or re-election).
 */
export type BuildKind = 'type' | 'level' | 'change' | 'capital-level' | 'relocate';

/** A running build on a planet (REQ-N4.03). */
export interface Build {
  kind: BuildKind;
  /** Target type for 'type' and 'change'. */
  target?: BuildableType;
  /** Ticks until the build ends; the result applies in the tick after it reaches 0. */
  ticksLeft: number;
  totalTicks: number;
  /** Ships paid at the start (lost on abort). */
  cost: number;
}

/** Runtime planet. */
export interface Planet extends PlanetDef {
  /** Fraction of the next ship already produced (0..1). */
  productionProgress: number;
  type: PlanetType;
  /** Level of the type (REQ-N5.01): 0 without type, 1–2 for shipyard, fortress, relay, 0–3 for the capital. */
  level: number;
  build: Build | null;
  /** Fraction of the next tower shot (fortress, REQ-N5.05). */
  towerProgress: number;
  /** Shots fired so far; rotates the target on full ties (REQ-N6.13). */
  towerShots: number;
}

/** A group of ships in flight. Individual ships exist only in the renderer. */
export interface Fleet {
  id: number;
  owner: Owner;
  ships: number;
  /** Current leg: from this planet… */
  fromId: string;
  /** …to this planet. */
  toId: string;
  /** Share of the current leg covered (0..1). */
  progress: number;
  /** Final destination of the order. */
  targetId: string;
  /** Planets still to visit after `toId` (empty on the last leg). */
  route: string[];
  /** True when flying through open space instead of along routes (slow). */
  space: boolean;
  /** Route battle this fleet is held in, or null while flying. */
  battleId: number | null;
}

/** A battle at a point on a route (REQ-N3.03). Fleets stay fleets; they are held until it ends. */
export interface RouteBattle {
  id: number;
  /** The route, as stored in `GameState.routes`. */
  a: string;
  b: string;
  /** Position of the battle on the route, measured from `a` (0..1). */
  pos: number;
  /** Fleet ids per side in arrival order; losses are taken from the first fleet first. */
  sides: { owner: Owner; fleetIds: number[] }[];
  /** Accumulated exchanges not yet applied. */
  progress: number;
}

/** One attacking faction at a planet under siege. */
export interface AttackerSide {
  owner: Owner;
  ships: number;
  /** Direction from the planet towards where the first fleet of this side came from (radians). */
  angle: number;
}

/** A battle running over time at a planet: attackers against the planet's garrison, 1:1 losses. */
export interface Battle {
  planetId: string;
  attackers: AttackerSide[];
  /** Accumulated exchanges not yet applied (fraction of one ship). */
  progress: number;
  /** Counter for round-robin exchanges among several attackers. */
  round: number;
  /** Fraction of an attacker ship still owed from the fortress strength (REQ-N5.04). */
  carry?: number;
}

export type GameStatus = 'playing' | 'over';

/** Factions that can win; neutral never does. */
export type Faction = Exclude<Owner, 'neutral'>;

/** What happened during the last tick; consumed by the renderer for effects. */
export type SimEvent =
  | { type: 'launch'; fleetId: number; owner: Owner; sourceId: string; targetId: string; ships: number; space: boolean }
  | { type: 'arrival'; planetId: string; owner: Owner; outcome: 'reinforce' | 'engage' }
  | { type: 'battle-loss'; planetId: string; losses: number; attackers: Partial<Record<Owner, number>> }
  | { type: 'battle-end'; planetId: string; outcome: 'captured' | 'defended'; owner: Owner }
  | { type: 'route-battle'; x: number; y: number; phase: 'start' | 'end'; owners: Owner[]; winner: Owner | null }
  | { type: 'route-battle-loss'; x: number; y: number; losses: number }
  | { type: 'build-start'; planetId: string; owner: Owner; kind: BuildKind; target?: BuildableType; cost: number; escalation: number }
  | { type: 'build-end'; planetId: string; owner: Owner; kind: BuildKind }
  | { type: 'build-abort'; planetId: string; owner: Owner; kind: BuildKind }
  | { type: 'type-capture'; planetId: string; from: Owner; to: Owner; planetType: PlanetType; lost: number; taken: number; capitalLost: boolean }
  | { type: 'tower-hit'; planetId: string; owner: Owner; victim: Owner; x: number; y: number };

export interface GameState {
  world: World;
  routes: Route[];
  tick: number;
  planets: Planet[];
  fleets: Fleet[];
  battles: Battle[];
  routeBattles: RouteBattle[];
  nextFleetId: number;
  nextBattleId: number;
  /** Factions present at the start of the game. */
  factions: Faction[];
  status: GameStatus;
  /** Last faction standing once the game is over. */
  winner: Faction | null;
  /** Tick at which the game ended, or null while playing. */
  endTick: number | null;
  /** Ships produced and lost per faction since the start. */
  produced: Record<Faction, number>;
  lost: Record<Faction, number>;
  /** Production lost because planets were full, in ships (REQ-N3.11). */
  wasted: Record<Faction, number>;
  /** Whether the faction may still relocate its capital once (REQ-N5.07). */
  relocation: Record<Faction, 'open' | 'used'>;
  /** Flight distance of fleets per faction: all, on relay-boosted own routes, on relay attack routes (REQ-N5.10, N6.08). */
  flown: Record<Faction, { all: number; boosted: number; staging: number }>;
  /** Raised whenever owners, types or levels change; caches of the relay network follow it (REQ-N5.06). */
  version: number;
  /** Events of the most recent tick. Cleared at the start of each tick. */
  events: SimEvent[];
}

/** Order to send `share` of the stock from each source to the target. Applied at the start of the next tick. */
export interface SendCommand {
  type: 'send';
  owner: Owner;
  sources: string[];
  target: string;
  share: number;
}

/** Order to start a build on an own planet (REQ-N5.02). `target` names the type for 'type' and 'change'. */
export interface UpgradeCommand {
  type: 'upgrade';
  owner: Owner;
  planet: string;
  kind: BuildKind;
  target?: BuildableType;
}

export type Command = SendCommand | UpgradeCommand;
