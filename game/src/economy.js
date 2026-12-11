// Market economy for Sunmeadow Terraces: daily price rotation with
// seasonal repricing (home-season crops pay a premium), trends the
// player plans around, neighbour demand bonuses, festival
// multipliers, buying seeds, selling harvest, animal and mill goods,
// and buying the eighteen upgrades that grow the farm.

import { CROPS, CROP_IDS, seasonalPriceFactor } from './data-crops.js';
import { ANIMALS, MILL_GOODS, NEIGHBOURS, SEASONS, TOOL_TIERS, UPGRADES, festivalOn, seasonOf } from './data-world.js';
import { bestFestivalInSeason, nextFestivalAfter } from './festival-calendar.js';

export function rotateMarketPrices(state) {
  const rand = seededRandom(state.seed * 1000 + state.day * 77);
  const festival = festivalOn(state.day);
  const { season } = seasonOf(state.day);
  const prices = {};
  for (const id of CROP_IDS) {
    const drift = 0.75 + rand() * 0.6;
    const seasonal = seasonalPriceFactor(id, season.id);
    prices[id] = Math.max(1, Math.round(CROPS[id].sellPrice * drift * seasonal * (festival ? festival.priceBonus : 1)));
  }
  for (const animal of Object.values(ANIMALS)) {
    const key = animal.good.toLowerCase();
    const drift = 0.8 + rand() * 0.5;
    prices[key] = Math.max(1, Math.round(animal.goodPrice * drift * (festival ? festival.priceBonus : 1)));
  }
  for (const [id, good] of Object.entries(MILL_GOODS)) {
    const drift = 0.85 + rand() * 0.4;
    prices[id] = Math.max(1, Math.round(good.price * drift * (festival ? festival.priceBonus : 1)));
  }
  state.prices = prices;
  return prices;
}

export function priceTrendFor(state, itemId) {
  const base = baseSellPrice(itemId);
  if (!base) return { pct: 0, arrow: '—' };
  // trend of what the player actually receives today (market drift,
  // festival multiplier and neighbour bonus included) against base
  const pct = Math.round((sellPriceFor(state, itemId) / base - 1) * 100);
  return { pct, arrow: pct > 0 ? '▲' : pct < 0 ? '▼' : '—' };
}

export function sellPriceFor(state, itemId) {
  const base = state.prices[itemId] ?? baseSellPrice(itemId);
  const neighbour = neighbourBonusFor(itemId);
  let price = neighbour ? base * neighbour.bonus : base;
  // the market cart's bright paint draws a crowd: every sale +10%
  if (state.upgrades && state.upgrades.marketcart) price *= 1.1;
  return Math.round(price);
}

export function nextFestivalPlan(state) {
  const next = nextFestivalAfter(state.day);
  if (!next) return null;
  const { festival: fest, daysUntil } = next;
  const plantable = CROP_IDS
    .map((id) => CROPS[id])
    .filter((c) => c.growDays <= daysUntil + 3)
    .sort((a, b) => b.sellPrice / b.growDays - a.sellPrice / a.growDays)[0];
  return { festival: fest, daysUntil, crop: plantable || CROPS.wheat };
}

// The year's price calendar in one strip: for every season, the
// home-season crop that pays best there, what its ×1.6 home premium
// makes it worth, and the festival that multiplies prices further.
// The HUD strip and the calendar panel both read this, so the
// time-versus-money plan is the same numbers everywhere.
export function bestHomeSeasonCrop(seasonId) {
  let best = null;
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    if (crop.season !== seasonId) continue;
    if (!best || crop.sellPrice > best.sellPrice) best = { ...crop, id };
  }
  return best;
}

