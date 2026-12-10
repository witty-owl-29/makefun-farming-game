// World data for Sunmeadow Terraces: seasons, weather, tools, animals,
// market neighbours, quests and upgrades — the counted content of the farm.

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, sky: '#aee3f5', grass: '#8fd45e', accent: '#ffb7d5' },
  { id: 'summer', name: 'Summer', days: 7, sky: '#7ec8f7', grass: '#6fbf4a', accent: '#ffd93c' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: '#f7c98a', grass: '#b5a04e', accent: '#e07b2e' },
  { id: 'winter', name: 'Winter', days: 7, sky: '#cfe4f2', grass: '#e8f1f5', accent: '#7fa8c9' },
];

export const WEATHER_KINDS = {
  sunny:  { name: 'Sunny',  waters: false, growth: 1.0,  label: 'Clear skies over the terraces' },
  rain:   { name: 'Rain',   waters: true,  growth: 1.1,  label: 'Rain waters every plot for free' },
  drought:{ name: 'Drought',waters: false, growth: 0.7,  label: 'Dry spell: crops thirst faster' },
  storm:  { name: 'Storm',  waters: true,  growth: 0.9,  label: 'Storm gusts may flatten tall crops' },
  snow:   { name: 'Snow',   waters: false, growth: 0.3,  label: 'Snow rests the fields' },
  pests:  { name: 'Pest swarm', waters: false, growth: 1.0, label: 'Aphids! Spray ripe crops to save them' },
};

export const TOOLS = [
  { id: 'hoe',     name: 'Hoe',          action: 'Till soil',       key: '1' },
  { id: 'seeds',   name: 'Seed Bag',     action: 'Plant seed',      key: '2' },
  { id: 'can',     name: 'Watering Can', action: 'Water crops',     key: '3' },
  { id: 'scythe',  name: 'Scythe',       action: 'Harvest ripe',    key: '4' },
  { id: 'feed',    name: 'Feed Sack',    action: 'Feed animals',    key: '5' },
  { id: 'spray',   name: 'Pest Spray',   action: 'Clear pests',     key: '6' },
  { id: 'basket',  name: 'Basket',       action: 'Collect goods',   key: '7' },
];

export const TOOL_TIERS = [
  { name: 'Wooden', area: 1, price: 0 },
  { name: 'Iron',   area: 3, price: 120 },
  { name: 'Golden', area: 5, price: 350 },
];

export const ANIMALS = {
  chicken: { name: 'Chicken', good: 'Egg',   goodPrice: 6,  feedCost: 2, count: 4, color: '#fff6e8' },
  cow:     { name: 'Cow',     good: 'Milk',  goodPrice: 14, feedCost: 5, count: 2, color: '#f3e9dc' },
  goat:    { name: 'Goat',    good: 'Cheese',goodPrice: 18, feedCost: 4, count: 2, color: '#e8e0d0' },
  bees:    { name: 'Bees',    good: 'Honey', goodPrice: 22, feedCost: 3, count: 2, color: '#f7c948' },
};

export const NEIGHBOURS = [
  { id: 'mira',  name: 'Mira the Baker',  wants: ['wheat', 'strawberry', 'egg'],  bonus: 1.4, color: '#e86a92' },
  { id: 'tomas', name: 'Tomas the Cook',  wants: ['tomato', 'pepper', 'chili'],   bonus: 1.35, color: '#4a90d9' },
  { id: 'sari',  name: 'Sari the Trader', wants: ['melon', 'grape', 'honey'],     bonus: 1.5, color: '#f2a03d' },
];

export const QUESTS = [
  { id: 'q1',  text: 'Deliver 3 Wheat to Mira',        need: { wheat: 3 },      reward: 30 },
  { id: 'q2',  text: 'Deliver 2 Tomatoes to Tomas',    need: { tomato: 2 },     reward: 45 },
  { id: 'q3',  text: 'Sell 4 Eggs at the stall',       need: { egg: 4 },        reward: 25 },
  { id: 'q4',  text: 'Grow a Pumpkin for the fair',    need: { pumpkin: 1 },    reward: 60 },
  { id: 'q5',  text: 'Deliver 3 Strawberries',         need: { strawberry: 3 }, reward: 55 },
  { id: 'q6',  text: 'Bring 2 jars of Honey to Sari',  need: { honey: 2 },      reward: 70 },
  { id: 'q7',  text: 'Deliver 4 Carrots',              need: { carrot: 4 },     reward: 35 },
  { id: 'q8',  text: 'Sell 2 Melons on market day',    need: { melon: 2 },      reward: 90 },
  { id: 'q9',  text: 'Deliver 3 Peppers to Tomas',     need: { pepper: 3 },     reward: 50 },
  { id: 'q10', text: 'Bring 5 Sunflowers to the square', need: { sunflower: 5 }, reward: 65 },
];

export const UPGRADES = [
  { id: 'land1', name: 'Terrace Row +2',   price: 150, note: 'Opens two more plot rows' },
  { id: 'land2', name: 'Terrace Row +4',   price: 320, note: 'Opens the full lower terrace' },
  { id: 'sprinkler', name: 'Sprinkler',    price: 200, note: 'Waters the top terrace daily' },
  { id: 'greenhouse', name: 'Greenhouse',  price: 400, note: 'Winter growth at full speed' },
];

export const FESTIVALS = [
  { season: 'spring', day: 5, name: 'Blossom Fair', priceBonus: 1.5 },
  { season: 'summer', day: 6, name: 'Sun Market',   priceBonus: 1.5 },
  { season: 'autumn', day: 4, name: 'Harvest Fair', priceBonus: 1.6 },
  { season: 'winter', day: 6, name: 'Lantern Night', priceBonus: 1.4 },
];

export function seasonOf(dayCount) {
  const total = SEASONS.reduce((sum, s) => sum + s.days, 0);
  const within = ((dayCount - 1) % total + total) % total;
  let acc = 0;
  for (const s of SEASONS) {
    if (within < acc + s.days) return { season: s, dayInSeason: within - acc + 1 };
    acc += s.days;
  }
  return { season: SEASONS[0], dayInSeason: 1 };
}

export function festivalOn(dayCount) {
  const { season, dayInSeason } = seasonOf(dayCount);
  return FESTIVALS.find((f) => f.season === season.id && f.day === dayInSeason) || null;
}
