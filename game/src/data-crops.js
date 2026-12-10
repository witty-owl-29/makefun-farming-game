// Crop catalogue for Sunmeadow Terraces: fourteen crops, each trading time
// against money (fast cheap greens vs slow rich fruit), each with a home
// season, five growth stages, and colours the renderer draws per stage.

export const GROWTH_STAGES = ['seed', 'sprout', 'leafy', 'flowering', 'ripe'];

// Ripe colours run saturated and warm so ripe fruit pops against the
// greens at any size; leaf greens stay deep for contrast under them.
export const CROPS = {
  wheat:      { name: 'Wheat',      seedPrice: 4,  sellPrice: 11,  growDays: 3, season: 'summer', leaf: '#8fce4e', ripe: '#f0b41e', fruit: 'grain' },
  carrot:     { name: 'Carrot',     seedPrice: 5,  sellPrice: 14,  growDays: 3, season: 'spring', leaf: '#5db84a', ripe: '#f96f16', fruit: 'root' },
  tomato:     { name: 'Tomato',     seedPrice: 8,  sellPrice: 24,  growDays: 5, season: 'summer', leaf: '#4da33f', ripe: '#f03324', fruit: 'round' },
  pumpkin:    { name: 'Pumpkin',    seedPrice: 12, sellPrice: 42,  growDays: 7, season: 'autumn', leaf: '#6aa844', ripe: '#f67e0d', fruit: 'big' },
  corn:       { name: 'Corn',       seedPrice: 7,  sellPrice: 20,  growDays: 5, season: 'summer', leaf: '#77c24a', ripe: '#ffd21f', fruit: 'cob' },
  strawberry: { name: 'Strawberry', seedPrice: 10, sellPrice: 30,  growDays: 5, season: 'spring', leaf: '#57b24a', ripe: '#f02a5e', fruit: 'berry' },
  potato:     { name: 'Potato',     seedPrice: 6,  sellPrice: 16,  growDays: 4, season: 'autumn', leaf: '#6fb04e', ripe: '#d9a84e', fruit: 'root' },
  sunflower:  { name: 'Sunflower',  seedPrice: 9,  sellPrice: 27,  growDays: 6, season: 'summer', leaf: '#5fae45', ripe: '#ffb800', fruit: 'flower' },
  cabbage:    { name: 'Cabbage',    seedPrice: 6,  sellPrice: 17,  growDays: 4, season: 'spring', leaf: '#7cc46a', ripe: '#b5e388', fruit: 'head' },
  pepper:     { name: 'Pepper',     seedPrice: 9,  sellPrice: 26,  growDays: 5, season: 'summer', leaf: '#4f9e44', ripe: '#e02c1c', fruit: 'pod' },
  melon:      { name: 'Melon',      seedPrice: 14, sellPrice: 48,  growDays: 8, season: 'summer', leaf: '#66b34c', ripe: '#a5d61e', fruit: 'big' },
  grape:      { name: 'Grape',      seedPrice: 13, sellPrice: 44,  growDays: 8, season: 'autumn', leaf: '#5da347', ripe: '#7d3fb0', fruit: 'cluster' },
  rice:       { name: 'Rice',       seedPrice: 5,  sellPrice: 15,  growDays: 4, season: 'spring', leaf: '#9ccc65', ripe: '#ecd76e', fruit: 'grain' },
  chili:      { name: 'Chili',      seedPrice: 8,  sellPrice: 25,  growDays: 5, season: 'autumn', leaf: '#549e42', ripe: '#d81f1f', fruit: 'pod' },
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
