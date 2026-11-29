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
export interface Planet extends PlanetDef {}

export interface GameState {
  tick: number;
  planets: Planet[];
}
