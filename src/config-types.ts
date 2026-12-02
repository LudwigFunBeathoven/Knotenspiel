import type { PlanetSize } from './sim/types';

export type MapSize = 's' | 'm' | 'l';
export type AiLevel = 'easy' | 'normal' | 'hard';

/** Cluster layout (map experiment): groups of planets joined by a few long routes. */
export interface ClusterSpec {
  /** Planets around the start planet in its home cluster (inclusive range). */
  homeExtra: [number, number];
  /** Neutral clusters per faction side (sector). */
  neutralPerSector: number;
  /** Planets per sector in the centre cluster around the centre planet. */
  centrePerSector: number;
  /** Planet centres lie within this distance of their cluster centre (world units). */
  radius: number;
  /** Minimum distance between cluster centres (world units). */
  spacing: number;
}

export interface MapSizeSpec {
  /** Allowed total planet counts (inclusive range); parity follows from symmetry and centre. */
  planets: [number, number];
  /** Target duration of the longest flight in seconds; sets the world size. */
  longestFlight: number;
  /** Large neutral planet in the middle. */
  center: boolean;
  /** Cluster layout; absent = planets scattered uniformly. */
  clusters?: ClusterSpec;
}

export interface AiLevelSpec {
  /** Seconds before the first decision. */
  startDelay: number;
  /** Seconds between decisions; varied by ±`jitter` (share) via the seed. */
  interval: number;
  jitter: number;
  /** Orders (target decisions) per decision and per minute. */
  ordersPerDecision: number;
  ordersPerMinute: number;
  /** Share of a source's ships kept back. */
  reserve: number;
  /** Share of the hostile strike potential (see ai.threatHorizon) a source keeps back. */
  threatKeep: number;
  /** Share of the strike potential at a target added to an attack, so the capture can be held. */
  holdFactor: number;
  /** Required superiority over the expected garrison, e.g. 0.25 = +25 %. */
  margin: number;
  /** current: stock now; production: + production during the flight; inflight: + all fleets already heading there. */
  estimate: 'current' | 'production' | 'inflight';
  /** none; reinforce threatened planets; reinforce and evacuate planets that cannot be held. */
  defense: 'none' | 'reinforce' | 'evacuate';
  /** Attack planets weakened by a foreign capture. */
  opportunism: boolean;
  /** single source per target; several sources without timing; several sources, gathered on a front planet unless they arrive together. */
  coordination: 'single' | 'multi' | 'gather';
  /** Use of the terrain picture (REQ-N3.05): none; front and hinterland; plus chokepoints. */
  terrain: 'none' | 'front' | 'full';
  /** Redistribution to the front (REQ-N3.07): none; surplus to the nearest front planet; by need. */
  redistribute: 'none' | 'nearest' | 'need';
  /** Avoid open space unless clearly faster or the only way (REQ-N3.08). */
  avoidSpace: boolean;
  /** Seconds of planet forecast (REQ-N3.06); 0 = no forecast. */
  forecastHorizon: number;
  /** Upgrades (REQ-N4.10): when, where, how many at once, in which order. */
  upgradeTrigger: 'full' | 'full-or-surplus' | 'surplus';
  upgradeWhere: 'all' | 'hinterland' | 'hinterland-and-safe-chokepoints';
  /** Builds running at once; 0 = no limit. */
  upgradeConcurrent: number;
  upgradeOrder: 'random' | 'largest' | 'gain';
  /** Capital (REQ-N4.11): earliest game second, choice, and whether to wait for a better candidate. */
  capitalEarliest: number;
  capitalChoice: 'largest' | 'largest-hinterland' | 'score';
  capitalWait: boolean;
  /** Extra share of ships kept on own upgraded planets per level, and on the capital (REQ-N4.12, Hard). */
  upgradeReserve: number;
  capitalReserve: number;
  /** Value hostile upgraded planets and capitals higher (REQ-N4.12). */
  targetUpgrades: boolean;
  /**
   * Type choice (REQ-N5.13): 'random' by `typeMix`; 'rules' (hinterland shipyard, relay at junctions,
   * fortress on front chokepoints); 'value' (valuation per type). Changes: never; fortress → shipyard
   * after `ai.hinterlandChange` seconds in the hinterland; by value.
   */
  typeChoice: 'random' | 'rules' | 'value';
  typeMix: { shipyard: number; fortress: number; relay: number };
  typeChange: 'never' | 'hinterland' | 'value';
  /** Capital (REQ-N5.14): level builds first ('priority') or among the other builds; relocation rule. */
  capitalPriority: boolean;
  relocate: 'never' | 'border' | 'value';
  /** Avoid hostile tower ranges and count tower losses in attacks (REQ-N5.15). */
  towerAware: boolean;
  /** Probability of picking the second-best target. */
  errorRate: number;
  /**
   * Hostile planets are attacked only when the own total fleet is at least this multiple of the
   * hostile total, or while neutral targets are out of reach. Below 1 disables the rule.
   */
  superiority: number;
}

