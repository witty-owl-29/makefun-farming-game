// Market economy for Sunmeadow Terraces: daily price rotation with
// trends the player plans around, neighbour demand bonuses, festival
// multipliers, buying seeds, selling harvest and animal goods, and
// buying the upgrades that open new land and tools.

import { CROPS, CROP_IDS } from './data-crops.js';
import { ANIMALS, FESTIVALS, NEIGHBOURS, SEASONS, TOOL_TIERS, UPGRADES, festivalOn, seasonOf } from './data-world.js';

export function rotateMarketPrices(state) {
  const rand = seededRandom(state.seed * 1000 + state.day * 77);
  const festival = festivalOn(state.day);
  const prices = {};
  for (const id of CROP_IDS) {
    const drift = 0.75 + rand() * 0.6;
    prices[id] = Math.max(1, Math.round(CROPS[id].sellPrice * drift * (festival ? festival.priceBonus : 1)));
  }
  for (const animal of Object.values(ANIMALS)) {
    const key = animal.good.toLowerCase();
    const drift = 0.8 + rand() * 0.5;
    prices[key] = Math.max(1, Math.round(animal.goodPrice * drift * (festival ? festival.priceBonus : 1)));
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
  return neighbour ? Math.round(base * neighbour.bonus) : base;
}

export function nextFestivalPlan(state) {
  const { season, dayInSeason } = seasonOf(state.day);
  const seasonIndex = SEASONS.findIndex((s) => s.id === season.id);
  for (let ahead = 0; ahead < SEASONS.length; ahead++) {
    const s = SEASONS[(seasonIndex + ahead) % SEASONS.length];
    const fest = FESTIVALS.find((f) => f.season === s.id);
    if (!fest) continue;
    const daysUntil = ahead === 0
      ? fest.day - dayInSeason
      : (season.days - dayInSeason) + SEASONS.slice(1, ahead + 1).reduce((sum, x) => sum + x.days, 0) + fest.day;
    if (daysUntil < 0) continue;
    const plantable = CROP_IDS
      .map((id) => CROPS[id])
      .filter((c) => c.growDays <= daysUntil + 3)
      .sort((a, b) => b.sellPrice / b.growDays - a.sellPrice / a.growDays)[0];
    return { festival: fest, daysUntil, crop: plantable || CROPS.wheat };
  }
  return null;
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
  const cost = crop.seedPrice * count;
  if (state.coins < cost) return { ok: false, reason: 'Not enough coins' };
  state.coins -= cost;
  state.seeds[cropId] += count;
  return { ok: true, cost };
}

export function sellGoods(state, itemId, count = 1) {
  const inHarvest = state.harvest[itemId] || 0;
  const inGoods = state.goods[itemId] || 0;
  const held = inHarvest + inGoods;
  if (held < count) return { ok: false, reason: 'Nothing to sell' };
  const price = sellPriceFor(state, itemId);
  const earned = price * count;
  let left = count;
  const fromHarvest = Math.min(inHarvest, left);
  state.harvest[itemId] -= fromHarvest;
  left -= fromHarvest;
  if (left > 0) state.goods[itemId] -= left;
  state.coins += earned;
  state.stats.sold += count;
  state.stats.earned += earned;
  const neighbour = neighbourBonusFor(itemId);
  return { ok: true, earned, price, neighbour: neighbour ? neighbour.name : null };
}

export function buyToolTier(state) {
  const next = TOOL_TIERS[state.toolTier + 1];
  if (!next) return { ok: false, reason: 'Tools already golden' };
  if (state.coins < next.price) return { ok: false, reason: 'Not enough coins' };
  state.coins -= next.price;
  state.toolTier += 1;
  return { ok: true, tier: next };
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, reason: 'Unknown upgrade' };
  if (state.upgrades[upgradeId]) return { ok: false, reason: 'Already owned' };
  if (state.coins < up.price) return { ok: false, reason: 'Not enough coins' };
  state.coins -= up.price;
  state.upgrades[upgradeId] = true;
  return { ok: true, upgrade: up };
}
