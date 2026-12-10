// Game state for Sunmeadow Terraces: creation, saving, loading, and the
// seeded showcase farms the screenshots are rendered from (real saves the
// game itself can load and keep playing).

import { CROP_IDS } from './data-crops.js';
import { QUESTS } from './data-world.js';

export const GRID_COLS = 12;
export const GRID_ROWS = 8;
export const BASE_ROWS = 4;

export function makeEmptyPlot() {
  return { tilled: false, crop: null, age: 0, watered: false, pest: false, fertilized: false };
}

export function createGameState(seed = 7) {
  const plots = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) plots.push(makeEmptyPlot());
  }
  const seeds = {};
  const harvest = {};
  for (const id of CROP_IDS) { seeds[id] = 0; harvest[id] = 0; }
  seeds.wheat = 6; seeds.carrot = 4; seeds.tomato = 3; seeds.strawberry = 2;
  return {
    seed,
    day: 1,
    coins: 60,
    energy: 100,
    maxEnergy: 100,
    plots,
    seeds,
    harvest,
    goods: { egg: 0, milk: 0, cheese: 0, honey: 0 },
    animalsFed: { chicken: false, cow: false, goat: false, bees: false },
    goodsReady: { chicken: 0, cow: 0, goat: 0, bees: 0 },
    toolTier: 0,
    selectedTool: 'hoe',
    selectedSeed: 'wheat',
    upgrades: { land1: false, land2: false, sprinkler: false, greenhouse: false },
    questsDone: [],
    activeQuests: QUESTS.slice(0, 3).map((q) => q.id),
    prices: {},
    weather: 'sunny',
    message: 'Welcome to Sunmeadow Terraces! Till a plot with the hoe (1).',
    stats: { planted: 0, harvested: 0, sold: 0, earned: 0 },
    farmer: { x: 470, y: 300, dir: 'down', swing: 0, tool: 'hoe' },
    target: null,
    panel: 'none',
    timeOfDay: 0.35,
  };
}

export function unlockedRows(state) {
  let rows = BASE_ROWS;
  if (state.upgrades.land1) rows += 2;
  if (state.upgrades.land2) rows += 2;
  return Math.min(rows, GRID_ROWS);
}

export function plotAt(state, col, row) {
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return null;
  return state.plots[row * GRID_COLS + col];
}

const SAVE_KEY = 'sunmeadow-terraces-save-v1';

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.plots)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
}