/** Builds (part 5, REQ-N5.02, N5.03, N5.07). */
export interface UpgradeConfig {
  /** Base cost per planet size for level 1 and 2 of shipyard, fortress, relay; type choice and change cost level 1. */
  cost: number[];
  /** Capital level 1, 2, 3 per planet size. */
  capitalCost: number[];
  /** Relocation and re-election of the capital per size of the target planet. */
  relocateCost: number;
  reelectCost: number;
  /** Cost surcharge per planet the faction holds beyond the first, at the start of a build (E55). */
  escalationPerPlanet: number;
  /** Base build time in seconds; type change and capital relocation take slowFactor times as long. */
  buildTime: number;
  slowFactor: number;
  /** 'linear': a build to level n takes n × buildTime (REQ-N6.03); 'flat': every build buildTime (part 5). */
  buildTimeScaling: 'flat' | 'linear';
}

/** Effect of a type per level on production and cap: × (1 + production × level), × (1 + cap × level). */
export interface TypeEconomy {
  maxLevel: number;
  production: number;
  cap: number;
}

/** Planet types (part 5, REQ-N5.01, N5.04–N5.06, N5.09). */
export interface TypesConfig {
  shipyard: TypeEconomy;
  fortress: TypeEconomy & {
    /** Defender strength per level (index = level − 1): the attacker loses this many ships per exchange. */
    strength: number[];
    /** Tower range in world units and shots per second, per level. */
    towerRange: number[];
    towerRate: number[];
    /** Groups a tower shoots at in turn, per level (REQ-N7.02); the rate splits evenly among them. */
    towerTargets: number[];
  };
  relay: TypeEconomy & {
    /** Speed factor on boosted own routes (R0 1.5, R2 2.0). */
    factor: number;
    /**
     * Speed factor for the relay owner's fleets leaving an own planet on a route in reach that ends at a
     * foreign or neutral planet (R1 "Aufmarsch", REQ-N6.02); 1 = off.
     */
    attackFactor: number;
  };
  capital: TypeEconomy;
  /** Preset types on generated maps (REQ-N5.09). */
  preset: {
    /** Share of the planets apart from the start planets. */
    share: number;
    /** Mix of fortress, relay, shipyard. */
    mix: { fortress: number; relay: number; shipyard: number };
    /** Extra garrison per planet size. */
    garrisonPerSize: number;
  };
}

