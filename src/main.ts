import { defaultConfig } from './config';
import mapData from './data/map-01.json';
import { Renderer } from './render/renderer';
import { parseMap } from './sim/map';
import { createGame } from './sim/state';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const config = defaultConfig;
const map = parseMap(mapData, config);
const state = createGame(map);
const renderer = new Renderer(canvas, config);

function frame(): void {
  renderer.draw(state);
  requestAnimationFrame(frame);
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());
requestAnimationFrame(frame);
