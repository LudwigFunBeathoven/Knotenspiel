import { defaultConfig } from './config';
import mapData from './data/map-01.json';
import { MouseInput } from './input/mouse';
import { Renderer } from './render/renderer';
import { parseMap } from './sim/map';
import { createGame } from './sim/state';
import { step } from './sim/step';
import type { Command, GameState } from './sim/types';
import { Hud } from './ui/hud';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const config = defaultConfig;
const map = parseMap(mapData, config);
const tickMs = 1000 / config.tickRate;
/** Upper bound on simulated time per frame, so a hidden tab does not fast-forward. */
const MAX_FRAME_MS = 250;

let state: GameState = createGame(map);
let pending: Command[] = [];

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
}

let accumulator = 0;
let last = performance.now();

function frame(now: number): void {
  accumulator += Math.min(now - last, MAX_FRAME_MS);
  last = now;
  while (accumulator >= tickMs) {
    step(state, config, pending);
    pending = [];
    accumulator -= tickMs;
  }
  renderer.draw(state, input.getDrag(), accumulator / tickMs);
  hud.update(state);
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());
requestAnimationFrame(frame);
