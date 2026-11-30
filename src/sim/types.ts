export type Owner = 'player' | 'enemy' | 'neutral';
export type PlanetSize = 1 | 2 | 3;

/** Static description of a planet as stored in a map file. */
export interface PlanetDef {
  id: string;
  name: string;
  x: number;
  y: number;
  size: PlanetSize;
  owner: Owner;
  ships: number;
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

/** Runtime planet. */
export interface Planet extends PlanetDef {
  /** Fraction of the next ship already produced (0..1). */
  productionProgress: number;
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
}

export type GameStatus = 'playing' | 'over';

/** Factions that can win; neutral never does. */
export type Faction = Exclude<Owner, 'neutral'>;

/** What happened during the last tick; consumed by the renderer for effects. */
export type SimEvent =
  | { type: 'launch'; fleetId: number; owner: Owner; sourceId: string; targetId: string; ships: number; space: boolean }
  | { type: 'arrival'; planetId: string; owner: Owner; outcome: 'reinforce' | 'engage' }
  | { type: 'battle-loss'; planetId: string; losses: number }
  | { type: 'battle-end'; planetId: string; outcome: 'captured' | 'defended'; owner: Owner }
  | { type: 'route-battle'; x: number; y: number; phase: 'start' | 'end'; owners: Owner[]; winner: Owner | null }
  | { type: 'route-battle-loss'; x: number; y: number; losses: number };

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

export type Command = SendCommand;
