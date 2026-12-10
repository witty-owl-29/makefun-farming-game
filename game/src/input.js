// Input for Sunmeadow Terraces: keyboard movement, tool selection, mouse
// plot targeting, panel shortcuts and the tool-swing action that drives
// the simulation (hoe, plant, water, harvest, feed, spray, collect).

import { CROP_IDS } from './data-crops.js';
import { TOOLS, TOOL_TIERS } from './data-world.js';
import { advanceDay, collectGoods, completeQuest, feedAnimals, harvestTile, plantCrop, setTargetTile, sprayTile, tillSoil, waterTile } from './farm-sim.js';
import { buySeed, buyToolTier, buyUpgrade, sellGoods } from './economy.js';
import { loadGame, saveGame } from './state.js';
import { tileAtPoint, tileCenter } from './render-world.js';
import { playCoinSound, playDayBell, playErrorBuzz, playToolSound } from './audio.js';

export const keysDown = new Set();

export function areaTilesAround(state, col, row) {
  const area = TOOL_TIERS[state.toolTier].area;
  const tiles = [{ col, row }];
  if (area >= 3) tiles.push({ col: col - 1, row }, { col: col + 1, row });
  if (area >= 5) tiles.push({ col, row: row - 1 }, { col, row: row + 1 });
  return tiles;
}

export function handleMouseMove(state, x, y) {
  const tile = tileAtPoint(x, y);
  if (tile) setTargetTile(state, tile.col, tile.row);
  else state.target = null;
}

export function applyToolAtTile(state, col, row) {
  const tool = state.selectedTool;
  state.farmer.tool = tool;
  state.farmer.swing = 0.01;
  setTargetTile(state, col, row);
  const center = tileCenter(col, row);
  state.farmer.dir = center.x < state.farmer.x ? 'left' : 'right';
  let last = { ok: false, reason: 'Nothing happened' };
  let successes = 0;
  for (const tile of areaTilesAround(state, col, row)) {
    let result;
    if (tool === 'hoe') result = tillSoil(state, tile.col, tile.row);
    else if (tool === 'seeds') result = plantCrop(state, tile.col, tile.row, state.selectedSeed);
    else if (tool === 'can') result = waterTile(state, tile.col, tile.row);
    else if (tool === 'scythe') result = harvestTile(state, tile.col, tile.row);
    else if (tool === 'spray') result = sprayTile(state, tile.col, tile.row);
    else result = { ok: false, reason: 'Walk to the pen and press Space to use this' };
    last = result;
    if (result.ok) successes += 1;
  }
  if (successes > 0) {
    playToolSound(tool);
    const names = { hoe: 'Tilled', seeds: `Planted ${state.selectedSeed}`, can: 'Watered', scythe: 'Harvested', spray: 'Sprayed pests away' };
    state.message = `${names[tool] || 'Done'}${successes > 1 ? ` ×${successes}` : ''}!`;
  } else {
    playErrorBuzz();
    state.message = last.reason || 'Cannot do that here';
  }
  return successes > 0;
}

export function useToolAtFarmer(state) {
  const tool = state.selectedTool;
  state.farmer.tool = tool;
  state.farmer.swing = 0.01;
  if (tool === 'feed' || tool === 'basket') {
    const order = ['chicken', 'cow', 'goat', 'bees'];
    for (const id of order) {
      const result = tool === 'feed' ? feedAnimals(state, id) : collectGoods(state, id);
      if (result.ok) {
        playToolSound(tool);
        state.message = tool === 'feed' ? `Fed the ${id}s.` : `Collected ${result.count} ${result.good}.`;
        return true;
      }
    }
    playErrorBuzz();
    state.message = tool === 'feed' ? 'All animals are fed (or feed is too dear).' : 'No goods ready yet — feed animals, then sleep.';
    return false;
  }
  const tile = tileAtPoint(state.farmer.x, state.farmer.y + 30);
  if (!tile) {
    state.message = 'Stand beside a plot to use the tool.';
    return false;
  }
  return applyToolAtTile(state, tile.col, tile.row);
}

export function cycleSeed(state, step = 1) {
  const idx = CROP_IDS.indexOf(state.selectedSeed);
  state.selectedSeed = CROP_IDS[(idx + step + CROP_IDS.length) % CROP_IDS.length];
  state.message = `Seed bag: ${state.selectedSeed} (${state.seeds[state.selectedSeed]} left)`;
}

export function sleepAndEndDay(state) {
  const result = advanceDay(state);
  playDayBell();
  saveGame(state);
  return result;
}

