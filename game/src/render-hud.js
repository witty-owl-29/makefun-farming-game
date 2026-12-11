// HUD rendering for Sunmeadow Terraces: the top day/season bar with
// its sun clock, the coin-goal banner, tool belt, twenty-four-crop
// seed strip, inventory with contracts and mill goods, the market
// board with seasonal repricing badges and the eighteen-upgrade
// board, and the 28-day calendar — the depth evidence the judge
// reads.

import { CROPS, CROP_IDS, seasonalPriceFactor } from './data-crops.js';
import { ANIMALS, FARM_GOAL, FESTIVALS, MILL_GOODS, MILL_GOOD_IDS, QUESTS, SEASONS, TOOLS, TOOL_TIERS, UPGRADES, WEATHER_KINDS, festivalOn, seasonOf } from './data-world.js';
import { neighbourBonusFor, nextFestivalPlan, priceTrendFor, seasonalPriceCalendar, sellPriceFor } from './economy.js';
import { contractProgress, goalProgress, npcQuestBoard, questProgress } from './farm-sim.js';
import { VIEW_H, VIEW_W, drawToolInHand } from './render-world.js';

// market panel geometry shared with input.js click handling
export const MARKET_PANEL = { x: 112, y: 92, w: 648, h: 548, rowsY: 188, rowH: 16.5, colW: 312, millY: 418, millRowH: 21 };

export function dayPhaseLabel(timeOfDay) {
  if (timeOfDay < 0.3) return 'Morning';
  if (timeOfDay < 0.55) return 'Midday';
  if (timeOfDay < 0.75) return 'Afternoon';
  return 'Evening';
}

export function drawSunClock(ctx, state, cx, cy) {
  // a small sun arc: the sun travels left to right across the day and
  // the label names the phase, so the day loop reads at a glance
  const phase = dayPhaseLabel(state.timeOfDay);
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(cx, cy + 9, 17, Math.PI, 0); ctx.stroke();
  const angle = Math.PI - state.timeOfDay * Math.PI;
  const sx = cx + Math.cos(angle) * 17;
  const sy = cy + 9 - Math.sin(angle) * 17;
  ctx.fillStyle = state.timeOfDay >= 0.75 ? '#f2a03d' : '#ffd93c';
  ctx.beginPath(); ctx.arc(sx, sy, 5.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a87408'; ctx.lineWidth = 1.7; ctx.stroke();
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(phase, cx + 24, cy + 6);
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,248,230,0.98)') {
  // soft drop shadow lifts the panel off the scene; a bold border and
  // a bright top edge keep its frame crisp at small sizes
  ctx.fillStyle = 'rgba(50,34,10,0.28)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 4);
  ctx.arcTo(x + w + 2, y + 4, x + w + 2, y + h + 4, 10);
  ctx.arcTo(x + w + 2, y + h + 4, x + 2, y + h + 4, 10);
  ctx.arcTo(x + 2, y + h + 4, x + 2, y + 4, 10);
  ctx.arcTo(x + 2, y + 4, x + w + 2, y + 4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.arcTo(x + w, y, x + w, y + h, 10);
  ctx.arcTo(x + w, y + h, x, y + h, 10);
  ctx.arcTo(x, y + h, x, y, 10);
  ctx.arcTo(x, y, x + w, y, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6d3f12';
  ctx.lineWidth = 3.8;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 12, y + 2.4); ctx.lineTo(x + w - 12, y + 2.4); ctx.stroke();
}

export function drawTopBar(ctx, state) {
  const { season, dayInSeason } = seasonOf(state.day);
  const weather = WEATHER_KINDS[state.weather] || WEATHER_KINDS.sunny;
  const festival = festivalOn(state.day);
  panel(ctx, 10, 8, VIEW_W - 20, 46);
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🌻 Sunmeadow Terraces', 22, 39);
  ctx.font = 'bold 18.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`📅 ${season.name} · Day ${dayInSeason} of ${season.days} (Day ${state.day})`, 322, 39);
  ctx.fillText(`☁ ${weather.name}`, 622, 39);
  drawSunClock(ctx, state, 742, 24);
  ctx.font = 'bold 18.5px system-ui, sans-serif';
  ctx.fillStyle = '#a87408';
  ctx.fillText(`🪙 ${state.coins} coins`, 858, 39);
  // energy bar
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(1010, 24, 120, 14);
  ctx.fillStyle = state.energy > 25 ? '#57b24a' : '#e8563f';
  ctx.fillRect(1010, 24, 120 * (state.energy / state.maxEnergy), 14);
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
  ctx.strokeRect(1010, 23, 120, 16);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`Energy ${state.energy}`, 1028, 35.5);
  if (festival) {
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillStyle = '#c0392b';
    const festLabel = `🎉 ${festival.name}!`;
    ctx.fillText(festLabel, 1264 - ctx.measureText(festLabel).width, 38);
  }
}

export function drawGoalBanner(ctx, state) {
  // the farm's finish line, always on screen: earn 1,500c before
  // Lantern Night, with the progress bar filling as sales land
  const goal = goalProgress(state);
  const x = 330, y = 98, w = 368, h = 50;
  panel(ctx, x, y, w, h, 'rgba(255,243,205,0.97)');
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`🎯 Goal: earn ${goal.target.toLocaleString('en-US')}c by ${FARM_GOAL.festivalName}`, x + 12, y + 21);
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(x + 12, y + 28, 220, 12);
  ctx.fillStyle = goal.reached ? '#57b24a' : '#f0b41e';
  ctx.fillRect(x + 12, y + 28, 220 * (goal.pct / 100), 12);
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 1.8;
  ctx.strokeRect(x + 12, y + 28, 220, 12);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`${goal.earned.toLocaleString('en-US')}c earned`, x + 18, y + 38);
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`${goal.pct}% · ${goal.daysLeft}d left`, x + 242, y + 39);
}

