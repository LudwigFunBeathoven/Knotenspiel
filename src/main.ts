import { defaultConfig } from './config';
import mapData from './data/map-01.json';
import { MouseInput } from './input/mouse';
import { FxSystem } from './render/fx';
import { Renderer } from './render/renderer';
import { parseMap } from './sim/map';
import { createGame } from './sim/state';
import { step } from './sim/step';
import type { Command, GameState } from './sim/types';
import { Hud } from './ui/hud';
import { applyUrlParams } from './ui/params';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const config = applyUrlParams(defaultConfig, window.location.search);
const map = parseMap(mapData, config);
const tickMs = 1000 / config.tickRate;
/** Upper bound on simulated time per frame, so a hidden tab does not fast-forward. */
const MAX_FRAME_MS = 250;

let state: GameState = createGame(map);
let pending: Command[] = [];

const fx = new FxSystem(config.fx.enabled);
const renderer = new Renderer(canvas, config);
const input = new MouseInput(
  canvas,
  config,
  () => state,
  () => renderer.getView(),
  (command) => pending.push(command),
);
const hud = new Hud(document.body, config, restart);

function restart(): void {
  state = createGame(map);
  pending = [];
  input.cancel();
  fx.reset();
}

let accumulator = 0;
let last = performance.now();

function frame(now: number): void {
  accumulator += Math.min(now - last, MAX_FRAME_MS);
  last = now;
  while (accumulator >= tickMs) {
    step(state, config, pending);
    pending = [];
    fx.consume(state.events, now, state);
    accumulator -= tickMs;
  }
  fx.prune(now);
  renderer.draw({ state, drag: input.getDrag(now), alpha: accumulator / tickMs, fx, nowMs: now });
  hud.update(state);
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());
requestAnimationFrame(frame);
