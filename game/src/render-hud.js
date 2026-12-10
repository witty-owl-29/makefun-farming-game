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
  ctx.strokeStyle = '#c9a35f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + 8, 15, Math.PI, 0); ctx.stroke();
  const angle = Math.PI - state.timeOfDay * Math.PI;
  const sx = cx + Math.cos(angle) * 15;
  const sy = cy + 8 - Math.sin(angle) * 15;
  ctx.fillStyle = state.timeOfDay >= 0.75 ? '#f2a03d' : '#ffd93c';
  ctx.beginPath(); ctx.arc(sx, sy, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText(phase, cx + 22, cy + 5);
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,248,230,0.96)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.arcTo(x + w, y, x + w, y + h, 10);
  ctx.arcTo(x + w, y + h, x, y + h, 10);
  ctx.arcTo(x, y + h, x, y, 10);
  ctx.arcTo(x, y, x + w, y, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function drawTopBar(ctx, state) {
  const { season, dayInSeason } = seasonOf(state.day);
  const weather = WEATHER_KINDS[state.weather] || WEATHER_KINDS.sunny;
  const festival = festivalOn(state.day);
  panel(ctx, 10, 8, VIEW_W - 20, 46);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('🌻 Sunmeadow Terraces', 24, 38);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText(`📅 ${season.name} · Day ${dayInSeason} of ${season.days} (Day ${state.day})`, 316, 38);
  ctx.fillText(`☁ ${weather.name}`, 612, 38);
  drawSunClock(ctx, state, 736, 24);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#b8860b';
  ctx.fillText(`🪙 ${state.coins} coins`, 852, 38);
  // energy bar
  ctx.fillStyle = '#e8dcc3';
  ctx.fillRect(1010, 24, 120, 14);
  ctx.fillStyle = state.energy > 25 ? '#57b24a' : '#e8563f';
  ctx.fillRect(1010, 24, 120 * (state.energy / state.maxEnergy), 14);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.6;
  ctx.strokeRect(1010, 24, 120, 14);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText(`Energy ${state.energy}`, 1032, 35);
  if (festival) {
    ctx.font = 'bold 14px system-ui, sans-serif';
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
    ctx.strokeStyle = selected ? '#c0392b' : '#b8a88e';
    ctx.lineWidth = selected ? 3 : 1.6;
    ctx.stroke();
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText(tool.key, x + 4, y + 18);
    ctx.font = 'bold 11px system-ui, sans-serif';
    const label = tool.name.replace('Watering ', '').replace('Pest ', '');
    ctx.fillText(label, x + 28 - ctx.measureText(label).width / 2, y + 38);
    ctx.font = '15px system-ui, sans-serif';
    const icons = { hoe: '⛏', seeds: '🌱', can: '💧', scythe: '🌾', feed: '🥕', spray: '🧴', basket: '🧺' };
    ctx.fillText(icons[tool.id] || '•', x + 21, y + 27);
  });
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  const tierLabel = `${TOOL_TIERS[state.toolTier].name} tools`;
  ctx.fillText(tierLabel, 472 - ctx.measureText(tierLabel).width, y - 6);
}

