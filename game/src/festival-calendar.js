// Festival calendar for Sunmeadow Terraces: eight festivals, two
// per season, with lookups for the festivals in a season, the best
// festival a season offers, and the next festival after any day —
// the planning maths behind the calendar panel and price strip.

import { FESTIVALS, festivalOn } from './data-world.js';

export function festivalsInSeason(seasonId) {
  return FESTIVALS.filter((f) => f.season === seasonId);
}

export function bestFestivalInSeason(seasonId) {
  const list = festivalsInSeason(seasonId);
  if (!list.length) return null;
  return list.reduce((best, f) => (f.priceBonus > best.priceBonus ? f : best), list[0]);
}

// Scan forward day by day (wrapping the 28-day year) so seasons
// with two festivals plan to whichever comes next, never to a
// festival that already passed this season.
export function nextFestivalAfter(dayCount) {
  for (let offset = 0; offset < 28; offset++) {
    const festival = festivalOn(dayCount + offset);
    if (festival) return { festival, daysUntil: offset };
  }
  return null;
}
