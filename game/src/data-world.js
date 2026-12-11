// World data for Sunmeadow Terraces: the 28-day season calendar,
// eight animal kinds, eighteen upgrades, eight mill goods, delivery
// contracts with deadlines, sixteen quests, eight festivals,
// neighbours and the farm's coin goal — the counted content the
// player plans around.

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
  chicken: { name: 'Chicken', good: 'Egg',    goodPrice: 6,  feedCost: 2, count: 4, color: '#fff6e8' },
  cow:     { name: 'Cow',     good: 'Milk',   goodPrice: 14, feedCost: 5, count: 2, color: '#f3e9dc' },
  goat:    { name: 'Goat',    good: 'Cheese', goodPrice: 18, feedCost: 4, count: 2, color: '#e8e0d0' },
  bees:    { name: 'Bees',    good: 'Honey',  goodPrice: 22, feedCost: 3, count: 2, color: '#f7c948' },
  sheep:   { name: 'Sheep',   good: 'Wool',   goodPrice: 16, feedCost: 3, count: 2, color: '#f7f3ea' },
  duck:    { name: 'Duck',    good: 'Feather',goodPrice: 12, feedCost: 2, count: 3, color: '#fdf6d8' },
  pig:     { name: 'Pig',     good: 'Truffle',goodPrice: 26, feedCost: 4, count: 2, color: '#f2a7b8' },
  alpaca:  { name: 'Alpaca',  good: 'Fleece', goodPrice: 24, feedCost: 4, count: 2, color: '#e8d3ac' },
};

export const NEIGHBOURS = [
  { id: 'mira',  name: 'Mira the Baker',  wants: ['wheat', 'strawberry', 'egg', 'blueberry', 'lemon'],  bonus: 1.4, color: '#e86a92' },
  { id: 'tomas', name: 'Tomas the Cook',  wants: ['tomato', 'pepper', 'chili', 'garlic', 'eggplant', 'truffle'], bonus: 1.35, color: '#4a90d9' },
  { id: 'sari',  name: 'Sari the Trader', wants: ['melon', 'grape', 'honey', 'wool', 'peach', 'fleece'], bonus: 1.5, color: '#f2a03d' },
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
  { id: 'q11', text: 'Deliver 4 Radishes to Tomas',   need: { radish: 4 },   reward: 40 },
  { id: 'q12', text: 'Deliver 3 Eggplants to Tomas',  need: { eggplant: 3 }, reward: 55 },
  { id: 'q13', text: 'Bring 4 Lemons to Mira',        need: { lemon: 4 },    reward: 60 },
  { id: 'q14', text: 'Deliver 3 Peaches to Sari',     need: { peach: 3 },    reward: 70 },
  { id: 'q15', text: 'Bring 2 Truffles to Tomas',     need: { truffle: 2 },  reward: 95 },
  { id: 'q16', text: 'Deliver 3 Fleece to Sari',      need: { fleece: 3 },   reward: 85 },
];

// Eighteen upgrades, every one a working change to the farm: wider
// tool swings, two locked terraces opened, water delivered four
// ways, a mill that turns raw harvest into pricier goods, bigger
// harvests, pest cover, more honey, faster growth, fruit ladders,
// a market cart, longer days and cheaper seeds.
export const UPGRADES = [
  { id: 'tool2',      name: 'Iron Tools',    price: 120, note: 'Tools hit 3 tiles at once' },
  { id: 'tool3',      name: 'Golden Tools',  price: 350, note: 'Tools hit 5 tiles at once' },
  { id: 'land1',      name: 'Terrace Row A', price: 150, note: 'Opens the 4th terrace' },
  { id: 'land2',      name: 'Terrace Row B', price: 320, note: 'Opens the 5th terrace' },
  { id: 'sprinkler',  name: 'Sprinkler',     price: 200, note: 'Waters terrace 1 daily' },
  { id: 'waterwheel', name: 'Waterwheel',    price: 260, note: 'Brook waters terraces 2-3 daily' },
  { id: 'greenhouse', name: 'Greenhouse',    price: 400, note: 'Winter growth at full speed' },
  { id: 'mill',       name: 'Mill',          price: 300, note: 'Mill 8 goods worth more' },
  { id: 'basket2',    name: 'Big Basket',    price: 180, note: 'Harvests yield +1' },
  { id: 'pestnet',    name: 'Pest Net',      price: 220, note: 'Pests rare, no yield loss' },
  { id: 'beehive2',   name: 'Extra Beehive', price: 160, note: 'Bees make +2 honey' },
  { id: 'well',       name: 'Well',          price: 240, note: 'Watering costs no energy' },
  { id: 'compost',    name: 'Compost Heap',  price: 170, note: 'Crops grow +15% overnight' },
  { id: 'rainbarrel', name: 'Rain Barrel',   price: 190, note: 'Waters terrace 4 daily' },
  { id: 'orchard',    name: 'Orchard Ladder',price: 230, note: 'Fruit crops yield +1' },
  { id: 'marketcart', name: 'Market Cart',   price: 250, note: 'All sales +10%' },
  { id: 'solarlamp',  name: 'Solar Lamp',    price: 150, note: '+25 max energy' },
  { id: 'seedvault',  name: 'Seed Vault',    price: 210, note: 'Seeds cost 20% less' },
];

