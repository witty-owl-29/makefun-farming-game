// Game state for Sunmeadow Terraces: creation, saving, loading, and the
// seeded showcase farms the screenshots are rendered from (real saves the
// game itself can load and keep playing).

import { CROP_IDS, CROPS } from './data-crops.js';
import { ANIMALS, CONTRACT_TEMPLATES, MILL_GOOD_IDS, QUESTS, UPGRADES, makeContractFromTemplate } from './data-world.js';

// Five terraces of two plot rows each: three open at the start, the
// two lower terraces locked until Terrace Row A and B are bought.
export const GRID_COLS = 12;
export const GRID_ROWS = 10;
export const BASE_ROWS = 6;
export const TERRACE_COUNT = 5;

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
  const milled = {};
  for (const id of MILL_GOOD_IDS) milled[id] = 0;
  const goods = {};
  const animalsFed = {};
  const goodsReady = {};
  for (const [id, animal] of Object.entries(ANIMALS)) {
    goods[animal.good.toLowerCase()] = 0;
    animalsFed[id] = false;
    goodsReady[id] = 0;
  }
  const upgrades = {};
  for (const up of UPGRADES) upgrades[up.id] = false;
  return {
    seed,
    day: 1,
    coins: 60,
    energy: 100,
    maxEnergy: 100,
    plots,
    seeds,
    harvest,
    goods,
    milled,
    animalsFed,
    goodsReady,
    toolTier: 0,
    selectedTool: 'hoe',
    selectedSeed: 'wheat',
    upgrades,
    contracts: CONTRACT_TEMPLATES.slice(0, 3).map((tpl) => makeContractFromTemplate(tpl, 1)),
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

// A rich mid-game farm used for screenshots: all five terraces open
// and dense, twenty-four crops at mixed stages, eight animal kinds
// fed, mill goods stocked, contracts on the board. It is a legal
// state the player can keep playing from.
export function showcaseState(scene) {
  const s = createGameState(42);
  for (const id of ['tool2', 'tool3', 'land1', 'land2', 'sprinkler', 'waterwheel', 'mill', 'basket2', 'pestnet', 'beehive2', 'well', 'compost', 'rainbarrel', 'orchard', 'marketcart', 'solarlamp', 'seedvault']) {
    s.upgrades[id] = true;
  }
  s.maxEnergy = 125;
  s.toolTier = 2;
  s.coins = 486;
  s.energy = 72;
  s.stats = { planted: 148, harvested: 96, sold: 81, earned: 1240 };
  // every plot planted: the stride-7 cycle guarantees all
  // twenty-four crops appear in the first twenty-four plots and
  // keeps shifting on later rows, ages cycle through all stages
  const ageRatios = [1.0, 0.78, 1.0, 0.3, 0.55, 0.92, 1.0, 0.12];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    const row = Math.floor(i / GRID_COLS);
    const col = i % GRID_COLS;
    const crop = CROP_IDS[(i * 7 + Math.floor(i / CROP_IDS.length) * 3) % CROP_IDS.length];
    const p = plotAt(s, col, row);
    if (!p) continue;
    p.tilled = true;
    p.crop = crop;
    p.age = CROPS[crop].growDays * ageRatios[i % ageRatios.length];
    // terraces 1-3 are watered by sprinkler and waterwheel brook
    p.watered = row < 6 || i % 3 !== 2;
    p.fertilized = i % 5 === 0;
  }
  const pestPlot = plotAt(s, 9, 2);
  if (pestPlot) pestPlot.pest = true;
  const seedCounts = [12, 9, 7, 4, 8, 6, 5, 6, 7, 5, 3, 4, 9, 5, 6, 5, 4, 6, 8, 5, 6, 4, 7, 6];
  const harvestCounts = [14, 9, 11, 3, 8, 7, 6, 5, 4, 6, 2, 3, 10, 4, 5, 4, 6, 5, 7, 4, 6, 3, 5, 4];
  CROP_IDS.forEach((id, i) => { s.seeds[id] = seedCounts[i]; s.harvest[id] = harvestCounts[i]; });
  s.goods = { egg: 8, milk: 4, cheese: 3, honey: 5, wool: 6, feather: 5, truffle: 3, fleece: 4 };
  s.milled = { flour: 4, cheesewheel: 2, jam: 3, honeyjar: 2, cloth: 2, pickles: 3, oil: 2, lemoncurd: 2 };
  s.goodsReady = { chicken: 3, cow: 1, goat: 1, bees: 2, sheep: 2, duck: 3, pig: 2, alpaca: 2 };
  s.animalsFed = { chicken: true, cow: true, goat: true, bees: true, sheep: true, duck: true, pig: true, alpaca: true };
  s.questsDone = ['q1', 'q3'];
  s.activeQuests = ['q2', 'q4', 'q6'];
  // contracts on the board: one ready to deliver, one mid-progress,
  // one festival order — deadlines set per scene below
  s.contracts = [
    makeContractFromTemplate(CONTRACT_TEMPLATES[1], 10),
    makeContractFromTemplate(CONTRACT_TEMPLATES[0], 10),
    makeContractFromTemplate(CONTRACT_TEMPLATES[3], 10),
  ];
  // each scene is a later moment of the same farm: coins, energy and
  // lifetime stats move logically from shot to shot, and the farmer
  // stands clear of every label and panel in the frame
  if (scene === 'cover') {
    s.day = 12; s.weather = 'sunny'; s.timeOfDay = 0.32;
    s.coins = 486; s.energy = 72;
    s.stats = { planted: 148, harvested: 96, sold: 81, earned: 1240 };
    s.selectedTool = 'can'; s.farmer.tool = 'can'; s.farmer.swing = 0.55;
    s.farmer.x = 448; s.farmer.y = 350; s.farmer.dir = 'down';
    s.contracts[0].deadlineDay = 13; s.contracts[1].deadlineDay = 14; s.contracts[2].deadlineDay = 13;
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
    s.farmer.x = 352; s.farmer.y = 258; s.farmer.dir = 'right';
    s.target = { col: 6, row: 1 };
    const pepperTile = plotAt(s, 6, 1);
    pepperTile.crop = 'pepper'; pepperTile.age = CROPS.pepper.growDays; pepperTile.watered = true;
    s.contracts[0].deadlineDay = 20; s.contracts[1].deadlineDay = 21; s.contracts[2].deadlineDay = 20;
    // hero portrait: the farmer close-up with scythe, seed pouch and
    // harvest basket in big rows, terraces still visible at the edges
    s.panel = 'hero';
    s.message = 'Harvest time! Pumpkins and grapes are ripe.';
  } else if (scene === 'market') {
    s.day = 13; s.weather = 'sunny'; s.timeOfDay = 0.42;
    s.coins = 845; s.energy = 64;
    s.stats = { planted: 159, harvested: 118, sold: 122, earned: 2010 };
    s.selectedTool = 'basket'; s.farmer.tool = 'basket'; s.farmer.swing = 0.3;
    // on the path at the pond's north edge, below the neighbour
    // quest board and clear of the market panel and stall sign
    s.farmer.x = 820; s.farmer.y = 430; s.farmer.dir = 'right';
    s.panel = 'market';
    s.contracts[0].deadlineDay = 14; s.contracts[1].deadlineDay = 15; s.contracts[2].deadlineDay = 14;
    s.message = 'Sun Market day: Mira pays +40% for wheat!';
  } else if (scene === 'winter') {
    // Lantern Night itself: winter day 6 after dark, the snow market
    // lit by lantern strings, with the season price calendar below
    s.day = 27; s.weather = 'snow'; s.timeOfDay = 0.82;
    s.coins = 1040; s.energy = 81;
    s.stats = { planted: 214, harvested: 187, sold: 166, earned: 2685 };
    s.upgrades.greenhouse = true;
    s.selectedTool = 'basket'; s.farmer.tool = 'basket'; s.farmer.swing = 0.5;
    // beside the snow-market stall, above the price calendar strip
    s.farmer.x = 640; s.farmer.y = 440; s.farmer.dir = 'right';
    s.panel = 'festival';
    s.contracts[0].deadlineDay = 28; s.contracts[1].deadlineDay = 29; s.contracts[2].deadlineDay = 28;
    s.message = 'The snow market is open — lanterns lit, stalls full.';
  }
  return s;
}