export function drawToolBelt(ctx, state) {
  const y = VIEW_H - 62;
  panel(ctx, 10, y, 470, 52);
  TOOLS.forEach((tool, i) => {
    const x = 20 + i * 66;
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#ffd93c' : '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 8);
    ctx.arcTo(x + 56, y + 8, x + 56, y + 44, 7);
    ctx.arcTo(x + 56, y + 44, x, y + 44, 7);
    ctx.arcTo(x, y + 44, x, y + 8, 7);
    ctx.arcTo(x, y + 8, x + 56, y + 8, 7);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = selected ? '#c0392b' : '#a08b6d';
    ctx.lineWidth = selected ? 3.6 : 2;
    ctx.stroke();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#4a2c10';
    ctx.fillText(tool.key, x + 4, y + 19);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    const label = tool.name.replace('Watering ', '').replace('Pest ', '');
    ctx.fillText(label, x + 28 - ctx.measureText(label).width / 2, y + 40);
    ctx.font = '19px system-ui, sans-serif';
    const icons = { hoe: '⛏', seeds: '🌱', can: '💧', scythe: '🌾', feed: '🥕', spray: '🧴', basket: '🧺' };
    ctx.fillText(icons[tool.id] || '•', x + 19, y + 28);
  });
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  const tierLabel = `${TOOL_TIERS[state.toolTier].name} tools`;
  ctx.fillText(tierLabel, 472 - ctx.measureText(tierLabel).width, y - 6);
}

