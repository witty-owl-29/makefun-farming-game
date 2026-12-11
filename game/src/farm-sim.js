// Farm simulation for Sunmeadow Terraces: tilling, planting, watering,
// harvesting, tool targeting, overnight growth, weather, pests, six
// animal kinds, milling goods, delivery contracts with deadlines,
// quests, the coin goal and the day loop. Pure functions over state
// so playtests can drive them.

import { CROPS, cropStageIndex, seasonGrowthFactor } from './data-crops.js';
import { ANIMALS, CONTRACT_TEMPLATES, FARM_GOAL, MILL_GOODS, NEIGHBOURS, QUESTS, WEATHER_KINDS, makeContractFromTemplate, seasonOf } from './data-world.js';
import { GRID_COLS, GRID_ROWS, plotAt, unlockedRows } from './state.js';
import { rotateMarketPrices, seededRandom } from './economy.js';

export const ENERGY_COST = { till: 3, plant: 2, water: 2, harvest: 3, feed: 2, spray: 2, collect: 1, mill: 2 };

export function setTargetTile(state, col, row) {
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) {
    state.target = null;
    return null;
  }
  state.target = { col, row };
  return state.target;
}

export function toolTargetTile(state) {
  return state.target || null;
}

function spendEnergy(state, amount) {
  if (state.energy < amount) return false;
  state.energy -= amount;
  return true;
}

