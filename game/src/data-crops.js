// Crop catalogue for Sunmeadow Terraces: fourteen crops, each trading time
// against money (fast cheap greens vs slow rich fruit), each with a home
// season, five growth stages, and colours the renderer draws per stage.

export const GROWTH_STAGES = ['seed', 'sprout', 'leafy', 'flowering', 'ripe'];

export const CROPS = {
  wheat:      { name: 'Wheat',      seedPrice: 4,  sellPrice: 11,  growDays: 3, season: 'summer', leaf: '#8fce4e', ripe: '#e8b93c', fruit: 'grain' },
  carrot:     { name: 'Carrot',     seedPrice: 5,  sellPrice: 14,  growDays: 3, season: 'spring', leaf: '#5db84a', ripe: '#f07f2e', fruit: 'root' },
  tomato:     { name: 'Tomato',     seedPrice: 8,  sellPrice: 24,  growDays: 5, season: 'summer', leaf: '#4da33f', ripe: '#e23b2e', fruit: 'round' },
  pumpkin:    { name: 'Pumpkin',    seedPrice: 12, sellPrice: 42,  growDays: 7, season: 'autumn', leaf: '#6aa844', ripe: '#ef8a1d', fruit: 'big' },
  corn:       { name: 'Corn',       seedPrice: 7,  sellPrice: 20,  growDays: 5, season: 'summer', leaf: '#77c24a', ripe: '#f5d13d', fruit: 'cob' },
  strawberry: { name: 'Strawberry', seedPrice: 10, sellPrice: 30,  growDays: 5, season: 'spring', leaf: '#57b24a', ripe: '#e83e6b', fruit: 'berry' },
  potato:     { name: 'Potato',     seedPrice: 6,  sellPrice: 16,  growDays: 4, season: 'autumn', leaf: '#6fb04e', ripe: '#c9a35f', fruit: 'root' },
  sunflower:  { name: 'Sunflower',  seedPrice: 9,  sellPrice: 27,  growDays: 6, season: 'summer', leaf: '#5fae45', ripe: '#ffc61a', fruit: 'flower' },
  cabbage:    { name: 'Cabbage',    seedPrice: 6,  sellPrice: 17,  growDays: 4, season: 'spring', leaf: '#7cc46a', ripe: '#a8d97e', fruit: 'head' },
  pepper:     { name: 'Pepper',     seedPrice: 9,  sellPrice: 26,  growDays: 5, season: 'summer', leaf: '#4f9e44', ripe: '#d63a2f', fruit: 'pod' },
  melon:      { name: 'Melon',      seedPrice: 14, sellPrice: 48,  growDays: 8, season: 'summer', leaf: '#66b34c', ripe: '#9ccc3c', fruit: 'big' },
  grape:      { name: 'Grape',      seedPrice: 13, sellPrice: 44,  growDays: 8, season: 'autumn', leaf: '#5da347', ripe: '#7e4fa3', fruit: 'cluster' },
  rice:       { name: 'Rice',       seedPrice: 5,  sellPrice: 15,  growDays: 4, season: 'spring', leaf: '#9ccc65', ripe: '#e6d98a', fruit: 'grain' },
  chili:      { name: 'Chili',      seedPrice: 8,  sellPrice: 25,  growDays: 5, season: 'autumn', leaf: '#549e42', ripe: '#c62828', fruit: 'pod' },
};

export const CROP_IDS = Object.keys(CROPS);

export function cropStageIndex(cropId, ageDays) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  const ratio = ageDays / crop.growDays;
  if (ratio >= 1) return 4;
  if (ratio >= 0.7) return 3;
  if (ratio >= 0.4) return 2;
  if (ratio >= 0.15) return 1;
  return 0;
}

export function seasonGrowthFactor(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (!crop) return 1;
  if (seasonId === 'winter') return 0.25;
  return crop.season === seasonId ? 1.25 : 0.8;
}
