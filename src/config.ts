import type { GameConfig } from './config-types';

export type * from './config-types';

export const defaultConfig: GameConfig = {
  tickRate: 20,
  world: { width: 1600, height: 900 },
  radiusBySize: { 1: 28, 2: 40, 3: 54 },
  // Back to the values proposed in part 1 after the N2.1 playtest ("units appear too slowly").
  productionPerSecondBySize: { 1: 0.5, 2: 1, 3: 1.5 },
  capBySize: { 1: 20, 2: 40, 3: 60 },
  charge: { min: 0.1, time: 2.0, marks: [0.25, 0.5, 0.75], detent: 0.2 },
  upgrade: {
    cost: [10, 20],
    // 10 / 20 / 30 proposed; with it Mittel with builds beat Mittel without only 49 / 43 / 56 % (N5.4).
    capitalCost: [5, 10, 20],
    relocateCost: 20,
    reelectCost: 40,
    escalationPerPlanet: 0.05,
    buildTime: 3,
    slowFactor: 2,
    buildTimeScaling: 'linear',
  },
  types: {
    shipyard: { maxLevel: 2, production: 0.5, cap: 0.5 },
    // E68: +10 % production, +20 % cap per level. Tower F1 (0.75 / 2) and relay R1 (Aufmarsch) as proposed (REQ-N6.01, N6.02).
    fortress: { maxLevel: 2, production: 0.1, cap: 0.2, strength: [1.25, 1.5], towerRange: [100, 140], towerRate: [0.75, 2] },
    relay: { maxLevel: 2, production: 0.1, cap: 0.2, factor: 1.5, attackFactor: 1.5 },
    capital: { maxLevel: 3, production: 0.5, cap: 1 },
    preset: { share: 0.2, mix: { fortress: 0.4, relay: 0.4, shipyard: 0.2 }, garrisonPerSize: 10 },
  },

  // 20 vs 20 lasts about 3.3 s, 30 vs 10 about 1.7 s, 100 vs 100 about 4.5 s.
  battle: { baseRate: 2, perShip: 0.1, siegeProduction: true },
  // Slowed by 30 % after the N2.1 playtest; longest route on the practice map (1200 units) ≈ 8.6 s.
  fleetSpeed: 140,
  // Fast in the own network, slow through open space. 0.2 holds the AI ladder (REQ-N3.02, N3.4).
  // Own network ×1.5 (E54, part 5; part 3 used 1.6).
  routes: { ownFactor: 1.5, normalFactor: 1, spaceFactor: 0.2 },
  enemyProduces: true,
  input: { minHitRadiusPx: 20, hitTolerance: 8, clickMs: 300 },
  fx: { enabled: true },
  ai: {
    levels: {
      easy: {
        startDelay: 8, interval: 3, jitter: 0.2, ordersPerDecision: 1, ordersPerMinute: 15, reserve: 0.4, threatKeep: 0, holdFactor: 0,
        margin: 0.5, estimate: 'current', defense: 'none', opportunism: false, coordination: 'single', errorRate: 0.2, superiority: 1.6,
        terrain: 'none', redistribute: 'none', avoidSpace: false, forecastHorizon: 0,
        upgradeTrigger: 'full', upgradeWhere: 'all', upgradeConcurrent: 1, upgradeOrder: 'random',
        capitalEarliest: 60, capitalChoice: 'largest', capitalWait: false, upgradeReserve: 0, capitalReserve: 0, targetUpgrades: false,
        typeChoice: 'random', typeMix: { shipyard: 0.6, fortress: 0.2, relay: 0.2 }, typeChange: 'never', capitalPriority: false, relocate: 'never', towerAware: false,
      },
      normal: {
        startDelay: 3, interval: 1.5, jitter: 0.2, ordersPerDecision: 2, ordersPerMinute: 30, reserve: 0.4, threatKeep: 0.6, holdFactor: 0,
        margin: 0.75, estimate: 'production', defense: 'reinforce', opportunism: false, coordination: 'multi', errorRate: 0.05, superiority: 1.25,
        terrain: 'front', redistribute: 'nearest', avoidSpace: true, forecastHorizon: 10,
        upgradeTrigger: 'full-or-surplus', upgradeWhere: 'hinterland', upgradeConcurrent: 2, upgradeOrder: 'largest',
        capitalEarliest: 20, capitalChoice: 'largest-hinterland', capitalWait: false, upgradeReserve: 0, capitalReserve: 0, targetUpgrades: true,
        typeChoice: 'rules', typeMix: { shipyard: 0.6, fortress: 0.2, relay: 0.2 }, typeChange: 'hinterland', capitalPriority: true, relocate: 'border', towerAware: true,
      },
      hard: {
        startDelay: 0, interval: 0.75, jitter: 0.2, ordersPerDecision: 3, ordersPerMinute: 45, reserve: 0.25, threatKeep: 0.6, holdFactor: 0.25,
        margin: 0.1, estimate: 'inflight', defense: 'evacuate', opportunism: true, coordination: 'gather', errorRate: 0, superiority: 1.1,
        terrain: 'full', redistribute: 'need', avoidSpace: true, forecastHorizon: 20,
        upgradeTrigger: 'surplus', upgradeWhere: 'hinterland-and-safe-chokepoints', upgradeConcurrent: 0, upgradeOrder: 'gain',
        capitalEarliest: 0, capitalChoice: 'score', capitalWait: true, upgradeReserve: 0.1, capitalReserve: 0.2, targetUpgrades: true,
        typeChoice: 'value', typeMix: { shipyard: 0.6, fortress: 0.2, relay: 0.2 }, typeChange: 'value', capitalPriority: false, relocate: 'value', towerAware: true,
      },
    },
    arrivalWindow: 1.5,
    opportunityTime: 10,
    evacuateLead: 2,
    threatShare: 0.8,
    frontReach: 4,
    minSend: 3,
    minTransfer: 4,
    spaceAdvantage: 0.3,
    chokeWeight: 1,
    cutBonus: 1,
    linkBonus: 0.5,
    chokeReserve: 0.3,
    gatherTime: 10,
    stalemateFullShare: 0.5,
    upgradeFullShare: 0.9,
    expectedGame: 480,
    minRemaining: 90,
    capitalBorderRisk: 0.5,
    capitalWaitTime: 20,
    capitalTolerance: 0.8,
    targetLevelBonus: 0.25,
    targetCapitalBonus: 1.5,
    targetFortressChokeBonus: 1.25,
    hinterlandChange: 60,
    relayMinRoutes: 3,
    // Tuned in N5.3: more weight on fortresses or relays made Hard build them in large numbers and lose.
    fortressWeight: 0.3,
    relayWeight: 3,
    changeFactor: 1.5,
    capitalHoldWeight: 0.5,
    towerDetour: 0.2,
    maxKeepOfCap: 0.75,
    minWaveShare: 0.35,
    waveFullShare: 0.9,
  },
  start: { size: 2, garrison: 15 },
  mapGen: {
    sizes: {
      s: { planets: [8, 10], longestFlight: 6, center: false },
      m: {
        planets: [16, 20], longestFlight: 9, center: true,
        clusters: { homeExtra: [2, 3], neutralPerSector: 1, centrePerSector: 1, radius: 155, spacing: 350 },
      },
      l: {
        planets: [30, 36], longestFlight: 12, center: true,
        clusters: { homeExtra: [3, 4], neutralPerSector: 2, centrePerSector: 2, radius: 170, spacing: 400 },
      },
    },
    aspect: 16 / 9,
    routeShareOfDiagonal: 0.85,
    neutralSizeWeights: { 1: 0.4, 2: 0.4, 3: 0.2 },
    garrisonBase: { 1: 6, 2: 12, 3: 20 },
    garrisonFactor: [0.5, 1.5],
    centerPlanet: { size: 3, garrison: 40 },
    minGap: 36,
    edgeMargin: 24,
    startMinDistance: 0.7,
    expansion: { count: 2, ratio: 0.6 },
    maxAttempts: 50,
  },
};