export function seasonalPriceCalendar(state) {
  const { season: current } = seasonOf(state.day);
  return SEASONS.map((season) => {
    const crop = bestHomeSeasonCrop(season.id);
    const festival = bestFestivalInSeason(season.id);
    const homeFactor = seasonalPriceFactor(crop.id, season.id);
    return {
      seasonId: season.id,
      seasonName: season.name,
      cropId: crop.id,
      cropName: crop.name,
      homeFactor,
      homePrice: Math.round(crop.sellPrice * homeFactor),
      festivalName: festival ? festival.name : '',
      festivalBonus: festival ? festival.priceBonus : 1,
      isCurrent: season.id === current.id,
    };
  });
}

export function seededRandom(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function baseSellPrice(itemId) {
  if (CROPS[itemId]) return CROPS[itemId].sellPrice;
  if (MILL_GOODS[itemId]) return MILL_GOODS[itemId].price;
  for (const animal of Object.values(ANIMALS)) {
    if (animal.good.toLowerCase() === itemId) return animal.goodPrice;
  }
  return 0;
}

export function neighbourBonusFor(itemId) {
  let best = null;
  for (const n of NEIGHBOURS) {
    if (n.wants.includes(itemId) && (!best || n.bonus > best.bonus)) best = n;
  }
  return best;
}

export function buySeed(state, cropId, count = 1) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, reason: 'Unknown seed' };
  // the seed vault buys in bulk: seeds cost 20% less
  const cost = state.upgrades && state.upgrades.seedvault
    ? Math.max(1, Math.round(crop.seedPrice * count * 0.8))
    : crop.seedPrice * count;
  if (state.coins < cost) return { ok: false, reason: 'Not enough coins' };
  state.coins -= cost;
  state.seeds[cropId] += count;
  return { ok: true, cost };
}

export function sellGoods(state, itemId, count = 1) {
  const inHarvest = state.harvest[itemId] || 0;
  const inGoods = state.goods[itemId] || 0;
  const inMilled = state.milled[itemId] || 0;
  const held = inHarvest + inGoods + inMilled;
  if (held < count) return { ok: false, reason: 'Nothing to sell' };
  const price = sellPriceFor(state, itemId);
  const earned = price * count;
  let left = count;
  const fromHarvest = Math.min(inHarvest, left);
  state.harvest[itemId] -= fromHarvest;
  left -= fromHarvest;
  const fromGoods = Math.min(inGoods, left);
  state.goods[itemId] -= fromGoods;
  left -= fromGoods;
  if (left > 0) state.milled[itemId] -= left;
  state.coins += earned;
  state.stats.sold += count;
  state.stats.earned += earned;
  const neighbour = neighbourBonusFor(itemId);
  return { ok: true, earned, price, neighbour: neighbour ? neighbour.name : null };
}

export function buyToolTier(state) {
  // tool tiers are upgrades tool2/tool3 on the same board; the smith
  // shortcut buys whichever tier comes next
  if (state.toolTier >= 2) return { ok: false, reason: 'Tools already golden' };
  const r = buyUpgrade(state, state.toolTier === 0 ? 'tool2' : 'tool3');
  if (!r.ok) return r;
  return { ok: true, tier: TOOL_TIERS[state.toolTier] };
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, reason: 'Unknown upgrade' };
  if (state.upgrades[upgradeId]) return { ok: false, reason: 'Already owned' };
  if (upgradeId === 'tool3' && !state.upgrades.tool2) return { ok: false, reason: 'Buy Iron Tools first' };
  if (upgradeId === 'land2' && !state.upgrades.land1) return { ok: false, reason: 'Open Terrace Row A first' };
  if (state.coins < up.price) return { ok: false, reason: 'Not enough coins' };
  state.coins -= up.price;
  state.upgrades[upgradeId] = true;
  if (upgradeId === 'tool2') state.toolTier = Math.max(state.toolTier, 1);
  if (upgradeId === 'tool3') state.toolTier = 2;
  // the solar lamp stretches the working day: +25 max energy
  if (upgradeId === 'solarlamp') { state.maxEnergy += 25; state.energy += 25; }
  return { ok: true, upgrade: up };
}