export function tillSoil(state, col, row) {
  const p = plotAt(state, col, row);
  if (!p || row >= unlockedRows(state)) return { ok: false, reason: 'That terrace is not open yet' };
  if (p.tilled) return { ok: false, reason: 'Already tilled' };
  if (!spendEnergy(state, ENERGY_COST.till)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  p.tilled = true;
  return { ok: true };
}

export function plantCrop(state, col, row, cropId) {
  const p = plotAt(state, col, row);
  if (!p || !p.tilled) return { ok: false, reason: 'Till the soil first' };
  if (p.crop) return { ok: false, reason: 'A crop already grows here' };
  if ((state.seeds[cropId] || 0) < 1) return { ok: false, reason: `No ${CROPS[cropId]?.name || ''} seeds left` };
  if (!spendEnergy(state, ENERGY_COST.plant)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  state.seeds[cropId] -= 1;
  p.crop = cropId;
  p.age = 0;
  p.pest = false;
  state.stats.planted += 1;
  return { ok: true };
}

export function waterTile(state, col, row) {
  const p = plotAt(state, col, row);
  if (!p || !p.crop) return { ok: false, reason: 'Nothing planted here' };
  // the well upgrade makes hand-watering free: the bucket is always full
  const cost = state.upgrades.well ? 0 : ENERGY_COST.water;
  if (!spendEnergy(state, cost)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  p.watered = true;
  return { ok: true };
}

export function sprayTile(state, col, row) {
  const p = plotAt(state, col, row);
  if (!p || !p.crop) return { ok: false, reason: 'Nothing planted here' };
  if (!p.pest) return { ok: false, reason: 'No pests here' };
  if (!spendEnergy(state, ENERGY_COST.spray)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  p.pest = false;
  return { ok: true };
}

export function harvestTile(state, col, row) {
  const p = plotAt(state, col, row);
  if (!p || !p.crop) return { ok: false, reason: 'Nothing to harvest' };
  if (cropStageIndex(p.crop, p.age) < 4) return { ok: false, reason: 'Not ripe yet' };
  if (!spendEnergy(state, ENERGY_COST.harvest)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  const cropId = p.crop;
  // pest net keeps pests from eating the yield; the big basket adds
  // one more to every harvest
  let yieldCount = (p.pest && !state.upgrades.pestnet) ? 1 : (p.fertilized ? 3 : 2);
  if (state.upgrades.basket2) yieldCount += 1;
  state.harvest[cropId] += yieldCount;
  state.stats.harvested += yieldCount;
  p.crop = null;
  p.age = 0;
  p.watered = false;
  p.pest = false;
  p.fertilized = false;
  return { ok: true, cropId, yieldCount };
}

export function feedAnimals(state, animalId) {
  const animal = ANIMALS[animalId];
  if (!animal) return { ok: false, reason: 'Unknown animal' };
  if (state.animalsFed[animalId]) return { ok: false, reason: 'Already fed today' };
  if (state.coins < animal.feedCost) return { ok: false, reason: 'Not enough coins for feed' };
  if (!spendEnergy(state, ENERGY_COST.feed)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  state.coins -= animal.feedCost;
  state.animalsFed[animalId] = true;
  return { ok: true };
}

export function collectGoods(state, animalId) {
  const animal = ANIMALS[animalId];
  if (!animal) return { ok: false, reason: 'Unknown animal' };
  const ready = state.goodsReady[animalId] || 0;
  if (ready < 1) return { ok: false, reason: `No ${animal.good.toLowerCase()} ready yet` };
  if (!spendEnergy(state, ENERGY_COST.collect)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  state.goods[animal.good.toLowerCase()] += ready;
  state.goodsReady[animalId] = 0;
  return { ok: true, good: animal.good, count: ready };
}

export function rollWeather(state) {
  const rand = seededRandom(state.seed * 31 + state.day * 131);
  const { season } = seasonOf(state.day);
  const roll = rand();
  let weather = 'sunny';
  if (season.id === 'winter') weather = roll < 0.45 ? 'snow' : 'sunny';
  else if (season.id === 'spring') weather = roll < 0.4 ? 'rain' : (roll < 0.5 ? 'pests' : 'sunny');
  else if (season.id === 'summer') weather = roll < 0.25 ? 'drought' : (roll < 0.4 ? 'rain' : (roll < 0.5 ? 'pests' : 'sunny'));
  else weather = roll < 0.3 ? 'storm' : (roll < 0.5 ? 'rain' : 'sunny');
  state.weather = weather;
  return weather;
}

export function growCropsOvernight(state) {
  const { season } = seasonOf(state.day);
  const weather = WEATHER_KINDS[state.weather] || WEATHER_KINDS.sunny;
  const rand = seededRandom(state.seed * 17 + state.day * 57);
  let ripened = 0;
  let pestHits = 0;
  for (const p of state.plots) {
    if (!p.crop) continue;
    const before = cropStageIndex(p.crop, p.age);
    let growth = seasonGrowthFactor(p.crop, season.id) * weather.growth;
    if (state.upgrades.greenhouse && season.id === 'winter') growth = 1.0;
    if (weather.waters || p.watered) growth *= 1.15;
    else if (state.weather === 'drought') growth *= 0.5;
    else growth *= 0.75;
    if (p.pest) growth *= 0.5;
    p.age += growth;
    if (cropStageIndex(p.crop, p.age) === 4 && before < 4) ripened += 1;
    const pestChance = state.upgrades.pestnet ? 0.12 : 0.3;
    if (state.weather === 'pests' && rand() < pestChance && cropStageIndex(p.crop, p.age) >= 3) {
      p.pest = true;
      pestHits += 1;
    }
    if (state.weather === 'storm' && rand() < 0.08 && cropStageIndex(p.crop, p.age) >= 3) {
      p.age = Math.max(0, p.age - 1);
    }
    p.watered = false;
  }
  // morning watering: the sprinkler soaks terrace 1 (rows 0-1); the
  // waterwheel brook flows downhill and soaks terraces 2-3 (rows 2-5)
  if (state.upgrades.sprinkler) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const p = plotAt(state, c, r);
        if (p && p.crop) p.watered = true;
      }
    }
  }
  if (state.upgrades.waterwheel) {
    for (let r = 2; r < 6; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const p = plotAt(state, c, r);
        if (p && p.crop) p.watered = true;
      }
    }
  }
  return { ripened, pestHits };
}

export function produceAnimalGoods(state) {
  const made = {};
  for (const [id, animal] of Object.entries(ANIMALS)) {
    if (state.animalsFed[id]) {
      // the extra beehive upgrade adds two more honey a night
      const amount = animal.count + (id === 'bees' && state.upgrades.beehive2 ? 2 : 0);
      state.goodsReady[id] = (state.goodsReady[id] || 0) + amount;
      made[id] = amount;
    }
    state.animalsFed[id] = false;
  }
  return made;
}

// Milling: turn two raw items into one good worth more than its
// ingredients. Needs the mill upgrade; any listed input option works.
export function heldCount(state, itemId) {
  return (state.harvest[itemId] || 0) + (state.goods[itemId] || 0) + (state.milled[itemId] || 0);
}

export function millGood(state, goodId) {
  const good = MILL_GOODS[goodId];
  if (!good) return { ok: false, reason: 'Unknown mill good' };
  if (!state.upgrades.mill) return { ok: false, reason: 'Build the Mill first (300c)' };
  const option = good.inputs.find((opt) => heldCount(state, opt.item) >= opt.need);
  if (!option) return { ok: false, reason: `Need ${good.inputs.map((o) => `${o.need} ${o.item}`).join(' or ')}` };
  if (!spendEnergy(state, ENERGY_COST.mill)) return { ok: false, reason: 'Too tired — sleep at the farmhouse' };
  let left = option.need;
  const fromHarvest = Math.min(state.harvest[option.item] || 0, left);
  state.harvest[option.item] -= fromHarvest;
  left -= fromHarvest;
  if (left > 0) state.goods[option.item] -= left;
  state.milled[goodId] += 1;
  return { ok: true, good: good.name, used: option.item };
}

// Contracts: three on the board, each with a deadline. Deliver early
// for the bonus; miss the deadline and the contract is replaced.
export function contractProgress(state, contract) {
  return { item: contract.item, need: contract.need, have: heldCount(state, contract.item), daysLeft: contract.deadlineDay - state.day };
}

export function completeContract(state, index) {
  const contract = state.contracts[index];
  if (!contract) return { ok: false, reason: 'No such contract' };
  if (state.day > contract.deadlineDay) return { ok: false, reason: 'Contract expired' };
  if (heldCount(state, contract.item) < contract.need) return { ok: false, reason: 'Not enough goods yet' };
  let left = contract.need;
  const fromHarvest = Math.min(state.harvest[contract.item] || 0, left);
  state.harvest[contract.item] -= fromHarvest;
  left -= fromHarvest;
  const fromGoods = Math.min(state.goods[contract.item] || 0, left);
  state.goods[contract.item] -= fromGoods;
  left -= fromGoods;
  if (left > 0) state.milled[contract.item] -= left;
  const early = state.day < contract.deadlineDay;
  const paid = contract.reward + (early ? contract.bonus : 0);
  state.coins += paid;
  state.stats.earned += paid;
  state.contracts.splice(index, 1);
  refreshContracts(state);
  return { ok: true, paid, early };
}

export function refreshContracts(state) {
  state.contracts = state.contracts.filter((c) => state.day <= c.deadlineDay);
  let guard = 0;
  while (state.contracts.length < 3 && guard < 24) {
    const tpl = CONTRACT_TEMPLATES[(state.day * 3 + guard) % CONTRACT_TEMPLATES.length];
    guard += 1;
    if (state.contracts.some((c) => c.templateId === tpl.id)) continue;
    state.contracts.push(makeContractFromTemplate(tpl, state.day));
  }
  return state.contracts;
}

// The farm goal: lifetime earnings against the 1,500c Lantern Night
// target, with the days left to close the gap.
export function goalProgress(state) {
  const earned = state.stats.earned;
  return {
    earned,
    target: FARM_GOAL.earnedTarget,
    pct: Math.min(100, Math.round((earned / FARM_GOAL.earnedTarget) * 100)),
    daysLeft: Math.max(0, FARM_GOAL.byDay - state.day),
    reached: earned >= FARM_GOAL.earnedTarget,
  };
}

export function questProgress(state, quest) {
  return Object.entries(quest.need).map(([item, need]) => ({
    item,
    need,
    have: heldCount(state, item),
  }));
}

// Every quest belongs to a neighbour who asked for it, so the quest
// board can show a face, a short ask and a big reward instead of a
// wall of small text. The board rows are pure data: the HUD draws
// them large, and playtests assert the rewards match QUESTS.
const QUEST_GIVER = {
  q1: 'mira', q2: 'tomas', q3: 'mira', q4: 'mira', q5: 'mira',
  q6: 'sari', q7: 'tomas', q8: 'sari', q9: 'tomas', q10: 'sari',
};

const GOOD_LABELS = { egg: 'Eggs', milk: 'Milk', cheese: 'Cheese', honey: 'Honey', wool: 'Wool', feather: 'Feathers' };

export function questItemLabel(itemId) {
  if (CROPS[itemId]) return CROPS[itemId].name;
  return GOOD_LABELS[itemId] || itemId;
}

export function npcQuestBoard(state) {
  return state.activeQuests.slice(0, 3).map((questId) => {
    const quest = QUESTS.find((q) => q.id === questId);
    const giver = NEIGHBOURS.find((n) => n.id === QUEST_GIVER[questId]) || NEIGHBOURS[0];
    const progress = questProgress(state, quest);
    const first = progress[0] || { item: '', need: 0, have: 0 };
    return {
      questId,
      npcId: giver.id,
      npcName: giver.name,
      npcShort: giver.name.split(' ')[0],
      npcColor: giver.color,
      item: first.item,
      itemLabel: questItemLabel(first.item),
      need: first.need,
      have: Math.min(first.have, first.need),
      reward: quest.reward,
      ready: progress.every((p) => p.have >= p.need),
      shortText: `${first.need} ${questItemLabel(first.item)}`,
    };
  });
}

export function completeQuest(state, questId) {
  const quest = QUESTS.find((q) => q.id === questId);
  if (!quest) return { ok: false, reason: 'Unknown quest' };
  if (!state.activeQuests.includes(questId)) return { ok: false, reason: 'Quest not active' };
  const progress = questProgress(state, quest);
  if (progress.some((p) => p.have < p.need)) return { ok: false, reason: 'Not enough goods yet' };
  for (const p of progress) {
    let left = p.need;
    const fromHarvest = Math.min(state.harvest[p.item] || 0, left);
    state.harvest[p.item] -= fromHarvest;
    left -= fromHarvest;
    if (left > 0) state.goods[p.item] -= left;
  }
  state.coins += quest.reward;
  state.questsDone.push(questId);
  state.activeQuests = state.activeQuests.filter((id) => id !== questId);
  const next = QUESTS.find((q) => !state.questsDone.includes(q.id) && !state.activeQuests.includes(q.id));
  if (next) state.activeQuests.push(next.id);
  return { ok: true, reward: quest.reward };
}

export function advanceDay(state) {
  const grown = growCropsOvernight(state);
  const goods = produceAnimalGoods(state);
  state.day += 1;
  state.energy = state.maxEnergy;
  state.timeOfDay = 0.3;
  rollWeather(state);
  rotateMarketPrices(state);
  refreshContracts(state);
  const { season, dayInSeason } = seasonOf(state.day);
  const weatherLabel = (WEATHER_KINDS[state.weather] || {}).label || '';
  state.message = `${season.name} Day ${dayInSeason}. ${weatherLabel}. ${grown.ripened} crop(s) ripened overnight.`;
  return { grown, goods, season: season.name, dayInSeason };
}
