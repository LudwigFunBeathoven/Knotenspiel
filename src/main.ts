import { defaultConfig } from './config';
import mapData from './data/map-01.json';
import { generateMap } from './gen/generate';
import { MouseInput } from './input/mouse';
import type { UpgradeButton } from './input/upgrade-buttons';
import { effectText } from './ui/effect-text';
import { FxSystem } from './render/fx';
import { Renderer } from './render/renderer';
import { parseMap } from './sim/map';
import { GameClock } from './game/clock';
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
import { StrengthBar } from './ui/strength';

const search = window.location.search;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const config = applyUrlParams(defaultConfig, search);
const practiceMap = parseMap(mapData, config);
const clock = new GameClock(config.tickRate);
const PRACTICE_HINTS = [
  'Schiffe fliegen über Routen. Durch fremde Planeten führt kein Weg.',
  'Klicke kurz auf einen eigenen Planeten, um ihn auszubauen oder zur Hauptstadt zu machen.',
];

/** Effect sentence of the menu button under the pointer (REQ-N5.11). */
function tooltipFor(): { button: UpgradeButton; text: string } | null {
  const button = running && !paused ? input.getHoverButton() : null;
  return button ? { button, text: effectText(config, match.state, button) } : null;
}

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
let paused = false;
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
  onPause: () => setPaused(true),
  onResume: () => setPaused(false),
  onSpeed: (speed) => {
    clock.speed = speed;
  },
});
const strength = new StrengthBar(document.body);
strength.setVisible(false);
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
  strength.setVisible(true);
  startScreen.hide();
  input.selection.clear();
  input.enabled = true;
  paused = false;
  clock.reset();
  hud.showHints(practice ? PRACTICE_HINTS : []);
  running = true;
}

function setPaused(value: boolean): void {
  if (!running || match.state.status !== 'playing') return;
  paused = value;
  input.enabled = !value;
  if (value) input.cancel();
  hud.setPaused(value);
}

function showMenu(): void {
  running = false;
  paused = false;
  strength.setVisible(false);
  input.cancel();
  hud.setVisible(false);
  startScreen.show(settings);
}

let last = performance.now();

function frame(now: number): void {
  const elapsed = now - last;
  last = now;
  if (running && !paused) {
    for (let n = clock.advance(elapsed); n > 0; n--) {
      stepMatch(match, pending);
      pending = [];
      fx.consume(match.state.events, now, match.state);
      debug?.countTick();
    }
    input.sync();
  }
  fx.prune(now);
  renderer.draw({
    state: match.state,
    drag: input.getDrag(now),
    alpha: clock.alpha(),
    fx,
    nowMs: now,
    debugAis: debug ? match.controllers : [],
    selected: input.selection.list(),
    box: input.getBox(),
    buttons: running && !paused ? input.getButtons() : [],
    tooltip: tooltipFor(),
  });
  if (running) strength.update(match.state, now);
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
