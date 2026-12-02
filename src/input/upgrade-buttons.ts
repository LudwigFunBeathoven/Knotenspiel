import type { GameConfig } from '../config';
import { findPlanet } from '../sim/state';
import type { BuildableType, BuildKind, Command, GameState, Owner, Planet } from '../sim/types';
import type { Locks } from '../tutorial/types';
import { BUILDABLE, buildSeconds, isBuildable, maxLevelOf, relocationOpen, upgradeCostOf, upgradeError } from '../sim/upgrade';

/** What a menu button does: a build, or opening the type-change submenu. */
export type ButtonAction = BuildKind | 'open-change';

/** A button of the build menu next to an own planet (REQ-N5.11), in world units. */
export interface UpgradeButton {
  action: ButtonAction;
  /** Type for 'type' and 'change'; the planet's type for 'level' and 'open-change'. */
  target?: BuildableType;
  planetId: string;
  x: number;
  y: number;
  r: number;
  /** Ships the order would cost now (0 for 'open-change'). */
  cost: number;
  /** False if the order would be invalid (too few ships, busy, in battle …): greyed out, no effect. */
  enabled: boolean;
  /** Progress 0..1 while this build runs on the planet, else null. */
  progress: number | null;
  /** Build time in seconds; while it runs, the seconds left (REQ-N6.07). */
  seconds: number;
  /** Level the button builds, for the label. */
  nextLevel: number;
}

type Spec = Pick<UpgradeButton, 'action' | 'target' | 'nextLevel'>;

/**
 * Buttons of the build menu (REQ-N5.11). A planet without type offers shipyard, fortress, relay;
 * shipyard, fortress and relay offer the next level and "change type", which opens the two other
 * types (`changeMenu`); the capital offers its next level. Other own planets offer "capital here"
 * while a relocation or re-election is open. While a build runs, only that build is shown with
 * its progress. The buttons sit on an arc above the planet, outside its hit area.
 */
export function upgradeButtons(
  state: GameState,
  config: GameConfig,
  planetId: string,
  owner: Owner,
  hitRadius: number,
  buttonRadius: number,
  changeMenu = false,
): UpgradeButton[] {
  const planet = findPlanet(state, planetId);
  if (!planet || planet.owner !== owner) return [];
  const specs = menuSpecs(state, config, planet, changeMenu);
  const distance = hitRadius + buttonRadius * 1.25;
  // Neighbouring buttons need about 2.2 radii between centres along the arc.
  const step = Math.min(Math.PI / 4, (2.2 * buttonRadius) / distance);
  return specs.map((spec, i) => {
    const angle = -Math.PI / 2 + (i - (specs.length - 1) / 2) * step;
    const running = planet.build && planet.build.kind === spec.action && (planet.build.target ?? undefined) === (spec.action === 'type' || spec.action === 'change' ? spec.target : undefined);
    const build = spec.action === 'open-change' ? null : spec.action;
    return {
      ...spec,
      planetId,
      x: planet.x + Math.cos(angle) * distance,
      y: planet.y + Math.sin(angle) * distance,
      r: buttonRadius,
      cost: running ? planet.build!.cost : build ? upgradeCostOf(state, config, planet, build) : 0,
      enabled: build ? upgradeError(state, config, owner, planetId, build, spec.target) === null : planet.build === null,
      progress: running ? 1 - planet.build!.ticksLeft / planet.build!.totalTicks : null,
      seconds: running ? Math.ceil(planet.build!.ticksLeft / config.tickRate) : build ? buildSeconds(config, build, planet.level) : 0,
    };
  });
}

function menuSpecs(state: GameState, config: GameConfig, planet: Planet, changeMenu: boolean): Spec[] {
  if (planet.build) {
    const b = planet.build;
    return [{ action: b.kind, target: b.target, nextLevel: b.kind === 'level' || b.kind === 'capital-level' ? planet.level + 1 : 1 }];
  }
  const specs: Spec[] = [];
  if (planet.type === 'none') {
    for (const t of BUILDABLE) specs.push({ action: 'type', target: t, nextLevel: 1 });
  } else if (isBuildable(planet.type)) {
    if (changeMenu) {
      for (const t of BUILDABLE) if (t !== planet.type) specs.push({ action: 'change', target: t, nextLevel: Math.max(1, planet.level - 1) });
      return specs;
    }
    if (planet.level < maxLevelOf(config, planet.type)) specs.push({ action: 'level', target: planet.type, nextLevel: planet.level + 1 });
    specs.push({ action: 'open-change', target: planet.type, nextLevel: planet.level });
  } else if (planet.type === 'capital') {
    if (planet.level < maxLevelOf(config, 'capital')) specs.push({ action: 'capital-level', nextLevel: planet.level + 1 });
  }
  if (planet.type !== 'capital' && relocationOpen(state, planet.owner)) specs.push({ action: 'relocate', nextLevel: 0 });
  return specs;
}

/**
 * Menu buttons a tutorial mission allows (REQ-N7.05, principle 5): none while the menu is locked,
 * else only the listed actions. Locks act on input and display, never on the simulation.
 */
export function applyLocks(buttons: UpgradeButton[], locks: Locks): UpgradeButton[] {
  if (locks.menu) return [];
  const allowed = locks.actions;
  return allowed ? buttons.filter((b) => allowed.includes(b.action)) : buttons;
}

export function buttonAt(buttons: readonly UpgradeButton[], x: number, y: number): UpgradeButton | null {
  return buttons.find((b) => Math.hypot(b.x - x, b.y - y) <= b.r) ?? null;
}

/**
 * Build menu (quickfix N4.6, kept by E57): a short click on an own planet opens its menu, a second
 * click on the same planet closes it, a click on another own planet moves it there. Holding or
 * dragging stays the send gesture.
 */
export function isClick(view: { chargedMs: number; frozen: boolean }, clickMs: number): boolean {
  return !view.frozen && view.chargedMs < clickMs;
}

export function menuAfterClick(current: string | null, clickedOwnPlanet: string): string | null {
  return current === clickedOwnPlanet ? null : clickedOwnPlanet;
}

/** The order a click on a button gives; a greyed-out button and the submenu button give none. */
export function commandFor(button: UpgradeButton | null, owner: Owner): Command | null {
  if (!button || !button.enabled || button.action === 'open-change' || button.progress !== null) return null;
  const target = button.action === 'type' || button.action === 'change' ? button.target : undefined;
  return { type: 'upgrade', owner, planet: button.planetId, kind: button.action, ...(target ? { target } : {}) };
}
