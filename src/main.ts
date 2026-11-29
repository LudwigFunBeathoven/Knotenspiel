import { defaultConfig } from './config';
import mapData from './data/map-01.json';
import { generateMap } from './gen/generate';
import { MouseInput } from './input/mouse';
import { FxSystem } from './render/fx';
import { Renderer } from './render/renderer';
import { parseMap } from './sim/map';
import { createMatch, stepMatch, type Match } from './game/match';
import type { Command, MapDef } from './sim/types';
import { DebugPanel } from './ui/debug';
import { Hud } from './ui/hud';
import { applyUrlParams, debugEnabled } from './ui/params';
import {
  AI_LABELS,
  loadSettings,
  randomSeed,
  saveSettings,
  settingsFromUrl,
  SIZE_LABELS,
  type Settings,
} from './ui/settings';
import { StartScreen } from './ui/start-screen';

const search = window.location.search;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const config = applyUrlParams(defaultConfig, search);
const practiceMap = parseMap(mapData, config);
const tickMs = 1000 / config.tickRate;
/** Upper bound on simulated time per frame, so a hidden tab does not fast-forward. */
const MAX_FRAME_MS = 250;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

let settings: Settings = loadSettings(storage());
let seed: number | null = null;
let match: Match = createMatch(practiceMap, config, {}, 0);
let running = false;
let pending: Command[] = [];

const fx = new FxSystem(config.fx.enabled);
const renderer = new Renderer(canvas, config);
const input = new MouseInput(
  canvas,
  config,
  () => match.state,
  () => renderer.getView(),
  (command) => {
    if (running) pending.push(command);
  },
);
const hud = new Hud(document.body, config, {
  onRestart: () => startGame(settings, seed),
  onNewMap: () => startGame(settings, randomSeed()),
  onMenu: showMenu,
});
const debug = debugEnabled(search) ? new DebugPanel(document.body) : null;
const startScreen = new StartScreen(document.body, settings, (chosen) => {
  settings = chosen;
  saveSettings(storage(), settings);
  startGame(settings, settings.seed ?? randomSeed());
});

function buildMap(choice: Settings, mapSeed: number | null): MapDef {
  return choice.size === 'uebung' || mapSeed === null ? practiceMap : generateMap(choice.size, mapSeed, config);
}

function startGame(choice: Settings, mapSeed: number | null): void {
  const practice = choice.size === 'uebung';
  seed = practice ? null : mapSeed;
  // The practice map keeps its passive enemy; generated maps get the chosen AI level.
  match = createMatch(buildMap(choice, seed), config, practice ? {} : { enemy: choice.ai }, seed ?? 0);
  pending = [];
  input.cancel();
  fx.reset();
  renderer.setWorld(match.state.world);
  hud.setGame({ sizeLabel: SIZE_LABELS[choice.size], aiLabel: practice ? null : AI_LABELS[choice.ai], seed });
  hud.setVisible(true);
  startScreen.hide();
  running = true;
}

function showMenu(): void {
  running = false;
  input.cancel();
  hud.setVisible(false);
  startScreen.show(settings);
}

let accumulator = 0;
let last = performance.now();

function frame(now: number): void {
  const elapsed = Math.min(now - last, MAX_FRAME_MS);
  last = now;
  if (running) {
    accumulator += elapsed;
    while (accumulator >= tickMs) {
      stepMatch(match, pending);
      pending = [];
      fx.consume(match.state.events, now, match.state);
      debug?.countTick();
      accumulator -= tickMs;
    }
  }
  fx.prune(now);
  renderer.draw({
    state: match.state,
    drag: input.getDrag(now),
    alpha: accumulator / tickMs,
    fx,
    nowMs: now,
    debugAis: debug ? match.controllers : [],
  });
  debug?.update(match, seed, now);
  if (running) hud.update(match);
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const fromUrl = settingsFromUrl(search, settings);
if (fromUrl.direct) {
  settings = fromUrl.settings;
  startGame(settings, settings.seed ?? randomSeed());
} else {
  showMenu();
}
requestAnimationFrame(frame);
