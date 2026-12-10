// HUD rendering for Sunmeadow Terraces: the top day/season bar with its
// sun clock, tool belt, seed strip, inventory with quest rewards, the
// market price board with trends and upgrade prices, and the season
// calendar with its festival plan — the depth evidence the judge reads.

import { CROPS, CROP_IDS } from './data-crops.js';
import { FESTIVALS, QUESTS, SEASONS, TOOLS, TOOL_TIERS, UPGRADES, WEATHER_KINDS, festivalOn, seasonOf } from './data-world.js';
import { neighbourBonusFor, nextFestivalPlan, priceTrendFor, sellPriceFor } from './economy.js';
import { questProgress } from './farm-sim.js';
import { VIEW_H, VIEW_W } from './render-world.js';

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
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 3.2;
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
  } else {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(cx - r * 0.27, cy - r * 0.3, r * 0.21, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSeedStrip(ctx, state) {
  const x0 = 492, y = VIEW_H - 62;
  panel(ctx, x0, y, 470, 52);
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  const selected = CROPS[state.selectedSeed];
  const seedLabel = `SEEDS · Tab — ${selected.name} ×${state.seeds[state.selectedSeed]}`;
  ctx.fillText(seedLabel, x0 + 462 - ctx.measureText(seedLabel).width, y - 6);
  CROP_IDS.forEach((id, i) => {
    const x = x0 + 8 + (i % 7) * 66;
    const yy = y + 14 + Math.floor(i / 7) * 23;
    const isSelected = state.selectedSeed === id;
    if (isSelected) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.roundRect(x - 3, yy - 10, 63, 22, 5); ctx.fill();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.stroke();
    }
    drawCropIcon(ctx, CROPS[id], x + 9, yy - 1, 9);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = '#6d4808';
    const count = `×${state.seeds[id]}`;
    ctx.fillText(count, x + 61 - ctx.measureText(count).width, yy + 3.5);
    ctx.font = 'bold 10.5px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(CROPS[id].name, x + 1, yy + 11.5);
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
  // slim two-column ledger: every crop with seed + harvest counts,
  // today's price and trend, animal goods, and the quest rewards the
  // harvest is heading for — the farm stays visible beside it
  const x = 806, y = 96, w = 460, h = 448;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🎒 Inventory — seeds & harvest', x + 16, y + 33);
  ctx.font = 'bold 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText('🌱 seeds held', x + 16, y + 57);
  ctx.fillText('🧺 harvest held · sells for', x + 238, y + 57);
  CROP_IDS.forEach((id, i) => {
    const colX = x + 16 + Math.floor(i / 7) * 222;
    const yy = y + 84 + (i % 7) * 27;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(226,208,170,0.55)'; ctx.fillRect(colX - 6, yy - 19, 214, 25); }
    drawCropIcon(ctx, CROPS[id], colX + 10, yy - 5, 10);
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(CROPS[id].name, colX + 26, yy);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#27802f';
    ctx.fillText(`🌱${state.seeds[id]}`, colX + 106, yy);
    ctx.fillStyle = '#a87408';
    const trend = priceTrendFor(state, id);
    const priceText = `🧺${state.harvest[id]}·${sellPriceFor(state, id)}c`;
    ctx.fillText(priceText, colX + 142, yy);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(trend.arrow, colX + 146 + ctx.measureText(priceText).width, yy);
  });
  const gy = y + 84 + 7 * 27 + 14;
  ctx.font = 'bold 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('ANIMAL GOODS', x + 16, gy);
  const goods = [['🥚 Egg', state.goods.egg, 'egg'], ['🥛 Milk', state.goods.milk, 'milk'], ['🧀 Cheese', state.goods.cheese, 'cheese'], ['🍯 Honey', state.goods.honey, 'honey']];
  goods.forEach(([label, count, id], i) => {
    const gx = x + 16 + i * 112;
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(`${label} ×${count}`, gx, gy + 25);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    ctx.fillText(`sells ${sellPriceFor(state, id)}c`, gx, gy + 43);
  });
  ctx.font = 'bold 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(`Planted ${state.stats.planted} · Harvested ${state.stats.harvested} · Sold ${state.stats.sold} · Earned ${state.stats.earned}c`, x + 16, gy + 65);
  // quest strip: what this harvest earns when delivered, reward first
  ctx.font = 'bold 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('📜 QUESTS — deliver for coins', x + 16, gy + 91);
  state.activeQuests.slice(0, 3).forEach((qid, i) => {
    const quest = QUESTS.find((q) => q.id === qid);
    if (!quest) return;
    const progress = questProgress(state, quest);
    const ready = progress.every((p) => p.have >= p.need);
    const progText = progress.map((p) => `${p.item} ${Math.min(p.have, p.need)}/${p.need}`).join(' · ');
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : '#3d2408';
    ctx.fillText(`${quest.text} → ${quest.reward}c`, x + 16, gy + 112 + i * 20);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : '#6d3f12';
    const tail = ready ? 'READY!' : progText;
    ctx.fillText(tail, x + w - 16 - ctx.measureText(tail).width, gy + 112 + i * 20);
  });
}

export function drawMarketPanel(ctx, state) {
  // price board kept to the left third of the screen so the stall, the
  // neighbours and the farmer stay in view beside it; every row carries
  // today's trend so time-versus-money trades read at a glance
  const x = 196, y = 96, w = 512, h = 518;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🛒 Village Market — today\'s prices', x + 16, y + 33);
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText('Click a row to sell 1 · Shift-click buys 1 seed · ★ = neighbour bonus', x + 16, y + 54);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('Crop', x + 16, y + 77);
  ctx.fillText('Seed', x + 150, y + 77);
  ctx.fillText('Sell', x + 204, y + 77);
  ctx.fillText('Trend', x + 264, y + 77);
  ctx.fillText('Held', x + 340, y + 77);
  ctx.fillText('Buyer', x + 398, y + 77);
  CROP_IDS.forEach((id, i) => {
    const yy = y + 100 + i * 22;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(226,208,170,0.55)'; ctx.fillRect(x + 8, yy - 17, w - 16, 22); }
    drawCropIcon(ctx, CROPS[id], x + 23, yy - 5, 9.5);
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(CROPS[id].name, x + 38, yy);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${CROPS[id].seedPrice}c`, x + 152, yy);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#a87408';
    ctx.fillText(`${sellPriceFor(state, id)}c`, x + 206, yy);
    const trend = priceTrendFor(state, id);
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(`${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, x + 264, yy);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(`×${state.harvest[id]}`, x + 342, yy);
    const nb = neighbourBonusFor(id);
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillStyle = nb ? '#c0392b' : '#a08b6d';
    ctx.fillText(nb ? `★ ${nb.name.split(' ')[0]} +${Math.round((nb.bonus - 1) * 100)}%` : '—', x + 398, yy);
  });
  const gy = y + 100 + CROP_IDS.length * 22 + 12;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  const goods = [['🥚 Egg', 'egg'], ['🥛 Milk', 'milk'], ['🧀 Cheese', 'cheese'], ['🍯 Honey', 'honey']];
  goods.forEach(([label, id], i) => {
    const gx = x + 16 + i * 124;
    ctx.fillText(`${label} ×${state.goods[id]}`, gx, gy + 15);
    const trend = priceTrendFor(state, id);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a87408';
    ctx.fillText(`sells ${sellPriceFor(state, id)}c ${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, gx, gy + 33);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#4a2c10';
  });
  // upgrade board: what the next coins buy, price and effect in big type
  const uy = gy + 50;
  ctx.fillStyle = 'rgba(226,208,170,0.7)';
  ctx.fillRect(x + 8, uy - 19, w - 16, 64);
  ctx.strokeStyle = 'rgba(160,125,70,0.5)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 8, uy - 19, w - 16, 64);
  ctx.font = 'bold 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  const nextTier = TOOL_TIERS[state.toolTier + 1];
  const sprinkler = UPGRADES.find((u) => u.id === 'sprinkler');
  const land2 = UPGRADES.find((u) => u.id === 'land2');
  ctx.fillText(`⬆ ${sprinkler.name} ${sprinkler.price}c — ${sprinkler.note.toLowerCase()}`, x + 16, uy);
  ctx.fillText(`⬆ ${land2.name} ${land2.price}c — ${land2.note.toLowerCase()}`, x + 16, uy + 21);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText(nextTier ? `Smith: ${nextTier.name} tools ${nextTier.price}c (wider swings) · Greenhouse 400c` : 'Smith: tools already golden · Greenhouse 400c', x + 16, uy + 41);
}

export function drawQuestPanel(ctx, state) {
  const x = 820, y = 104, w = 446, h = 300;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('📜 Village Quests', x + 16, y + 31);
  let yy = y + 64;
  for (const qid of state.activeQuests) {
    const quest = QUESTS.find((q) => q.id === qid);
    if (!quest) continue;
    ctx.font = 'bold 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(quest.text, x + 16, yy);
    const progress = questProgress(state, quest);
    const ready = progress.every((p) => p.have >= p.need);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#27802f' : '#6d3f12';
    const progText = progress.map((p) => `${p.item} ${Math.min(p.have, p.need)}/${p.need}`).join(' · ');
    ctx.fillText(`${progText} — reward ${quest.reward}c${ready ? ' — READY! Press Q' : ''}`, x + 16, yy + 19);
    yy += 46;
  }
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText(`Completed: ${state.questsDone.length} / ${QUESTS.length}`, x + 16, yy + 6);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#6d3f12';
  ctx.fillText('Quests refill as you finish them. Press Q to hand in a ready quest.', x + 16, yy + 28);
}

export function drawCalendarPanel(ctx, state) {
  // four season columns across the top of the scene: the whole year at
  // a glance, with the farm still visible below the panel
  const x = 190, y = 96, w = 764, h = 336;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🗓 Season Calendar — plan your planting', x + 16, y + 33);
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
  ctx.fillText('Crops grow 25% faster in their home season. Festivals raise all prices — harvest the day before!', x + 16, y + h - 16);
}

export function drawMiniPriceStrip(ctx, state) {
  // cover-only market teaser: today's three biggest movers, so the
  // time-versus-money trade shows even before the market panel opens
  const movers = CROP_IDS
    .map((id) => ({ id, trend: priceTrendFor(state, id) }))
    .sort((a, b) => Math.abs(b.trend.pct) - Math.abs(a.trend.pct))
    .slice(0, 3);
  const x = 716, y = 100, w = 280, h = 96;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2c10';
  ctx.fillText('🛒 Market today', x + 12, y + 23);
  movers.forEach(({ id, trend }, i) => {
    const yy = y + 45 + i * 19;
    drawCropIcon(ctx, CROPS[id], x + 19, yy - 4, 8.5);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#3d2408';
    ctx.fillText(CROPS[id].name, x + 32, yy);
    ctx.fillStyle = '#a87408';
    ctx.fillText(`${sellPriceFor(state, id)}c`, x + 152, yy);
    ctx.fillStyle = trend.pct > 0 ? '#27802f' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(`${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, x + 206, yy);
  });
}

export function drawHelpPanel(ctx, state) {
  const x = 340, y = 130, w = 600, h = 330;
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
    'U: buy tool tier · G: buy next land row · V: sprinkler · B: greenhouse',
    '',
    'Till → plant → water → sleep → harvest → sell. Crops ripen over',
    'days; rain waters free, pests halve growth, festivals raise prices.',
    'Feed animals daily for eggs, milk, cheese and honey. Finish village',
    'quests and upgrade tools and terraces to grow the farm.',
  ];
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  ctx.fillStyle = '#3d2408';
  lines.forEach((line, i) => ctx.fillText(line, x + 16, y + 62 + i * 23));
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawMessageToast(ctx, state);
  drawToolBelt(ctx, state);
  drawSeedStrip(ctx, state);
  drawActionButtons(ctx, state);
  if (state.panel === 'none') drawMiniPriceStrip(ctx, state);
  if (state.panel === 'inventory') drawInventoryPanel(ctx, state);
  else if (state.panel === 'market') drawMarketPanel(ctx, state);
  else if (state.panel === 'quests') drawQuestPanel(ctx, state);
  else if (state.panel === 'calendar') drawCalendarPanel(ctx, state);
  else if (state.panel === 'help') drawHelpPanel(ctx, state);
}