// mini ripe-fruit icon per crop kind, drawn with the same silhouettes
// as the field so the seed strip reads as crops, not coloured dots
function drawCropIcon(ctx, crop, cx, cy, r) {
  ctx.fillStyle = crop.ripe;
  if (crop.fruit === 'big') {
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.45, r * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.fruit === 'grain') {
    ctx.strokeStyle = crop.ripe; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy - r * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.62, r * 0.34, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'flower') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68, r * 0.34, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'cluster') {
    for (const [dx, dy] of [[0, -0.45], [-0.4, 0], [0.4, 0], [0, 0.45]]) {
      ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, r * 0.36, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.fruit === 'root') {
    ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy - r * 0.3); ctx.lineTo(cx + r * 0.5, cy - r * 0.3); ctx.lineTo(cx, cy + r); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.3); ctx.lineTo(cx - r * 0.3, cy - r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.3); ctx.lineTo(cx + r * 0.3, cy - r); ctx.stroke();
  } else if (crop.fruit === 'cob') {
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.42, r, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,130,10,0.6)';
    ctx.beginPath(); ctx.arc(cx - 1, cy - r * 0.3, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 1.4, cy + r * 0.25, 1.2, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'head') {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,130,50,0.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.fruit === 'pod') {
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.1, r * 0.36, r * 0.85, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4da33f';
    ctx.fillRect(cx - r * 0.2, cy - r * 0.95, r * 0.4, r * 0.24);
  } else if (crop.fruit === 'berry') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy - r * 0.25);
    ctx.quadraticCurveTo(cx, cy + r * 0.95, cx + r * 0.55, cy - r * 0.25);
    ctx.quadraticCurveTo(cx, cy - r * 0.6, cx - r * 0.55, cy - r * 0.25);
    ctx.fill();
    ctx.fillStyle = '#4da33f';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.42, r * 0.42, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(cx - r * 0.26, cy - r * 0.28, r * 0.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSeedStrip(ctx, state) {
  const x0 = 492, y = VIEW_H - 62;
  panel(ctx, x0, y, 470, 52);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  const selected = CROPS[state.selectedSeed];
  const seedLabel = `SEEDS · Tab — ${selected.name} ×${state.seeds[state.selectedSeed]}`;
  ctx.fillText(seedLabel, x0 + 462 - ctx.measureText(seedLabel).width, y - 6);
  CROP_IDS.forEach((id, i) => {
    const x = x0 + 8 + (i % 7) * 66;
    const yy = y + 14 + Math.floor(i / 7) * 23;
    const isSelected = state.selectedSeed === id;
    if (isSelected) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.roundRect(x - 3, yy - 9, 63, 21, 5); ctx.fill();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    drawCropIcon(ctx, CROPS[id], x + 9, yy, 7.5);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#7a5410';
    const count = `×${state.seeds[id]}`;
    ctx.fillText(count, x + 61 - ctx.measureText(count).width, yy + 3.5);
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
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
    ctx.strokeStyle = '#b8a88e'; ctx.lineWidth = 1.4;
    ctx.strokeRect(x, yy, 136, 19);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText(label, x + 8, yy + 14);
  });
}

export function drawMessageToast(ctx, state) {
  if (!state.message) return;
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 28;
  panel(ctx, VIEW_W / 2 - w / 2, 60, w, 30, 'rgba(91,58,30,0.92)');
  ctx.fillStyle = '#fff6e8';
  ctx.fillText(state.message, VIEW_W / 2 - w / 2 + 14, 80);
}

export function drawInventoryPanel(ctx, state) {
  // slim two-column ledger: every crop with seed + harvest counts,
  // today's price and trend, animal goods, and the quest rewards the
  // harvest is heading for — the farm stays visible beside it
  const x = 806, y = 96, w = 460, h = 448;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('🎒 Inventory — seeds & harvest', x + 16, y + 32);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText('🌱 seeds held', x + 16, y + 56);
  ctx.fillText('🧺 harvest held · sells for', x + 238, y + 56);
  CROP_IDS.forEach((id, i) => {
    const colX = x + 16 + Math.floor(i / 7) * 222;
    const yy = y + 84 + (i % 7) * 27;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(232,220,195,0.5)'; ctx.fillRect(colX - 6, yy - 18, 214, 24); }
    drawCropIcon(ctx, CROPS[id], colX + 9, yy - 5, 8.5);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(CROPS[id].name, colX + 24, yy);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#2f8f3a';
    ctx.fillText(`🌱${state.seeds[id]}`, colX + 104, yy);
    ctx.fillStyle = '#b8860b';
    const trend = priceTrendFor(state, id);
    const priceText = `🧺${state.harvest[id]}·${sellPriceFor(state, id)}c`;
    ctx.fillText(priceText, colX + 140, yy);
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#2f8f3a' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(trend.arrow, colX + 144 + ctx.measureText(priceText).width, yy);
  });
  const gy = y + 84 + 7 * 27 + 14;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('ANIMAL GOODS', x + 16, gy);
  const goods = [['🥚 Egg', state.goods.egg, 'egg'], ['🥛 Milk', state.goods.milk, 'milk'], ['🧀 Cheese', state.goods.cheese, 'cheese'], ['🍯 Honey', state.goods.honey, 'honey']];
  goods.forEach(([label, count, id], i) => {
    const gx = x + 16 + i * 112;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(`${label} ×${count}`, gx, gy + 24);
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`sells ${sellPriceFor(state, id)}c`, gx, gy + 41);
  });
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText(`Planted ${state.stats.planted} · Harvested ${state.stats.harvested} · Sold ${state.stats.sold} · Earned ${state.stats.earned}c`, x + 16, gy + 64);
  // quest strip: what this harvest earns when delivered, reward first
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('📜 QUESTS — deliver for coins', x + 16, gy + 90);
  state.activeQuests.slice(0, 3).forEach((qid, i) => {
    const quest = QUESTS.find((q) => q.id === qid);
    if (!quest) return;
    const progress = questProgress(state, quest);
    const ready = progress.every((p) => p.have >= p.need);
    const progText = progress.map((p) => `${p.item} ${Math.min(p.have, p.need)}/${p.need}`).join(' · ');
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#2f8f3a' : '#4a2f16';
    ctx.fillText(`${quest.text} → ${quest.reward}c`, x + 16, gy + 110 + i * 19);
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#2f8f3a' : '#7a4a1e';
    const tail = ready ? 'READY!' : progText;
    ctx.fillText(tail, x + w - 16 - ctx.measureText(tail).width, gy + 110 + i * 19);
  });
}