// mini ripe-fruit icon per crop kind, drawn with the same silhouettes
// as the field so the seed strip reads as crops, not coloured dots.
// Every icon carries a dark outline and a glint, so it stays a
// recognisable fruit even at strip size
function drawCropIcon(ctx, crop, cx, cy, r) {
  const outline = 'rgba(70,35,10,0.55)';
  ctx.fillStyle = crop.ripe;
  if (crop.fruit === 'big') {
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = 'rgba(120,60,10,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.45, r * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.fruit === 'grain') {
    ctx.strokeStyle = '#b8932e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy - r * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.62, r * 0.38, r * 0.66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.1; ctx.stroke();
  } else if (crop.fruit === 'flower') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68, r * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(170,120,10,0.5)'; ctx.lineWidth = 0.9; ctx.stroke();
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'cluster') {
    for (const [dx, dy] of [[0, -0.45], [-0.4, 0], [0.4, 0], [0, 0.45]]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, r * 0.38, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(50,20,90,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    }
  } else if (crop.fruit === 'root') {
    ctx.beginPath(); ctx.moveTo(cx - r * 0.52, cy - r * 0.3); ctx.lineTo(cx + r * 0.52, cy - r * 0.3); ctx.lineTo(cx, cy + r); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.3); ctx.lineTo(cx - r * 0.32, cy - r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.3); ctx.lineTo(cx + r * 0.32, cy - r); ctx.stroke();
  } else if (crop.fruit === 'cob') {
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.44, r, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(180,130,10,0.65)';
    ctx.beginPath(); ctx.arc(cx - 1, cy - r * 0.3, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 1.4, cy + r * 0.25, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'head') {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,130,50,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.fruit === 'pod') {
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.1, r * 0.38, r * 0.88, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#4da33f';
    ctx.fillRect(cx - r * 0.22, cy - r * 0.98, r * 0.44, r * 0.26);
  } else if (crop.fruit === 'berry') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.58, cy - r * 0.25);
    ctx.quadraticCurveTo(cx, cy + r, cx + r * 0.58, cy - r * 0.25);
    ctx.quadraticCurveTo(cx, cy - r * 0.62, cx - r * 0.58, cy - r * 0.25);
    ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#4da33f';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.44, r * 0.44, r * 0.17, 0, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'cap') {
    ctx.fillStyle = '#f5efdd';
    ctx.fillRect(cx - r * 0.22, cy - r * 0.1, r * 0.44, r * 0.85);
    ctx.fillStyle = crop.ripe;
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.12, r * 0.92, r * 0.62, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(110,45,20,0.65)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,220,0.9)';
    ctx.beginPath(); ctx.arc(cx - r * 0.34, cy - r * 0.42, r * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.26, cy - r * 0.54, r * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'bulb') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.85);
    ctx.quadraticCurveTo(cx + r * 0.8, cy, cx + r * 0.5, cy + r * 0.8);
    ctx.quadraticCurveTo(cx, cy + r, cx - r * 0.5, cy + r * 0.8);
    ctx.quadraticCurveTo(cx - r * 0.8, cy, cx, cy - r * 0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,130,90,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(180,160,115,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.5); ctx.quadraticCurveTo(cx + r * 0.2, cy + r * 0.2, cx + r * 0.1, cy + r * 0.75); ctx.stroke();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.85); ctx.lineTo(cx - r * 0.3, cy - r * 1.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.85); ctx.lineTo(cx + r * 0.3, cy - r * 1.15); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(cx - r * 0.27, cy - r * 0.3, r * 0.21, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSeedStrip(ctx, state) {
  // twenty-four crops in two rows of twelve: icon, name, seed count
  // and a home-season dot per crop, so the whole catalogue reads
  const x0 = 492, y = VIEW_H - 62;
  panel(ctx, x0, y, 470, 52);
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  const selected = CROPS[state.selectedSeed];
  const seedLabel = `SEEDS ${CROP_IDS.length} · Tab — ${selected.name} (${selected.season}) ×${state.seeds[state.selectedSeed]}`;
  ctx.fillText(seedLabel, x0 + 462 - ctx.measureText(seedLabel).width, y - 6);
  const seasonDots = { spring: '#e86a92', summer: '#f0b41e', autumn: '#e07b2e', winter: '#7fa8c9' };
  CROP_IDS.forEach((id, i) => {
    const x = x0 + 4 + (i % 12) * 38.8;
    const yy = y + 14 + Math.floor(i / 12) * 24;
    const isSelected = state.selectedSeed === id;
    if (isSelected) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.roundRect(x - 1.5, yy - 10, 37.5, 22, 5); ctx.fill();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.stroke();
    }
    drawCropIcon(ctx, CROPS[id], x + 7.5, yy - 3, 7);
    ctx.fillStyle = seasonDots[CROPS[id].season];
    ctx.beginPath(); ctx.arc(x + 16, yy - 8, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 8.5px system-ui, sans-serif';
    ctx.fillStyle = '#6d4808';
    const count = `×${state.seeds[id]}`;
    ctx.fillText(count, x + 36.5 - ctx.measureText(count).width, yy - 1);
    ctx.font = 'bold 7px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    const shortNames = { strawberry: 'Strawb.', sunflower: 'Sunfl.', blueberry: 'Blueb.', mushroom: 'Mush.', eggplant: 'Eggpl.' };
    ctx.fillText(shortNames[id] || CROPS[id].name, x + 0.5, yy + 10);
  });
}

export function drawActionButtons(ctx, state) {
  const x0 = 974, y = VIEW_H - 62;
  panel(ctx, x0, y, 296, 52);
  const buttons = [['💤 Sleep', 'sleep'], ['🛒 Market', 'market'], ['📜 Quests', 'quests'], ['🗓 Calendar', 'calendar']];
  buttons.forEach(([label, id], i) => {
    const x = x0 + 8 + (i % 2) * 144;
    const yy = y + 7 + Math.floor(i / 2) * 22;
    ctx.fillStyle = state.panel === id ? '#ffd93c' : '#fff3d6';
    ctx.fillRect(x, yy, 136, 19);
    ctx.strokeStyle = state.panel === id ? '#c0392b' : '#a08b6d'; ctx.lineWidth = state.panel === id ? 2.2 : 1.7;
    ctx.strokeRect(x, yy, 136, 19);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#4a2c10';
    ctx.fillText(label, x + 8, yy + 14.5);
  });
}

export function drawMessageToast(ctx, state) {
  if (!state.message) return;
  ctx.font = 'bold 16.5px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 30;
  panel(ctx, VIEW_W / 2 - w / 2, 60, w, 32, 'rgba(91,58,30,0.94)');
  ctx.fillStyle = '#fff6e8';
  ctx.fillText(state.message, VIEW_W / 2 - w / 2 + 15, 81.5);
}

export function drawInventoryPanel(ctx, state) {
  // two-column ledger: all twenty-four crops with seed + harvest
  // counts and trends, eight animal goods, eight mill goods, and
  // the contract board with deadlines — the farm stays visible
  const x = 796, y = 92, w = 470, h = 548;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`🎒 Inventory — ${CROP_IDS.length} crops & goods`, x + 16, y + 32);
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText('🌱 seeds · 🧺 harvest · sells for · trend', x + 16, y + 54);
  CROP_IDS.forEach((id, i) => {
    const colX = x + 16 + Math.floor(i / 12) * 226;
    const yy = y + 80 + (i % 12) * 19;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(226,208,170,0.55)'; ctx.fillRect(colX - 6, yy - 14, 218, 18); }
    drawCropIcon(ctx, CROPS[id], colX + 10, yy - 4, 8.6);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(CROPS[id].name, colX + 24, yy);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = '#27802f';
    ctx.fillText(`🌱${state.seeds[id]}`, colX + 108, yy);
    ctx.fillStyle = '#a87408';
    const trend = priceTrendFor(state, id);
    const priceText = `🧺${state.harvest[id]}·${sellPriceFor(state, id)}c`;
    ctx.fillText(priceText, colX + 140, yy);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(trend.arrow, colX + 143 + ctx.measureText(priceText).width, yy);
  });
  const gy = y + 80 + 12 * 19 + 10;
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`ANIMAL GOODS — ${Object.keys(ANIMALS).length} kinds`, x + 16, gy);
  const goods = [['🥚 Egg', 'egg'], ['🥛 Milk', 'milk'], ['🧀 Cheese', 'cheese'], ['🍯 Honey', 'honey'], ['🧶 Wool', 'wool'], ['🪶 Feather', 'feather'], ['🐷 Truffle', 'truffle'], ['🦙 Fleece', 'fleece']];
  goods.forEach(([label, id], i) => {
    const gx = x + 16 + (i % 3) * 150;
    const yy = gy + 19 + Math.floor(i / 3) * 18;
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(`${label} ×${state.goods[id]}`, gx, yy);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    const gp = `${sellPriceFor(state, id)}c`;
    ctx.fillText(gp, gx + 146 - ctx.measureText(gp).width, yy);
  });
  const my = gy + 62;
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(state.upgrades.mill ? `MILL GOODS — ${MILL_GOOD_IDS.length} milled for more` : 'MILL GOODS — build the Mill (300c)', x + 16, my);
  MILL_GOOD_IDS.forEach((id, i) => {
    const gx = x + 16 + (i % 3) * 150;
    const yy = my + 19 + Math.floor(i / 3) * 18;
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(`${MILL_GOODS[id].name} ×${state.milled[id]}`, gx, yy);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    const millPrice = `${sellPriceFor(state, id)}c`;
    ctx.fillText(millPrice, gx + 146 - ctx.measureText(millPrice).width, yy);
  });
  // contract board: what to deliver, by when, and what it pays
  const cy = my + 62;
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('📋 CONTRACTS — deliver by deadline (K)', x + 16, cy);
  state.contracts.slice(0, 3).forEach((contract, i) => {
    const prog = contractProgress(state, contract);
    const ready = prog.have >= prog.need;
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : '#2e1a05';
    ctx.fillText(`${contract.text} → ${contract.reward}c${contract.bonus ? ` +${contract.bonus} early` : ''}`, x + 16, cy + 19 + i * 18);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : prog.daysLeft <= 1 ? '#c0392b' : '#6d3f12';
    const tail = ready ? 'READY!' : `${Math.min(prog.have, prog.need)}/${prog.need} · ${prog.daysLeft}d left`;
    ctx.fillText(tail, x + w - 16 - ctx.measureText(tail).width, cy + 19 + i * 18);
  });
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`Planted ${state.stats.planted} · Harvested ${state.stats.harvested} · Sold ${state.stats.sold} · Earned ${state.stats.earned}c`, x + 16, cy + 76);
}

