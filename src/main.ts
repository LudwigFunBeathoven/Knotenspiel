import { defaultConfig } from './config';
import { generateMap } from './gen/generate';
import { MouseInput } from './input/mouse';
import type { UpgradeButton } from './input/upgrade-buttons';
import { effectText } from './ui/effect-text';
import { FxSystem } from './render/fx';
import { Renderer } from './render/renderer';
import { GameClock } from './game/clock';
import { createMatch, stepMatch, type Match } from './game/match';
import type { Command } from './sim/types';
import { Progress } from './tutorial/progress';
import type { MissionId } from './tutorial/types';
import { DebugPanel } from './ui/debug';
import { Hud } from './ui/hud';
import { MissionSession } from './ui/mission-session';
import { MissionUi } from './ui/mission-ui';
import { applyUrlParams, debugEnabled } from './ui/params';
import { AI_LABELS, loadSettings, missionFromUrl, randomSeed, saveSettings, settingsFromUrl, SIZE_LABELS, type Settings } from './ui/settings';
import { StartScreen } from './ui/start-screen';
import { StrengthBar } from './ui/strength';

const search = window.location.search;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const config = applyUrlParams(defaultConfig, search);
const clock = new GameClock(config.tickRate);
const debugOn = debugEnabled(search);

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
const progress = new Progress(storage());
let seed: number | null = null;
let match: Match = createMatch(generateMap('s', 1, config), config, {}, 0);
/** The running tutorial mission, or null in a free game (REQ-N7.04). */
let mission: MissionSession | null = null;
let running = false;
let paused = false;
let pending: Command[] = [];
/** Missions left before their end, per mission (REQ-N7.13). */
const aborts = new Map<MissionId, number>();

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
input.onInputEvent = (e) => mission?.onInput(e);
const hud = new Hud(document.body, config, {
  onRestart: () => (mission ? startMission(mission.id, mission.restarts + 1) : startGame(settings, seed)),
  onNewMap: () => startGame(settings, randomSeed()),
  onMenu: () => (mission ? showMissions() : showMenu()),
  onPause: () => setPaused(true),
  onResume: () => setPaused(false),
  onSpeed: (speed) => {
    clock.speed = speed;
  },
});
const strength = new StrengthBar(document.body);
strength.setVisible(false);
const debug = debugOn ? new DebugPanel(document.body) : null;
const startScreen = new StartScreen(
  document.body,
  settings,
  (chosen) => {
    settings = chosen;
    saveSettings(storage(), settings);
    startGame(settings, settings.seed ?? randomSeed());
  },
  () => showMissions(),
);
const missionUi = new MissionUi(document.body, progress, {
  start: (id) => startMission(id, 0),
  back: showMenu,
  // After mission 4: a free game, preset Mittel / Leicht (REQ-N7.10).
  freeGame: () => {
    settings = { ...settings, size: 'm', ai: 'easy', seed: null };
    saveSettings(storage(), settings);
    showMenu();
  },
});
missionUi.onHintClick = () => mission?.hintClicked(performance.now());

/** Common start of a match: view, input, overlays, clock. */
function begin(next: Match): void {
  match = next;
  pending = [];
  input.cancel();
  input.selection.clear();
  input.enabled = true;
  fx.reset();
  renderer.setWorld(match.state.world);
  hud.setVisible(true);
  strength.setVisible(true);
  startScreen.hide();
  missionUi.hideAll();
  paused = false;
  clock.reset();
  running = true;
}

function startGame(choice: Settings, mapSeed: number | null): void {
  mission = null;
  seed = mapSeed ?? randomSeed();
  input.locks = {};
  hud.setMission(false);
  hud.setGame({ sizeLabel: SIZE_LABELS[choice.size], aiLabel: AI_LABELS[choice.ai], seed });
  begin(createMatch(generateMap(choice.size, seed, config), config, { enemy: choice.ai }, seed));
}

function startMission(id: MissionId, restarts: number): void {
  mission = new MissionSession(id, config, restarts);
  input.locks = mission.locks;
  hud.setMission(true);
  hud.setGame({ sizeLabel: `Mission ${id}`, aiLabel: null, seed: null });
  begin(mission.match);
}

function setPaused(value: boolean): void {
  if (!running || match.state.status !== 'playing') return;
  paused = value;
  input.enabled = !value;
  if (value) input.cancel();
  hud.setPaused(value);
}

function leaveGame(): void {
  if (mission && running) aborts.set(mission.id, (aborts.get(mission.id) ?? 0) + 1);
  running = false;
  paused = false;
  mission = null;
  strength.setVisible(false);
  input.cancel();
  hud.setVisible(false);
  missionUi.hideAll();
}

function showMenu(): void {
  leaveGame();
  startScreen.show(settings, progress.firstVisit());
  progress.markSeen();
}

function showMissions(): void {
  leaveGame();
  startScreen.hide();
  missionUi.showSelect();
}

/** One simulation tick, with the mission's script and steps around it. */
function tick(now: number): void {
  const player = pending;
  pending = [];
  const outside = mission ? mission.commands(player) : player;
  const rejected = stepMatch(match, outside);
  fx.consume(match.state.events, now, match.state);
  debug?.countTick();
  if (!mission) return;
  const result = mission.afterTick(player, rejected);
  if (!result) return;
  running = false;
  input.cancel();
  if (result === 'won') progress.complete(mission.id);
  const ended = mission;
  missionUi.showEnd(ended.id, result === 'won', ended.seconds(), () => startMission(ended.id, ended.restarts + 1), debugOn ? ended.run.log(match.state, ended.restarts, aborts.get(ended.id) ?? 0) : null);
}

let last = performance.now();

function frame(now: number): void {
  const elapsed = now - last;
  last = now;
  if (running && !paused) {
    for (let n = clock.advance(elapsed); n > 0 && running; n--) tick(now);
    input.sync();
  }
  fx.prune(now);
  if (mission && running) mission.hovered(input.getHoverButton()?.action ?? null, now);
  const shown = mission && running ? mission.frame(now) : null;
  if (mission && running) missionUi.setPlaying(shown!.goal, shown!.line, shown!.hint);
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
    tutorial: shown ? { target: shown.target, demo: shown.demo } : undefined,
  });
  if (running) strength.update(match.state, now);
  debug?.update(match, seed, now);
  if (running || !mission) hud.update(match);
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const fromUrl = settingsFromUrl(search, settings);
const missionId = missionFromUrl(search);
if (missionId) {
  startMission(missionId, 0);
} else if (fromUrl.direct) {
  settings = fromUrl.settings;
  startGame(settings, settings.seed ?? randomSeed());
} else {
  showMenu();
}
requestAnimationFrame(frame);