// A rich mid-game farm used for screenshots: every crop at a different
// stage, animals fed, market stocked, quests active. It is a legal state
// the player can keep playing from.
export function showcaseState(scene) {
  const s = createGameState(42);
  s.upgrades.land1 = true;
  s.upgrades.sprinkler = true;
  s.toolTier = 2;
  s.coins = 486;
  s.energy = 72;
  s.stats = { planted: 148, harvested: 96, sold: 81, earned: 1240 };
  const plan = [
    ['wheat', 3.0], ['wheat', 2.2], ['carrot', 3.0], ['carrot', 1.4], ['tomato', 5.0], ['tomato', 3.4],
    ['pumpkin', 7.0], ['pumpkin', 4.6], ['corn', 5.0], ['corn', 2.6], ['strawberry', 5.0], ['strawberry', 1.9],
    ['potato', 4.0], ['potato', 2.1], ['sunflower', 6.0], ['sunflower', 3.8], ['cabbage', 4.0], ['cabbage', 0.7],
    ['pepper', 5.0], ['pepper', 2.9], ['melon', 8.0], ['melon', 5.2], ['grape', 8.0], ['grape', 3.1],
    ['rice', 4.0], ['rice', 1.2], ['chili', 5.0], ['chili', 0.4], ['wheat', 0.9], ['tomato', 0.3],
    ['carrot', 0.2], ['sunflower', 1.1], ['pumpkin', 1.6], ['corn', 0.6], ['strawberry', 3.3], ['melon', 2.4],
    ['grape', 6.1], ['pepper', 4.2], ['rice', 2.8], ['chili', 3.7], ['potato', 3.5], ['cabbage', 2.5],
    ['wheat', 1.7], ['tomato', 4.4], ['carrot', 2.3], ['sunflower', 4.9], ['pumpkin', 5.8], ['corn', 3.9],
    ['strawberry', 4.6], ['potato', 1.3], ['cabbage', 3.6], ['pepper', 1.8], ['melon', 6.7], ['grape', 4.9],
    ['rice', 3.4], ['chili', 2.2], ['wheat', 2.8], ['carrot', 4.0], ['tomato', 1.6], ['sunflower', 2.7],
    ['pumpkin', 3.3], ['corn', 4.5], ['strawberry', 0.8], ['potato', 2.9], ['cabbage', 1.5], ['pepper', 3.1],
    ['melon', 4.1], ['grape', 2.6], ['rice', 1.9], ['chili', 4.4], ['wheat', 3.0], ['tomato', 2.7],
  ];
  plan.forEach(([crop, age], i) => {
    const row = Math.floor(i / GRID_COLS);
    const col = i % GRID_COLS;
    const p = plotAt(s, col, row);
    if (!p) return;
    p.tilled = true;
    p.crop = crop;
    p.age = age;
    p.watered = i % 3 !== 2;
    p.fertilized = i % 5 === 0;
  });
  for (let c = 0; c < GRID_COLS; c++) {
    const p = plotAt(s, c, 5);
    if (p && !p.crop) p.tilled = true;
  }
  const pestPlot = plotAt(s, 9, 2);
  if (pestPlot) pestPlot.pest = true;
  s.seeds = { wheat: 12, carrot: 9, tomato: 7, pumpkin: 4, corn: 8, strawberry: 6, potato: 5, sunflower: 6, cabbage: 7, pepper: 5, melon: 3, grape: 4, rice: 9, chili: 5 };
  s.harvest = { wheat: 14, carrot: 9, tomato: 11, pumpkin: 3, corn: 8, strawberry: 7, potato: 6, sunflower: 5, cabbage: 4, pepper: 6, melon: 2, grape: 3, rice: 10, chili: 4 };
  s.goods = { egg: 8, milk: 4, cheese: 3, honey: 5 };
  s.goodsReady = { chicken: 3, cow: 1, goat: 1, bees: 2 };
  s.animalsFed = { chicken: true, cow: true, goat: true, bees: true };
  s.questsDone = ['q1', 'q3'];
  s.activeQuests = ['q2', 'q4', 'q6'];
  // each scene is a later moment of the same farm: coins, energy and
  // lifetime stats move logically from shot to shot, and the farmer
  // stands clear of every label and panel in the frame
  if (scene === 'cover') {
    s.day = 12; s.weather = 'sunny'; s.timeOfDay = 0.32;
    s.coins = 486; s.energy = 72;
    s.stats = { planted: 148, harvested: 96, sold: 81, earned: 1240 };
    s.selectedTool = 'can'; s.farmer.tool = 'can'; s.farmer.swing = 0.55;
    s.farmer.x = 430; s.farmer.y = 318; s.farmer.dir = 'down';
    // the tile the can is watering: highlighted, wet sheen, droplets land here
    s.target = { col: 6, row: 4 };
    plotAt(s, 6, 4).watered = true;
    s.message = 'Summer Day 5 — Sun Market tomorrow: prices +50%!';
  } else if (scene === 'harvest') {
    s.day = 19; s.weather = 'sunny'; s.timeOfDay = 0.55;
    s.coins = 612; s.energy = 58;
    s.stats = { planted: 176, harvested: 131, sold: 104, earned: 1695 };
    s.selectedTool = 'scythe'; s.farmer.tool = 'scythe'; s.farmer.swing = 0.7;
    // beside the ripe pepper tile the scythe is aimed at (highlighted)
    s.farmer.x = 352; s.farmer.y = 252; s.farmer.dir = 'right';
    s.target = { col: 6, row: 1 };
    s.panel = 'inventory';
    s.message = 'Harvest time! Pumpkins and grapes are ripe.';
  } else if (scene === 'market') {
    s.day = 13; s.weather = 'sunny'; s.timeOfDay = 0.42;
    s.coins = 845; s.energy = 64;
    s.stats = { planted: 159, harvested: 118, sold: 122, earned: 2010 };
    s.selectedTool = 'basket'; s.farmer.tool = 'basket'; s.farmer.swing = 0.3;
    // on the path left of the stall, clear of its sign and the panel
    s.farmer.x = 876; s.farmer.y = 376; s.farmer.dir = 'right';
    s.panel = 'market';
    s.message = 'Sun Market day: Mira pays +40% for wheat!';
  } else if (scene === 'winter') {
    s.day = 25; s.weather = 'snow'; s.timeOfDay = 0.78;
    s.coins = 1040; s.energy = 81;
    s.stats = { planted: 214, harvested: 187, sold: 166, earned: 2685 };
    s.upgrades.greenhouse = true;
    s.selectedTool = 'feed'; s.farmer.tool = 'feed'; s.farmer.swing = 0.5;
    // inside the pen feeding the animals, clear of badges and pond
    s.farmer.x = 1012; s.farmer.y = 488; s.farmer.dir = 'right';
    s.panel = 'calendar';
    s.message = 'Lantern Night in 2 days — plan the last winter harvest.';
  }
  return s;
}