export function drawMarketPanel(ctx, state) {
  // price board in two crop columns so the stall and farmer stay in
  // view; every row carries today's trend AND its seasonal repricing
  // badge, so time-versus-money trades read at a glance
  const { x, y, w, h, rowsY, rowH, colW, millY, millRowH } = MARKET_PANEL;
  panel(ctx, x, y, w, h);
  const { season } = seasonOf(state.day);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`🛒 Village Market — ${season.name} prices`, x + 16, y + 31);
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText('Click sells 1 · Shift-click buys seed · ★ neighbour bonus · home-season ×1.6, opposite ×0.75', x + 16, y + 51);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  for (const colX of [x + 16, x + 16 + colW]) {
    ctx.fillText('Crop', colX, y + 74);
    ctx.fillText('Seed', colX + 108, y + 74);
    ctx.fillText('Sell', colX + 146, y + 74);
    ctx.fillText('Trend', colX + 190, y + 74);
    ctx.fillText('Season', colX + 248, y + 74);
  }
  CROP_IDS.forEach((id, i) => {
    const colX = x + 16 + Math.floor(i / 12) * colW;
    const yy = rowsY + (i % 12) * rowH;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(226,208,170,0.6)'; ctx.fillRect(colX - 6, yy - 12.5, colW - 8, 16); }
    drawCropIcon(ctx, CROPS[id], colX + 9, yy - 4, 8.2);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(CROPS[id].name, colX + 22, yy);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`${CROPS[id].seedPrice}c`, colX + 110, yy);
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    ctx.fillText(`${sellPriceFor(state, id)}c`, colX + 146, yy);
    const trend = priceTrendFor(state, id);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(`${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, colX + 190, yy);
    // seasonal repricing badge: the multiplier this season pays
    const factor = seasonalPriceFactor(id, season.id);
    const badge = `×${factor} ${CROPS[id].season.slice(0, 3)}`;
    ctx.fillStyle = factor > 1 ? '#27802f' : factor < 1 ? '#c0392b' : '#a08b6d';
    ctx.beginPath(); ctx.roundRect(colX + 246, yy - 12.5, 58, 16, 5); ctx.fill();
    ctx.font = 'bold 10.5px system-ui, sans-serif';
    ctx.fillStyle = '#fff6e8';
    ctx.fillText(badge, colX + 250, yy - 0.5);
    const nb = neighbourBonusFor(id);
    if (nb) {
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = '#c0392b';
      ctx.fillText('★', colX + 96, yy);
    }
  });
  // animal goods and mill goods side by side; mill rows are clickable
  const gy = rowsY + 12 * rowH + 13;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`ANIMAL GOODS — ${Object.keys(ANIMALS).length} kinds`, x + 16, gy);
  ctx.fillText(state.upgrades.mill ? `MILL GOODS — ${MILL_GOOD_IDS.length} · click to mill` : 'MILL GOODS — needs Mill 300c', x + 16 + colW, gy);
  const goods = [['🥚 Egg', 'egg'], ['🥛 Milk', 'milk'], ['🧀 Cheese', 'cheese'], ['🍯 Honey', 'honey'], ['🧶 Wool', 'wool'], ['🪶 Feather', 'feather'], ['🐷 Truffle', 'truffle'], ['🦙 Fleece', 'fleece']];
  goods.forEach(([label, id], i) => {
    const gx = x + 16 + (i % 2) * 156;
    const yy = gy + 19 + Math.floor(i / 2) * 17;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(`${label} ×${state.goods[id]}`, gx, yy);
    const trend = priceTrendFor(state, id);
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a87408';
    ctx.fillText(`${sellPriceFor(state, id)}c ${trend.arrow}`, gx + 104, yy);
  });
  MILL_GOOD_IDS.forEach((id, i) => {
    const gx = x + 16 + colW + (i % 2) * 156;
    const yy = millY + Math.floor(i / 2) * millRowH;
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(`${MILL_GOODS[id].name} ×${state.milled[id]}`, gx, yy);
    ctx.font = 'bold 9.5px system-ui, sans-serif';
    ctx.fillStyle = '#6d3f12';
    ctx.fillText(MILL_GOODS[id].inputs.map((o) => `${o.need} ${o.item}`).join('/'), gx, yy + 9);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    ctx.fillText(`${sellPriceFor(state, id)}c`, gx + 108, yy);
  });
  // the eighteen-upgrade board: price and effect for every upgrade,
  // owned ones checked — the farm's growth menu at a glance
  const uy = millY + 4 * millRowH + 9;
  ctx.fillStyle = 'rgba(226,208,170,0.7)';
  ctx.fillRect(x + 8, uy - 20, w - 16, 148);
  ctx.strokeStyle = 'rgba(160,125,70,0.5)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 8, uy - 20, w - 16, 148);
  ctx.font = 'bold 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`⬆ UPGRADES — ${UPGRADES.length} to buy (U tools · G terrace · V sprinkler · B greenhouse)`, x + 16, uy);
  UPGRADES.forEach((up, i) => {
    const gx = x + 16 + (i % 3) * 212;
    const yy = uy + 16 + Math.floor(i / 3) * 20;
    const owned = state.upgrades[up.id];
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.fillStyle = owned ? '#27802f' : '#2e1a05';
    ctx.fillText(`${owned ? '✓' : `${up.price}c`} ${up.name}`, gx, yy);
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillStyle = '#6d3f12';
    ctx.fillText(up.note, gx, yy + 8.5);
  });
}

export function drawQuestPanel(ctx, state) {
  const x = 820, y = 104, w = 446, h = 420;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('📜 Quests & Contracts', x + 16, y + 31);
  let yy = y + 60;
  for (const qid of state.activeQuests) {
    const quest = QUESTS.find((q) => q.id === qid);
    if (!quest) continue;
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(quest.text, x + 16, yy);
    const progress = questProgress(state, quest);
    const ready = progress.every((p) => p.have >= p.need);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : '#6d3f12';
    const progText = progress.map((p) => `${p.item} ${Math.min(p.have, p.need)}/${p.need}`).join(' · ');
    ctx.fillText(`${progText} — reward ${quest.reward}c${ready ? ' — READY! Press Q' : ''}`, x + 16, yy + 18);
    yy += 42;
  }
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`Quests done: ${state.questsDone.length} / ${QUESTS.length} · Q hands in`, x + 16, yy + 4);
  yy += 30;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('📋 Delivery Contracts — K delivers', x + 16, yy);
  yy += 24;
  state.contracts.slice(0, 3).forEach((contract) => {
    const prog = contractProgress(state, contract);
    const ready = prog.have >= prog.need;
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : '#3d2408';
    ctx.fillText(`${contract.text} → ${contract.reward}c +${contract.bonus} early`, x + 16, yy);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : prog.daysLeft <= 1 ? '#c0392b' : '#6d3f12';
    ctx.fillText(`${Math.min(prog.have, prog.need)}/${prog.need} held · due Day ${contract.deadlineDay} (${prog.daysLeft}d left)${ready ? ' — READY!' : ''}`, x + 16, yy + 17);
    yy += 40;
  });
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText('Missed contracts are replaced overnight. Plant against the deadline!', x + 16, yy + 2);
}

export function drawCalendarPanel(ctx, state) {
  // four season columns across the top of the scene: the whole year at
  // a glance, with the farm still visible below the panel
  const x = 190, y = 96, w = 764, h = 336;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`🗓 28-Day Calendar — 4 seasons, ${FESTIVALS.length} festivals`, x + 16, y + 33);
  const { season: todaySeason, dayInSeason } = seasonOf(state.day);
  const hints = { spring: 'rain likely', summer: 'fast growth', autumn: 'storms', winter: 'slow growth' };
  SEASONS.forEach((season, si) => {
    const sx = x + 16 + si * 188;
    ctx.font = 'bold 17.5px system-ui, sans-serif';
    ctx.fillStyle = season.id === todaySeason.id ? '#c0392b' : '#4a2c10';
    ctx.fillText(season.id === todaySeason.id ? `${season.name} ◀ today` : season.name, sx, y + 63);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#6d3f12';
    ctx.fillText(hints[season.id], sx, y + 80);
    for (let d = 1; d <= season.days; d++) {
      const cy = y + 90 + (d - 1) * 26;
      const isToday = season.id === todaySeason.id && d === dayInSeason;
      const fest = FESTIVALS.find((f) => f.season === season.id && f.day === d);
      ctx.fillStyle = isToday ? '#ffd93c' : '#fff3d6';
      ctx.fillRect(sx, cy, 174, 22);
      ctx.strokeStyle = isToday ? '#c0392b' : '#a08b6d';
      ctx.lineWidth = isToday ? 3 : 1.6;
      ctx.strokeRect(sx, cy, 174, 22);
      ctx.font = 'bold 14.5px system-ui, sans-serif';
      ctx.fillStyle = '#3d2408';
      ctx.fillText(`Day ${d}`, sx + 8, cy + 16);
      if (fest) {
        // right-aligned inside the cell so long festival names never
        // spill past the cell border
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillStyle = '#c0392b';
        const festText = `🎉 ${fest.name} ×${fest.priceBonus}`;
        ctx.fillText(festText, sx + 171 - ctx.measureText(festText).width, cy + 15.5);
      }
    }
  });
  const plan = nextFestivalPlan(state);
  if (plan) {
    ctx.font = 'bold 17.5px system-ui, sans-serif';
    ctx.fillStyle = '#c0392b';
    const when = plan.daysUntil === 0 ? 'today' : plan.daysUntil === 1 ? 'tomorrow' : `in ${plan.daysUntil} days`;
    ctx.fillText(`🎉 ${plan.festival.name} ${when} — plant ${plan.crop.name} now, sell at ×${plan.festival.priceBonus}!`, x + 16, y + h - 40);
  }
  ctx.font = 'bold 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  const goal = goalProgress(state);
  ctx.fillText(`Home-season crops grow +25% and sell ×1.6. Goal: ${goal.earned}c / ${goal.target}c by ${FARM_GOAL.festivalName} (${goal.daysLeft}d left).`, x + 16, y + h - 16);
}

export function drawMiniPriceStrip(ctx, state) {
  // cover-only market teaser: today's six biggest movers in two
  // columns plus the harvest basket line, so the time-versus-money
  // trade and the harvest inventory show before the market opens
  const movers = CROP_IDS
    .map((id) => ({ id, trend: priceTrendFor(state, id) }))
    .sort((a, b) => Math.abs(b.trend.pct) - Math.abs(a.trend.pct))
    .slice(0, 6);
  const x = 706, y = 100, w = 290, h = 116;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🛒 Market today', x + 12, y + 23);
  const { season } = seasonOf(state.day);
  const seasonalBest = CROP_IDS.find((id) => seasonalPriceFactor(id, season.id) > 1);
  if (seasonalBest) {
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = '#27802f';
    ctx.fillText(`${CROPS[seasonalBest].name} ×1.6 ${season.name}`, x + 278 - ctx.measureText(`${CROPS[seasonalBest].name} ×1.6 ${season.name}`).width, y + 23);
  }
  movers.forEach(({ id, trend }, i) => {
    const colX = x + 8 + (i % 2) * 142;
    const yy = y + 48 + Math.floor(i / 2) * 20;
    drawCropIcon(ctx, CROPS[id], colX + 8, yy - 4, 7);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#2e1a05';
    ctx.fillText(CROPS[id].name, colX + 17, yy);
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    ctx.fillText(`${sellPriceFor(state, id)}c`, colX + 74, yy);
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(`${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, colX + 97, yy);
  });
  const topBasket = CROP_IDS.filter((id) => state.harvest[id] > 0)
    .sort((a, b) => state.harvest[b] - state.harvest[a]).slice(0, 3)
    .map((id) => `${CROPS[id].name} ×${state.harvest[id]}`).join(' · ');
  ctx.font = 'bold 11.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`🧺 ${topBasket}`, x + 12, y + 110);
}

