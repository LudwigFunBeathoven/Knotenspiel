import type { AiLevelSpec, GameConfig } from '../config';
import type { Command, Faction, GameState, Planet } from '../sim/types';
import type { Threat } from './estimate';
import { travelSeconds } from './paths';

/** What the defence needs from the controller's decision. */
export interface DefendContext {
  state: GameState;
  config: GameConfig;
  spec: AiLevelSpec;
  faction: Faction;
  own: Planet[];
  threatened: Map<string, Threat>;
  reserved: Map<string, number>;
  available: (p: Planet) => number;
  command: (from: Planet, targetId: string, ships: number) => Command | null;
}

/**
 * Reinforces a threatened planet from helpers that arrive in time; Hard evacuates a planet that
 * cannot be held shortly before the attack lands (REQ-N2.05). All or nothing: without enough help no order.
 */
export function defend(ctx: DefendContext, t: Threat): Command[] {
  const { state, config, faction, own, threatened, reserved } = ctx;
  const time = (a: Planet, b: Planet) => travelSeconds(state, config, faction, a, b);
  const helpers = own
    .filter((p) => p !== t.planet && !threatened.has(p.id))
    .map((p) => ({ p, time: time(p, t.planet) }))
    .filter((h) => h.time < t.eta)
    .sort((a, b) => a.time - b.time);
  const commands: Command[] = [];
  let missing = t.deficit;
  for (const { p } of helpers) {
    if (missing <= 0) break;
    const give = Math.min(missing, ctx.available(p));
    const cmd = give > 0 ? ctx.command(p, t.planet.id, give) : null;
    if (!cmd) continue;
    reserved.set(p.id, (reserved.get(p.id) ?? 0) + give);
    missing -= give;
    commands.push(cmd);
  }
  if (missing > 0 && ctx.spec.defense === 'evacuate' && t.eta <= config.ai.evacuateLead) {
    // Cannot be held: move the garrison to the nearest safe own planet before the attack lands.
    const refuge = own
      .filter((p) => p !== t.planet && !threatened.has(p.id))
      .sort((a, b) => time(t.planet, a) - time(t.planet, b))[0];
    const cmd = refuge ? ctx.command(t.planet, refuge.id, t.planet.ships) : null;
    return cmd ? [cmd] : commands;
  }
  return missing > 0 ? [] : commands;
}