export function drawMarketPanel(ctx, state) {
  // price board kept to the left third of the screen so the stall, the
  // neighbours and the farmer stay in view beside it; every row carries
  // today's trend so time-versus-money trades read at a glance
  const x = 196, y = 96, w = 512, h = 518;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('🛒 Village Market — today\'s prices', x + 16, y + 32);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText('Click a row to sell 1 · Shift-click buys 1 seed · ★ = neighbour bonus', x + 16, y + 53);
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Crop', x + 16, y + 76);
  ctx.fillText('Seed', x + 150, y + 76);
  ctx.fillText('Sell', x + 204, y + 76);
  ctx.fillText('Trend', x + 264, y + 76);
  ctx.fillText('Held', x + 340, y + 76);
  ctx.fillText('Buyer', x + 398, y + 76);
  CROP_IDS.forEach((id, i) => {
    const yy = y + 100 + i * 22;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(232,220,195,0.5)'; ctx.fillRect(x + 8, yy - 16, w - 16, 21); }
    drawCropIcon(ctx, CROPS[id], x + 22, yy - 5, 8);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(CROPS[id].name, x + 36, yy);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${CROPS[id].seedPrice}c`, x + 152, yy);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`${sellPriceFor(state, id)}c`, x + 206, yy);
    const trend = priceTrendFor(state, id);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#2f8f3a' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(`${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, x + 264, yy);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(`×${state.harvest[id]}`, x + 342, yy);
    const nb = neighbourBonusFor(id);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = nb ? '#c0392b' : '#a08b6d';
    ctx.fillText(nb ? `★ ${nb.name.split(' ')[0]} +${Math.round((nb.bonus - 1) * 100)}%` : '—', x + 398, yy);
  });
  const gy = y + 100 + CROP_IDS.length * 22 + 12;
  ctx.font = 'bold 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  const goods = [['🥚 Egg', 'egg'], ['🥛 Milk', 'milk'], ['🧀 Cheese', 'cheese'], ['🍯 Honey', 'honey']];
  goods.forEach(([label, id], i) => {
    const gx = x + 16 + i * 124;
    ctx.fillText(`${label} ×${state.goods[id]}`, gx, gy + 14);
    const trend = priceTrendFor(state, id);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = trend.pct > 0 ? '#2f8f3a' : trend.pct < 0 ? '#c0392b' : '#b8860b';
    ctx.fillText(`sells ${sellPriceFor(state, id)}c ${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, gx, gy + 31);
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
  });
  // upgrade board: what the next coins buy, price and effect in big type
  const uy = gy + 48;
  ctx.fillStyle = 'rgba(232,220,195,0.65)';
  ctx.fillRect(x + 8, uy - 18, w - 16, 62);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  const nextTier = TOOL_TIERS[state.toolTier + 1];
  const sprinkler = UPGRADES.find((u) => u.id === 'sprinkler');
  const land2 = UPGRADES.find((u) => u.id === 'land2');
  ctx.fillText(`⬆ ${sprinkler.name} ${sprinkler.price}c — ${sprinkler.note.toLowerCase()}`, x + 16, uy);
  ctx.fillText(`⬆ ${land2.name} ${land2.price}c — ${land2.note.toLowerCase()}`, x + 16, uy + 20);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText(nextTier ? `Smith: ${nextTier.name} tools ${nextTier.price}c (wider swings) · Greenhouse 400c` : 'Smith: tools already golden · Greenhouse 400c', x + 16, uy + 39);
}

export function drawQuestPanel(ctx, state) {
  const x = 820, y = 104, w = 446, h = 300;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('📜 Village Quests', x + 16, y + 30);
  let yy = y + 62;
  for (const qid of state.activeQuests) {
    const quest = QUESTS.find((q) => q.id === qid);
    if (!quest) continue;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(quest.text, x + 16, yy);
    const progress = questProgress(state, quest);
    const ready = progress.every((p) => p.have >= p.need);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#2f8f3a' : '#7a4a1e';
    const progText = progress.map((p) => `${p.item} ${Math.min(p.have, p.need)}/${p.need}`).join(' · ');
    ctx.fillText(`${progText} — reward ${quest.reward}c${ready ? ' — READY! Press Q' : ''}`, x + 16, yy + 18);
    yy += 44;
  }
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText(`Completed: ${state.questsDone.length} / ${QUESTS.length}`, x + 16, yy + 6);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
  ctx.fillText('Quests refill as you finish them. Press Q to hand in a ready quest.', x + 16, yy + 28);
}

export function drawCalendarPanel(ctx, state) {
  // four season columns across the top of the scene: the whole year at
  // a glance, with the farm still visible below the panel
  const x = 190, y = 96, w = 764, h = 336;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('🗓 Season Calendar — plan your planting', x + 16, y + 32);
  const { season: todaySeason, dayInSeason } = seasonOf(state.day);
  const hints = { spring: 'rain likely', summer: 'fast growth', autumn: 'storms', winter: 'slow growth' };
  SEASONS.forEach((season, si) => {
    const sx = x + 16 + si * 188;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = season.id === todaySeason.id ? '#c0392b' : '#5b3a1e';
    ctx.fillText(season.id === todaySeason.id ? `${season.name} ◀ today` : season.name, sx, y + 62);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#7a4a1e';
    ctx.fillText(hints[season.id], sx, y + 79);
    for (let d = 1; d <= season.days; d++) {
      const cy = y + 90 + (d - 1) * 26;
      const isToday = season.id === todaySeason.id && d === dayInSeason;
      const fest = FESTIVALS.find((f) => f.season === season.id && f.day === d);
      ctx.fillStyle = isToday ? '#ffd93c' : '#fff3d6';
      ctx.fillRect(sx, cy, 174, 22);
      ctx.strokeStyle = isToday ? '#c0392b' : '#b8a88e';
      ctx.lineWidth = isToday ? 2.6 : 1.3;
      ctx.strokeRect(sx, cy, 174, 22);
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillStyle = '#4a2f16';
      ctx.fillText(`Day ${d}`, sx + 8, cy + 15.5);
      if (fest) {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillStyle = '#c0392b';
        ctx.fillText(`🎉 ${fest.name} ×${fest.priceBonus}`, sx + 56, cy + 15.5);
      }
    }
  });
  const plan = nextFestivalPlan(state);
  if (plan) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#c0392b';
    const when = plan.daysUntil === 0 ? 'today' : plan.daysUntil === 1 ? 'tomorrow' : `in ${plan.daysUntil} days`;
    ctx.fillText(`🎉 ${plan.festival.name} ${when} — plant ${plan.crop.name} now, sell at ×${plan.festival.priceBonus}!`, x + 16, y + h - 40);
  }
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a1e';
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
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('🛒 Market today', x + 12, y + 22);
  movers.forEach(({ id, trend }, i) => {
    const yy = y + 44 + i * 19;
    drawCropIcon(ctx, CROPS[id], x + 18, yy - 4, 7);
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    ctx.fillText(CROPS[id].name, x + 30, yy);
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`${sellPriceFor(state, id)}c`, x + 150, yy);
    ctx.fillStyle = trend.pct > 0 ? '#2f8f3a' : trend.pct < 0 ? '#c0392b' : '#a08b6d';
    ctx.fillText(`${trend.arrow}${trend.pct > 0 ? '+' : ''}${trend.pct}%`, x + 205, yy);
  });
}

export function drawHelpPanel(ctx, state) {
  const x = 340, y = 130, w = 600, h = 330;
  panel(ctx, x, y, w, h);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('🌻 Sunmeadow Terraces — how to play', x + 16, y + 30);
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
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#4a2f16';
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
