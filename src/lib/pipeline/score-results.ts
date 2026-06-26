import type { NormalizedFlight } from "@/lib/schemas/flight";
import type { NormalizedHotel } from "@/lib/schemas/hotel";

export interface ScoredFlight extends NormalizedFlight {
  score: number;
  tags: string[];
}

export interface ScoredHotel extends NormalizedHotel {
  score: number;
  tags: string[];
}

export function scoreFlights(flights: NormalizedFlight[]): ScoredFlight[] {
  if (flights.length === 0) return [];

  const minPrice = Math.min(...flights.map(f => f.price.amount));
  const maxPrice = Math.max(...flights.map(f => f.price.amount));
  const priceRange = maxPrice - minPrice || 1;

  const minDuration = Math.min(...flights.map(f => f.durationMinutes));
  const maxDuration = Math.max(...flights.map(f => f.durationMinutes));
  const durationRange = maxDuration - minDuration || 1;

  const scored = flights.map(f => {
    // 1.0 is cheapest, 0.0 is most expensive
    const priceScore = 1 - ((f.price.amount - minPrice) / priceRange);
    
    // 1.0 is shortest duration, 0.0 is longest
    const durationScore = 1 - ((f.durationMinutes - minDuration) / durationRange);
    
    // 1.0 for nonstop, 0.5 for 1 stop, 0.0 for 2+ stops
    let stopsScore = 0;
    if (f.stops === 0) stopsScore = 1.0;
    else if (f.stops === 1) stopsScore = 0.5;

    // Weighting: 40% price, 30% duration, 30% stops
    const score = (0.4 * priceScore) + (0.3 * durationScore) + (0.3 * stopsScore);

    const tags: string[] = [];
    if (f.stops === 0) tags.push("Nonstop");
    if (f.price.amount === minPrice) tags.push("Cheapest");
    if (f.durationMinutes === minDuration) tags.push("Fastest");

    return { ...f, score, tags };
  });

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  // Add "Best Value" to the top scorer
  if (scored.length > 0) {
    scored[0].tags.unshift("Best Value");
  }

  // Deduplicate tags
  scored.forEach(f => {
    f.tags = Array.from(new Set(f.tags)).slice(0, 3); // Max 3 tags
  });

  return scored;
}

export function scoreHotels(hotels: NormalizedHotel[]): ScoredHotel[] {
  if (hotels.length === 0) return [];

  const minPrice = Math.min(...hotels.map(h => h.totalPrice.amount));
  const maxPrice = Math.max(...hotels.map(h => h.totalPrice.amount));
  const priceRange = maxPrice - minPrice || 1;

  const scored = hotels.map(h => {
    // 1.0 is cheapest
    const priceScore = 1 - ((h.totalPrice.amount - minPrice) / priceRange);
    
    // 1.0 is highest review
    const reviewScore = (h.reviewScore || 5) / 10; // Assuming 10-point scale for booking
    
    // 1.0 is 5 stars
    const starsScore = (h.stars || 3) / 5;

    // Weighting: 50% price, 30% review, 20% stars
    const score = (0.5 * priceScore) + (0.3 * reviewScore) + (0.2 * starsScore);

    const tags: string[] = [];
    if (h.totalPrice.amount === minPrice) tags.push("Cheapest");
    if (h.reviewScore && h.reviewScore >= 8.5) tags.push("Top Rated");

    return { ...h, score, tags };
  });

  scored.sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    scored[0].tags.unshift("Best Value");
  }

  scored.forEach(h => {
    h.tags = Array.from(new Set(h.tags)).slice(0, 3);
  });

  return scored;
}
