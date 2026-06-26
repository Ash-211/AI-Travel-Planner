import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedVenue } from "@/lib/schemas/venue"
import type { ItineraryEnvelope } from "@/lib/schemas/itinerary"
import type { FetchAllResult } from "./fetch-all"
import type { ValidatedResult } from "./budget-validator"

/**
 * Assemble the final itinerary envelope from validated pipeline results.
 * This is the exact shape the route handler returns as JSON.
 */
export function assembleItinerary(
  request: TripRequest,
  validated: ValidatedResult,
  venues: NormalizedVenue[],
  currencyRates: Record<string, number>,
  errors: string[]
): ItineraryEnvelope {
  return {
    request,
    flights: validated.flights,
    hotels: validated.hotels,
    venues,
    budget: validated.budget,
    meta: {
      fetchedAt: new Date().toISOString(),
      currencyRates,
      errors,
    },
  }
}
