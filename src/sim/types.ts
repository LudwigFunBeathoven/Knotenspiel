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

export interface MapDef {
  name: string;
  planets: PlanetDef[];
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
  fromId: string;
  toId: string;
  /** Share of the route covered (0..1). */
  progress: number;
}

export type GameStatus = 'playing' | 'won';

export interface GameState {
  tick: number;
  planets: Planet[];
  fleets: Fleet[];
  nextFleetId: number;
  status: GameStatus;
  /** Tick at which the game ended, or null while playing. */
  endTick: number | null;
}

/** Player input, applied at the start of the next tick. */
export interface SendCommand {
  type: 'send';
  from: string;
  to: string;
}

export type Command = SendCommand;
