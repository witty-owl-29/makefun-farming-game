// Boot and game loop for Sunmeadow Terraces: loads or creates the farm,
// runs the render/update loop, advances the swing animation and clock,
// and supports ?scene= showcase states used for screenshots.

import { createGameState, loadGame, saveGame, showcaseState } from './state.js';
import { rotateMarketPrices } from './economy.js';
import { drawWorld, VIEW_H, VIEW_W } from './render-world.js';
import { drawHud } from './render-hud.js';
import { handleCanvasClick, handleKeyDown, handleKeyUp, handleMouseMove, moveFarmer } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function bootState() {
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  if (scene) {
    const s = showcaseState(scene);
    rotateMarketPrices(s);
    return s;
  }
  const loaded = loadGame();
  if (loaded) return loaded;
  const fresh = createGameState(7);
  rotateMarketPrices(fresh);
  return fresh;
}

const state = bootState();
window.__sunmeadowState = state;
const demoScene = new URLSearchParams(window.location.search).get('scene');
if (demoScene) document.body.classList.add('bare');

let lastTime = performance.now();
let clockAcc = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now / 1000;
  moveFarmer(state, dt);
  if (demoScene) {
    // showcase mode: keep the tool mid-swing so the scene reads as action
    state.farmer.swing = 0.5 + Math.sin(t * 3.2) * 0.32;
  } else if (state.farmer.swing > 0) {
    state.farmer.swing += dt * 2.4;
    if (state.farmer.swing >= 1) state.farmer.swing = 0;
  }
  clockAcc += dt;
  if (clockAcc > 1 && !demoScene) {
    clockAcc = 0;
    state.timeOfDay = Math.min(0.85, state.timeOfDay + 0.004);
  }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state, t);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => handleKeyDown(state, event));
window.addEventListener('keyup', handleKeyUp);
canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW_W;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
  handleCanvasClick(state, x, y, event.shiftKey);
});
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW_W;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
  handleMouseMove(state, x, y);
});
window.addEventListener('beforeunload', () => saveGame(state));

requestAnimationFrame(frame);