// Eight mill goods: each turns two raw items into one good that
// sells for more than its ingredients — milling is the
// time-versus-money trade made into a building. Any listed input
// option works.
export const MILL_GOODS = {
  flour:       { name: 'Flour',        price: 26, inputs: [{ item: 'wheat', need: 2 }] },
  cheesewheel: { name: 'Cheese Wheel', price: 38, inputs: [{ item: 'milk', need: 2 }] },
  jam:         { name: 'Jam',          price: 70, inputs: [{ item: 'strawberry', need: 2 }, { item: 'grape', need: 2 }] },
  honeyjar:    { name: 'Honey Jar',    price: 58, inputs: [{ item: 'honey', need: 2 }] },
  cloth:       { name: 'Wool Cloth',   price: 44, inputs: [{ item: 'wool', need: 2 }] },
  pickles:     { name: 'Pickles',      price: 44, inputs: [{ item: 'cabbage', need: 2 }, { item: 'chili', need: 2 }] },
  oil:         { name: 'Sunflower Oil',price: 62, inputs: [{ item: 'sunflower', need: 2 }] },
  lemoncurd:   { name: 'Lemon Curd',   price: 68, inputs: [{ item: 'lemon', need: 2 }] },
};

export const MILL_GOOD_IDS = Object.keys(MILL_GOODS);

// Delivery contracts: three on the board at a time, each with a
// deadline and an early-delivery bonus, so the player plants against
// a date instead of hoping the market is kind.
export const CONTRACT_TEMPLATES = [
  { id: 'c-pumpkin',  text: 'Deliver 8 Pumpkins',   item: 'pumpkin',   need: 8,  reward: 180, bonus: 40, days: 3 },
  { id: 'c-wheat',    text: 'Deliver 10 Wheat',     item: 'wheat',     need: 10, reward: 120, bonus: 25, days: 2 },
  { id: 'c-honeyjar', text: 'Deliver 3 Honey Jars', item: 'honeyjar',  need: 3,  reward: 170, bonus: 35, days: 4 },
  { id: 'c-festival', text: 'Festival Order: 6 Sunflowers', item: 'sunflower', need: 6, reward: 150, bonus: 50, days: 3, festival: true },
  { id: 'c-blueberry',text: 'Deliver 6 Blueberries',item: 'blueberry', need: 6,  reward: 160, bonus: 30, days: 3 },
  { id: 'c-flour',    text: 'Deliver 4 Flour',      item: 'flour',     need: 4,  reward: 110, bonus: 20, days: 2 },
  { id: 'c-kale',     text: 'Deliver 6 Kale',       item: 'kale',      need: 6,  reward: 130, bonus: 25, days: 3 },
  { id: 'c-cloth',    text: 'Deliver 3 Wool Cloth', item: 'cloth',     need: 3,  reward: 140, bonus: 30, days: 4 },
  { id: 'c-lemon',    text: 'Deliver 6 Lemons',     item: 'lemon',     need: 6,  reward: 190, bonus: 40, days: 3 },
  { id: 'c-peach',    text: 'Deliver 5 Peaches',    item: 'peach',     need: 5,  reward: 200, bonus: 45, days: 3 },
  { id: 'c-truffle',  text: 'Deliver 4 Truffles',   item: 'truffle',   need: 4,  reward: 230, bonus: 50, days: 4 },
  { id: 'c-lemoncurd',text: 'Deliver 3 Lemon Curd', item: 'lemoncurd', need: 3,  reward: 210, bonus: 45, days: 4 },
];

export function makeContractFromTemplate(template, day) {
  return {
    templateId: template.id,
    text: template.text,
    item: template.item,
    need: template.need,
    reward: template.reward,
    bonus: template.bonus,
    festival: !!template.festival,
    deadlineDay: day + template.days,
  };
}

// The farm's stated goal: earn 1,500 coins before Lantern Night ends
// the 28-day year — a finish line the HUD progress bar measures.
export const FARM_GOAL = { earnedTarget: 1500, byDay: 28, festivalName: 'Lantern Night' };

// Eight festivals, two per season: an early-season fair that rewards
// planting ahead and a late-season market that rewards holding stock.
export const FESTIVALS = [
  { season: 'spring', day: 2, name: 'Seedling Parade', priceBonus: 1.4 },
  { season: 'spring', day: 5, name: 'Blossom Fair', priceBonus: 1.5 },
  { season: 'summer', day: 3, name: 'Berry Jubilee', priceBonus: 1.45 },
  { season: 'summer', day: 6, name: 'Sun Market',   priceBonus: 1.5 },
  { season: 'autumn', day: 4, name: 'Harvest Fair', priceBonus: 1.6 },
  { season: 'autumn', day: 7, name: 'Cider Moon',   priceBonus: 1.55 },
  { season: 'winter', day: 2, name: 'Snowbell Eve', priceBonus: 1.35 },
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