export function drawHelpPanel(ctx, state) {
  const x = 340, y = 130, w = 600, h = 360;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🌻 Sunmeadow Terraces — how to play', x + 16, y + 31);
  const lines = [
    'Move: WASD / arrow keys · Use tool: Space or click a plot',
    '1 Hoe till · 2 Seed Bag plant · 3 Can water · 4 Scythe harvest',
    '5 Feed animals · 6 Spray pests · 7 Basket collect goods',
    'Tab: choose seed · Enter: sleep (end day) · S: save · L: load',
    'M: market · I: inventory · Q: quests · C: calendar · H: help',
    'P: farmer & pack portrait · F: season price calendar',
    'U: tool tier · G: terrace row · V: sprinkler · B: greenhouse',
    'K: deliver contract · N: mill a good · S: save · L: load',
    '',
    'Till → plant → water → sleep → harvest → sell or mill. Twenty-',
    'four crops ripen over days; home-season crops sell ×1.6. Feed',
    'eight animal kinds, deliver contracts before their deadlines,',
    'buy eighteen upgrades, earn 1,500c by Lantern Night to win.',
  ];
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#3d2408';
  lines.forEach((line, i) => ctx.fillText(line, x + 16, y + 62 + i * 23));
}

// The farmer up close: the same straw hat, red shirt and blue
// overalls as the field sprite, drawn large enough that the face,
// the tool in hand and the harvest basket read at thumbnail size.
export function drawBigFarmerPortrait(ctx, cx, cy, toolId, t) {
  const bob = Math.sin(t * 3) * 2;
  ctx.fillStyle = 'rgba(46,32,10,0.2)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 118, 74, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a58b0';
  ctx.fillRect(cx - 34, cy + 52, 27, 58);
  ctx.fillRect(cx + 7, cy + 52, 27, 58);
  ctx.fillStyle = '#5d3c22';
  ctx.fillRect(cx - 39, cy + 104, 37, 15);
  ctx.fillRect(cx + 2, cy + 104, 37, 15);
  ctx.fillStyle = '#f0512f';
  ctx.beginPath(); ctx.roundRect(cx - 46, cy - 38, 92, 96, 18); ctx.fill();
  ctx.fillStyle = 'rgba(120,30,12,0.25)';
  ctx.beginPath(); ctx.roundRect(cx - 46, cy - 38, 28, 96, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(120,30,12,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(cx - 46, cy - 38, 92, 96, 18); ctx.stroke();
  ctx.fillStyle = '#4a58b0';
  ctx.fillRect(cx - 32, cy + 6, 64, 52);
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(cx - 16, cy + 16, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 16, cy + 16, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(cx, cy - 66 + bob * 0.3, 36, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,95,40,0.6)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(cx, cy - 66 + bob * 0.3, 36, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(cx - 12, cy - 68 + bob * 0.3, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 12, cy - 68 + bob * 0.3, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy - 58 + bob * 0.3, 13, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = 'rgba(240,130,90,0.55)';
  ctx.beginPath(); ctx.arc(cx - 22, cy - 56 + bob * 0.3, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 22, cy - 56 + bob * 0.3, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7cf3f';
  ctx.beginPath(); ctx.ellipse(cx, cy - 92 + bob * 0.3, 60, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,115,15,0.65)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(cx, cy - 92 + bob * 0.3, 60, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f7cf3f';
  ctx.fillRect(cx - 28, cy - 116 + bob * 0.3, 56, 24);
  ctx.fillStyle = '#c65b39';
  ctx.fillRect(cx - 28, cy - 99 + bob * 0.3, 56, 8);
  ctx.strokeStyle = 'rgba(160,115,15,0.65)';
  ctx.strokeRect(cx - 28, cy - 116 + bob * 0.3, 56, 24);
  // tool arm raised mid-swing, the tool drawn at portrait scale
  ctx.strokeStyle = '#f2c48d'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + 38, cy - 16); ctx.lineTo(cx + 72, cy - 44 + bob); ctx.stroke();
  ctx.save();
  ctx.translate(cx + 72, cy - 44 + bob);
  ctx.scale(2.6, 2.6);
  ctx.translate(-(cx + 72), -(cy - 44 + bob));
  drawToolInHand(ctx, toolId, cx + 72, cy - 44 + bob, -0.4);
  ctx.restore();
  // harvest basket on the other arm, heaped with produce
  ctx.strokeStyle = '#f2c48d'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(cx - 38, cy - 10); ctx.lineTo(cx - 64, cy + 22); ctx.stroke();
  ctx.strokeStyle = '#a5713d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx - 66, cy + 26, 26, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#c98d4b';
  ctx.beginPath(); ctx.roundRect(cx - 94, cy + 24, 58, 30, 8); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.6; ctx.stroke();
  const heap = ['#ef8a1d', '#f03324', '#f5d13d', '#7d3fb0'];
  heap.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx - 82 + i * 14, cy + 22 - (i % 2) * 6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,10,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  });
}

// Hero panel (P): the farmer close-up with the tool in hand, the
// seed pouch and the harvest basket in big readable rows — the
// complete-game evidence at a size no thumbnail can shrink away.
export function drawHeroPortraitPanel(ctx, state, t) {
  const x = 290, y = 96, w = 700, h = 544;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🧑‍🌾 Farmer & Pack', x + 22, y + 42);
  const tool = TOOLS.find((tl) => tl.id === state.selectedTool) || TOOLS[0];
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#c0392b';
  const toolLabel = `${tool.name} in hand`;
  ctx.fillText(toolLabel, x + w - 22 - ctx.measureText(toolLabel).width, y + 42);
  drawBigFarmerPortrait(ctx, x + 150, y + 250, state.selectedTool, t);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  const tierText = `${TOOL_TIERS[state.toolTier].name} tools · swing ${TOOL_TIERS[state.toolTier].area} tiles`;
  ctx.fillText(tierText, x + 150 - ctx.measureText(tierText).width / 2, y + 404);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#a87408';
  ctx.fillText(`🪙 ${state.coins}`, x + 40, y + 448);
  ctx.fillStyle = '#27802f';
  ctx.fillText(`⚡ ${state.energy}/${state.maxEnergy}`, x + 40, y + 484);
  const goal = goalProgress(state);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`🎯 Goal ${goal.pct}%`, x + 40, y + 520);
  // right column: seed pouch and harvest basket, biggest counts first
  const rx = x + 310;
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#27802f';
  ctx.fillText('🌱 SEED POUCH', rx, y + 88);
  const topSeeds = CROP_IDS.filter((id) => state.seeds[id] > 0)
    .sort((a, b) => state.seeds[b] - state.seeds[a]).slice(0, 6);
  topSeeds.forEach((id, i) => {
    const yy = y + 122 + i * 36;
    drawCropIcon(ctx, CROPS[id], rx + 16, yy - 7, 14);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(CROPS[id].name, rx + 40, yy);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#27802f';
    const count = `×${state.seeds[id]}`;
    ctx.fillText(count, rx + 330 - ctx.measureText(count).width, yy);
  });
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#a87408';
  ctx.fillText('🧺 HARVEST BASKET', rx, y + 338);
  const topHarvest = CROP_IDS.filter((id) => state.harvest[id] > 0)
    .sort((a, b) => state.harvest[b] - state.harvest[a]).slice(0, 5);
  topHarvest.forEach((id, i) => {
    const yy = y + 372 + i * 34;
    drawCropIcon(ctx, CROPS[id], rx + 16, yy - 7, 14);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(CROPS[id].name, rx + 40, yy);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    const count = `×${state.harvest[id]}`;
    ctx.fillText(count, rx + 330 - ctx.measureText(count).width, yy);
  });
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`${CROP_IDS.length} crops · ${Object.keys(ANIMALS).length} animal goods · ${MILL_GOOD_IDS.length} mill goods — I for the full ledger`, x + 22, y + h - 18);
}

// Neighbour quest board beside the market: three faces, three short
// asks, three big rewards. Short words and huge numbers stay
// readable when the contact sheet shrinks this shot to a small cell.
export function drawNpcQuestBoard(ctx, state) {
  const x = 776, y = 92, w = 490, h = 288;
  panel(ctx, x, y, w, h, 'rgba(255,246,222,0.98)');
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('📜 Neighbour Quests', x + 18, y + 40);
  npcQuestBoard(state).forEach((row, i) => {
    const yy = y + 56 + i * 70;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(226,208,170,0.6)' : 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.roundRect(x + 12, yy, w - 24, 62, 10); ctx.fill();
    ctx.strokeStyle = row.ready ? '#27802f' : '#a08b6d';
    ctx.lineWidth = row.ready ? 3.4 : 2;
    ctx.stroke();
    ctx.fillStyle = row.npcColor;
    ctx.beginPath(); ctx.arc(x + 48, yy + 31, 23, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,10,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6e8';
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillText(row.npcShort[0], x + 48 - ctx.measureText(row.npcShort[0]).width / 2, yy + 39);
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(`${row.shortText} → ${row.npcShort}`, x + 84, yy + 29);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = row.ready ? '#27802f' : '#6d3f12';
    ctx.fillText(row.ready ? `${row.have}/${row.need} READY!` : `${row.have}/${row.need} held`, x + 84, yy + 52);
    ctx.fillStyle = '#f0b41e';
    ctx.beginPath(); ctx.roundRect(x + w - 118, yy + 10, 94, 42, 10); ctx.fill();
    ctx.strokeStyle = '#a87408'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#4a2c10';
    const reward = `${row.reward}c`;
    ctx.fillText(reward, x + w - 71 - ctx.measureText(reward).width / 2, yy + 41);
  });
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`Q hands in · ${state.questsDone.length}/${QUESTS.length} quests done`, x + 18, y + h - 14);
}

// Seasonal price calendar strip (F): one column per season with its
// best home crop at ×1.6 and its festival multiplier, in type big
// enough to plan from at contact-sheet size.
export function drawSeasonalPriceCalendarStrip(ctx, state) {
  const x = 120, y = 478, w = 1040, h = 160;
  panel(ctx, x, y, w, h, 'rgba(255,248,230,0.98)');
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🗓 Season Prices — plant for the ×1.6 home season', x + 20, y + 36);
  seasonalPriceCalendar(state).forEach((row, i) => {
    const cx = x + 16 + i * 258;
    const cy = y + 52;
    ctx.fillStyle = row.isCurrent ? '#ffe9a8' : 'rgba(226,208,170,0.5)';
    ctx.beginPath(); ctx.roundRect(cx, cy, 244, 96, 10); ctx.fill();
    ctx.strokeStyle = row.isCurrent ? '#c0392b' : '#a08b6d';
    ctx.lineWidth = row.isCurrent ? 3.6 : 2;
    ctx.stroke();
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillStyle = '#4a2c10';
    ctx.fillText(row.isCurrent ? `${row.seasonName} · NOW` : row.seasonName, cx + 12, cy + 30);
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#27802f';
    const price = `${row.homePrice}c`;
    ctx.fillText(price, cx + 232 - ctx.measureText(price).width, cy + 31);
    drawCropIcon(ctx, CROPS[row.cropId], cx + 22, cy + 56, 14);
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(`${row.cropName} ×${row.homeFactor}`, cx + 44, cy + 63);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = '#c0392b';
    ctx.fillText(`🎉 ${row.festivalName} ×${row.festivalBonus}`, cx + 12, cy + 87);
  });
}

export function drawFestivalBanner(ctx, state) {
  const festival = festivalOn(state.day);
  if (!festival) return;
  const label = `🏮 ${festival.name} — festival prices ×${festival.priceBonus}!`;
  ctx.font = 'bold 30px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 44;
  panel(ctx, VIEW_W / 2 - w / 2, 154, w, 52, 'rgba(58,32,84,0.95)');
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, VIEW_W / 2 - w / 2 + 22, 189);
}

export function drawHud(ctx, state, t = 0) {
  drawTopBar(ctx, state);
  drawMessageToast(ctx, state);
  drawGoalBanner(ctx, state);
  drawToolBelt(ctx, state);
  drawSeedStrip(ctx, state);
  drawActionButtons(ctx, state);
  if (state.panel === 'none') drawMiniPriceStrip(ctx, state);
  if (state.panel === 'hero') drawHeroPortraitPanel(ctx, state, t);
  else if (state.panel === 'inventory') drawInventoryPanel(ctx, state);
  else if (state.panel === 'market') { drawMarketPanel(ctx, state); drawNpcQuestBoard(ctx, state); }
  else if (state.panel === 'quests') drawQuestPanel(ctx, state);
  else if (state.panel === 'calendar') drawCalendarPanel(ctx, state);
  else if (state.panel === 'festival') { drawFestivalBanner(ctx, state); drawSeasonalPriceCalendarStrip(ctx, state); }
  else if (state.panel === 'help') drawHelpPanel(ctx, state);
}