/** All gameplay values live here. Simulation code receives a config object and never hard-codes values. */
export interface GameConfig {
  /** Fixed simulation rate in ticks per second. */
  tickRate: number;
  /** World coordinate system; the renderer scales it to the window. */
  world: { width: number; height: number };
  /** Planet radius in world units by size. */
  radiusBySize: Record<PlanetSize, number>;
  /** Ships produced per second by size. */
  productionPerSecondBySize: Record<PlanetSize, number>;
  /** Stock above which a planet stops producing, by size. */
  capBySize: Record<PlanetSize, number>;
  charge: {
    /** Share at the start of charging; also the lowest share the simulation accepts. */
    min: number;
    /** Seconds from `min` to 100 %, including the detents. */
    time: number;
    /** Shares at which charging rests briefly (detent) and the ring pulses. */
    marks: number[];
    /** Seconds the share rests at each mark. */
    detent: number;
  };
  battle: {
    /** Exchange rate in ships per second (each side loses this many): base + perShip × all ships involved. */
    baseRate: number;
    perShip: number;
    /** A besieged planet keeps producing (REQ-N3.04). false restores the rule of part 2 (measurement only). */
    siegeProduction: boolean;
  };
  upgrade: UpgradeConfig;
  types: TypesConfig;
  /** Fleet speed in world units per second. */
  fleetSpeed: number;
  routes: {
    /** Speed factor on routes whose both ends belong to the fleet's owner. */
    ownFactor: number;
    /** Speed factor on other routes. */
    normalFactor: number;
    /** Speed factor through open space, off the routes. */
    spaceFactor: number;
  };
  /** Whether the passive enemy's planets produce ships. */
  enemyProduces: boolean;
  input: {
    /** Every planet is selectable within at least this radius in screen pixels. */
    minHitRadiusPx: number;
    /** Extra hit radius around the drawn planet, in world units. */
    hitTolerance: number;
    /** A press on an own planet released on it within this many milliseconds is a click: it opens the build menu. */
    clickMs: number;
  };
  fx: {
    /** Visual feedback effects (render only). */
    enabled: boolean;
  };
  ai: {
    levels: Record<AiLevel, AiLevelSpec>;
    /** Seconds within which several sources count as arriving together (gather). */
    arrivalWindow: number;
    /** Seconds a planet counts as weakened after a foreign capture (opportunism). */
    opportunityTime: number;
    /** Hard evacuates a planet that cannot be held when the attack is this many seconds away. */
    evacuateLead: number;
    /** Share of a hostile garrison assumed to strike (see strikePotential). */
    threatShare: number;
    /** Hostile planets within this many seconds of route flight (normal speed) make an own planet front. */
    frontReach: number;
    /** Smallest attack fleet; avoids trickling single ships into battles. */
    minSend: number;
    /** Smallest redistribution from a hinterland planet. */
    minTransfer: number;
    /** Open space counts as clearly faster when it saves at least this share of the route time. */
    spaceAdvantage: number;
    /** Target value bonus per unit of normalised chokepoint value (Hard). */
    chokeWeight: number;
    /** Target value bonus for a hostile planet whose loss splits the hostile network (Hard). */
    cutBonus: number;
    /** Target value bonus per extra own part a target links (Medium, Hard). */
    linkBonus: number;
    /** Share of ships Hard keeps on its own front chokepoints. */
    chokeReserve: number;
    /** Seconds Hard keeps gathering for a target before giving up. */
    gatherTime: number;
    /** Stalemate breaker: with at least this share of own planets full, hostile planets may be attacked without superiority. */
    stalemateFullShare: number;
    /** Planet counts as full for the upgrade trigger 'full' at this share of its cap. */
    upgradeFullShare: number;
    /** Expected game length in seconds for payback estimates; at least `minRemaining` is assumed left. */
    expectedGame: number;
    minRemaining: number;
    /** Capital risk: value is reduced by this share at the hostile border. */
    capitalBorderRisk: number;
    /** Hard waits up to this many seconds for a better capital candidate. */
    capitalWaitTime: number;
    /** Hard takes an affordable capital candidate with at least this share of the best score; better ones are worth waiting for. */
    capitalTolerance: number;
    /** Target value: × (1 + perLevel × level) for upgraded hostile planets, × capital for a hostile capital (REQ-N4.12). */
    targetLevelBonus: number;
    targetCapitalBonus: number;
    /** Target value of a fortress on a chokepoint (REQ-N5.15). */
    targetFortressChokeBonus: number;
    /** Medium changes a fortress to a shipyard after this many seconds in the hinterland (REQ-N5.13). */
    hinterlandChange: number;
    /** Medium builds a relay on a hinterland planet with at least this many own routes and no own relay within two nodes. */
    relayMinRoutes: number;
    /** Hard's valuation (REQ-N6.06): ships per expected tower hit, ships per own ship-second saved by a relay. */
    fortressHitValue: number;
    relayShipValue: number;
    /** Hard changes type when the new type is worth at least this factor of the current one. */
    changeFactor: number;
    /** Hard's capital valuation: ships per unit of cap gained (holding value, REQ-N5.14). */
    capitalHoldWeight: number;
    /** A path whose detour around hostile towers is at most this share longer is preferred (REQ-N5.15). */
    towerDetour: number;
    /** A source never keeps more than this share of its cap, so full planets keep spending. */
    maxKeepOfCap: number;
    /**
     * If no plan covers the whole need, sources that are (nearly) full attack in waves when a wave
     * brings at least `minWaveShare` of the need. Full means at least `waveFullShare` of the cap.
     */
    minWaveShare: number;
    waveFullShare: number;
  };
  /** Start planets of generated maps. */
  start: { size: PlanetSize; garrison: number };
  mapGen: {
    sizes: Record<MapSize, MapSizeSpec>;
    /** World width / height. */
    aspect: number;
    /** The longest route is assumed to span this share of the world diagonal. */
    routeShareOfDiagonal: number;
    neutralSizeWeights: Record<PlanetSize, number>;
    /** Neutral garrison = base by size × uniform factor in [min, max]. */
    garrisonBase: Record<PlanetSize, number>;
    garrisonFactor: [number, number];
    centerPlanet: { size: PlanetSize; garrison: number };
    /** Minimum edge-to-edge gap between planets, and between planets and the world edge (world units). */
    minGap: number;
    edgeMargin: number;
    /** Minimum distance between start planets as a share of the world diagonal. */
    startMinDistance: number;
    /** Each faction needs `count` neutrals with distance(own start) ≤ ratio × distance(enemy start). */
    expansion: { count: number; ratio: number };
    /** Attempts with derived seeds before generation fails. */
    maxAttempts: number;
  };
}
