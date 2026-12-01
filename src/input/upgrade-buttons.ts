import type { GameConfig } from '../config';
import { findPlanet } from '../sim/state';
import type { Build, Command, GameState, Owner, Planet } from '../sim/types';
import { capitalAvailable, upgradeCostOf, upgradeError } from '../sim/upgrade';

/** A button next to a hovered own planet (REQ-N4.07), in world units. */
export interface UpgradeButton {
  kind: Build['kind'];
  planetId: string;
  x: number;
  y: number;
  r: number;
  /** Ships the order would cost now. */
  cost: number;
  /** False if the order would be invalid (too few ships, busy, in battle …): greyed out, no effect. */
  enabled: boolean;
  /** Progress 0..1 while this kind is being built on the planet, else null. */
  progress: number | null;
  /** Level the button builds (for the label). */
  nextLevel: number;
}

/**
 * Buttons for an own planet: next level (while below the top level or building it) and, while the
 * faction has no capital, the capital. They sit outside the planet's hit area, so pressing the
 * planet still starts the send gesture; their radius is the minimum hit radius.
 */
export function upgradeButtons(
  state: GameState,
  config: GameConfig,
  planetId: string,
  owner: Owner,
  hitRadius: number,
  buttonRadius: number,
): UpgradeButton[] {
  const planet = findPlanet(state, planetId);
  if (!planet || planet.owner !== owner) return [];
  const buttons: UpgradeButton[] = [];
  const distance = hitRadius + buttonRadius + buttonRadius * 0.25;
  const place = (angle: number) => ({ x: planet.x + Math.cos(angle) * distance, y: planet.y + Math.sin(angle) * distance });
  const progressOf = (kind: Build['kind']) =>
    planet.build?.kind === kind ? 1 - planet.build.ticksLeft / planet.build.totalTicks : null;

  const building = planet.build?.kind === 'level';
  if (planet.level < config.upgrade.maxLevel || building) {
    buttons.push({
      kind: 'level',
      planetId,
      ...place(-Math.PI / 4),
      r: buttonRadius,
      cost: building ? planet.build!.cost : upgradeCostOf(state, config, planet, 'level'),
      enabled: !building && upgradeError(state, config, owner, planetId, 'level') === null,
      progress: progressOf('level'),
      nextLevel: building ? planet.level + 1 : planet.level + 1,
    });
  }
  const buildingCapital = planet.build?.kind === 'capital';
  if (capitalAvailable(state, owner) || buildingCapital) {
    buttons.push({
      kind: 'capital',
      planetId,
      ...place((-3 * Math.PI) / 4),
      r: buttonRadius,
      cost: buildingCapital ? planet.build!.cost : upgradeCostOf(state, config, planet, 'capital'),
      enabled: !buildingCapital && upgradeError(state, config, owner, planetId, 'capital') === null,
      progress: progressOf('capital'),
      nextLevel: planet.level,
    });
  }
  return buttons;
}

export function buttonAt(buttons: readonly UpgradeButton[], x: number, y: number): UpgradeButton | null {
  return buttons.find((b) => Math.hypot(b.x - x, b.y - y) <= b.r) ?? null;
}

/**
 * Hover rule: the hovered planet is the own planet under the pointer; it stays hovered while the
 * pointer is on one of its buttons, so the pointer can travel to them. No hover while charging.
 */
export function nextHover(
  current: string | null,
  ownPlanetUnder: Planet | null,
  pointerOnButtonOfCurrent: boolean,
  charging: boolean,
): string | null {
  if (charging) return null;
  if (ownPlanetUnder) return ownPlanetUnder.id;
  return current !== null && pointerOnButtonOfCurrent ? current : null;
}

/** The order a click on a button gives; a greyed-out button gives none. */
export function commandFor(button: UpgradeButton | null, owner: Owner): Command | null {
  if (!button || !button.enabled) return null;
  return { type: 'upgrade', owner, planet: button.planetId, kind: button.kind };
}