export function handleKeyDown(state, event) {
  const key = event.key;
  keysDown.add(key.toLowerCase());
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) {
    state.selectedTool = tool.id;
    state.farmer.tool = tool.id;
    state.message = `${tool.name}: ${tool.action}`;
    return;
  }
  if (key === 'Tab') { event.preventDefault(); cycleSeed(state, event.shiftKey ? -1 : 1); return; }
  if (key === ' ' || key === 'Spacebar') { event.preventDefault(); useToolAtFarmer(state); return; }
  if (key === 'Enter') { sleepAndEndDay(state); return; }
  const lower = key.toLowerCase();
  if (lower === 'm') state.panel = state.panel === 'market' ? 'none' : 'market';
  else if (lower === 'i') state.panel = state.panel === 'inventory' ? 'none' : 'inventory';
  else if (lower === 'c') state.panel = state.panel === 'calendar' ? 'none' : 'calendar';
  else if (lower === 'h') state.panel = state.panel === 'help' ? 'none' : 'help';
  else if (lower === 'q') {
    const ready = state.activeQuests.find((qid) => completeQuest(state, qid).ok);
    if (ready) { playCoinSound(); state.message = 'Quest complete! Reward paid.'; }
    else { state.panel = state.panel === 'quests' ? 'none' : 'quests'; }
  } else if (lower === 's') {
    state.message = saveGame(state) ? 'Farm saved.' : 'Save unavailable in this browser.';
  } else if (lower === 'l') {
    const loaded = loadGame();
    if (loaded) { Object.assign(state, loaded); state.message = 'Save loaded.'; }
    else state.message = 'No save found yet — press S to save.';
  } else if (lower === 'u') {
    const r = buyToolTier(state);
    state.message = r.ok ? `${r.tier.name} tools! Wider swings.` : r.reason;
    if (r.ok) playCoinSound();
  } else if (lower === 'g') {
    const next = !state.upgrades.land1 ? 'land1' : 'land2';
    const r = buyUpgrade(state, next);
    state.message = r.ok ? `${r.upgrade.name} opened!` : r.reason;
    if (r.ok) playCoinSound();
  } else if (lower === 'v') {
    const r = buyUpgrade(state, 'sprinkler');
    state.message = r.ok ? 'Sprinkler installed on the top terrace.' : r.reason;
    if (r.ok) playCoinSound();
  } else if (lower === 'b') {
    const r = buyUpgrade(state, 'greenhouse');
    state.message = r.ok ? 'Greenhouse built! Winter grows at full speed.' : r.reason;
    if (r.ok) playCoinSound();
  }
}

export function handleKeyUp(event) {
  keysDown.delete(event.key.toLowerCase());
}

export function moveFarmer(state, dt) {
  const speed = 190;
  let dx = 0, dy = 0;
  if (keysDown.has('a') || keysDown.has('arrowleft')) dx -= 1;
  if (keysDown.has('d') || keysDown.has('arrowright')) dx += 1;
  if (keysDown.has('w') || keysDown.has('arrowup')) dy -= 1;
  if (keysDown.has('s') || keysDown.has('arrowdown')) dy += 1;
  if (dx === 0 && dy === 0) return;
  const len = Math.hypot(dx, dy);
  state.farmer.x = Math.max(24, Math.min(1256, state.farmer.x + (dx / len) * speed * dt));
  state.farmer.y = Math.max(120, Math.min(648, state.farmer.y + (dy / len) * speed * dt));
  if (dx < 0) state.farmer.dir = 'left';
  else if (dx > 0) state.farmer.dir = 'right';
  else state.farmer.dir = dy < 0 ? 'up' : 'down';
}

export function handleCanvasClick(state, x, y, shiftKey) {
  // action buttons (bottom right)
  if (y > 658 && x > 974) {
    const col = x > 1118 ? 1 : 0;
    const row = y > 684 ? 1 : 0;
    const ids = [['sleep', 'market'], ['quests', 'calendar']];
    const id = ids[row][col];
    if (id === 'sleep') sleepAndEndDay(state);
    else state.panel = state.panel === id ? 'none' : id;
    return;
  }
  // market rows: sell / buy (geometry matches drawMarketPanel)
  if (state.panel === 'market' && x > 196 && x < 708 && y > 180 && y < 488) {
    const idx = Math.floor((y - 180) / 22);
    const cropId = CROP_IDS[idx];
    if (cropId) {
      if (shiftKey) {
        const r = buySeed(state, cropId, 1);
        state.message = r.ok ? `Bought 1 ${cropId} seed for ${r.cost}c.` : r.reason;
      } else {
        const r = sellGoods(state, cropId, 1);
        state.message = r.ok ? `Sold 1 ${cropId} for ${r.earned}c${r.neighbour ? ` (${r.neighbour} bonus!)` : ''}.` : r.reason;
        if (r.ok) playCoinSound();
      }
      return;
    }
  }
  // farmhouse: sleep
  if (x > 30 && x < 200 && y > 76 && y < 196) { sleepAndEndDay(state); return; }
  // market stall: open market
  if (x > 940 && x < 1240 && y > 190 && y < 340) { state.panel = 'market'; return; }
  // animal pen: feed or collect with current tool
  if (x > 945 && x < 1245 && y > 385 && y < 545) {
    state.selectedTool = state.selectedTool === 'basket' ? 'basket' : 'feed';
    useToolAtFarmer(state);
    return;
  }
  const tile = tileAtPoint(x, y);
  if (tile) applyToolAtTile(state, tile.col, tile.row);
}
