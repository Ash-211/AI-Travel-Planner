import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedFlight } from "@/lib/schemas/flight"
import type { NormalizedHotel } from "@/lib/schemas/hotel"
import type { NormalizedVenue } from "@/lib/schemas/venue"
import { searchFlightsTravelpayouts } from "@/lib/clients/travelpayouts"
import { searchFlights as searchFlightsDuffel } from "@/lib/clients/duffel"
import { searchFlightsSerpApi } from "@/lib/clients/serpapi"
import { searchHotels } from "@/lib/clients/booking"
import { searchPlaces } from "@/lib/clients/geoapify"
import { searchOverpass } from "@/lib/clients/overpass"
import { getExchangeRates } from "@/lib/clients/forex"

export interface FetchAllResult {
  flights: NormalizedFlight[]
  hotels: NormalizedHotel[]
  venues: NormalizedVenue[]
  currencyRates: Record<string, number>
  errors: string[]
}

/**
 * Deduplicate venues from Geoapify and Overpass by proximity (< 100m).
 */
function deduplicateVenues(
  geoapifyVenues: NormalizedVenue[],
  overpassVenues: NormalizedVenue[]
): NormalizedVenue[] {
  const merged = [...geoapifyVenues]

  for (const ov of overpassVenues) {
    const isDuplicate = geoapifyVenues.some((gv) => {
      const latDiff = Math.abs(gv.location.lat - ov.location.lat)
      const lngDiff = Math.abs(gv.location.lng - ov.location.lng)
      // ~100m threshold (very rough: 0.001 deg ≈ 111m)
      return latDiff < 0.001 && lngDiff < 0.001
    })

    if (!isDuplicate) {
      merged.push(ov)
    }
  }

  return merged
}

/**
 * Search flights using SerpApi (Google Flights) as primary.
 * Fallback to Travelpayouts (cached).
 * Fallback to Duffel (test mock).
 */
async function searchFlightsWithFallback(
  req: TripRequest
): Promise<NormalizedFlight[]> {
  // 1. Try SerpApi (Live Google Flights Data)
  const serpFlights = await searchFlightsSerpApi(req)
  if (serpFlights.length > 0) {
    console.log(`[fetch-all] Got ${serpFlights.length} flights from SerpApi`)
    return serpFlights
  }

  // 2. Try Travelpayouts (Cached Data)
  console.log("[fetch-all] SerpApi returned 0 flights, trying Travelpayouts...")
  const tpFlights = await searchFlightsTravelpayouts(req)
  if (tpFlights.length > 0) {
    console.log(`[fetch-all] Got ${tpFlights.length} flights from Travelpayouts`)
    return tpFlights
  }

  // 3. Fallback to Duffel (Mock Data in Test Mode)
  console.log("[fetch-all] Travelpayouts returned 0 flights, trying Duffel...")
  try {
    const duffelFlights = await searchFlightsDuffel(req)
    console.log(`[fetch-all] Got ${duffelFlights.length} flights from Duffel`)
    return duffelFlights
  } catch (error) {
    console.warn("[fetch-all] Duffel fallback failed:", error)
    return []
  }
}

/**
 * Fetch all data sources in parallel using Promise.allSettled.
 * One failing source doesn't kill the entire search.
 */
export async function fetchAll(req: TripRequest): Promise<FetchAllResult> {
  const [flightsResult, hotelsResult, placesResult, overpassResult, forexResult] =
    await Promise.allSettled([
      (async () => {
        const outbound = await searchFlightsWithFallback(req);
        const outboundTagged = outbound.map(f => ({ ...f, isReturn: false }));

        if (req.returnDate) {
          console.log(`[fetch-all] Fetching return flights for ${req.returnDate}`);
          const returnReq = {
            ...req,
            origin: req.destination,
            destination: req.origin,
            departureDate: req.returnDate,
            returnDate: undefined // prevent infinite recursion just in case
          };
          const returns = await searchFlightsWithFallback(returnReq);
          const returnsTagged = returns.map(f => ({ ...f, isReturn: true }));
          return [...outboundTagged, ...returnsTagged];
        }
        return outboundTagged;
      })(),
      searchHotels(req),
      searchPlaces(req),
      searchOverpass(req),
      getExchangeRates(req.totalBudget.currency),
    ])

  // Collect errors from failed sources
  const errors: string[] = []
  const results = [
    { name: "flights", result: flightsResult },
    { name: "hotels", result: hotelsResult },
    { name: "venues (Geoapify)", result: placesResult },
    { name: "venues (Overpass)", result: overpassResult },
    { name: "forex", result: forexResult },
  ]

  for (const { name, result } of results) {
    if (result.status === "rejected") {
      errors.push(`${name}: ${result.reason?.message || "Unknown error"}`)
      console.error(`[fetch-all] ${name} failed:`, result.reason)
    }
  }

  const flights =
    (flightsResult.status === "fulfilled" ? flightsResult.value : []).filter(f => f.price.amount > 0)
  const hotels =
    (hotelsResult.status === "fulfilled" ? hotelsResult.value : []).filter(h => h.totalPrice.amount > 0)
  const geoapifyVenues =
    placesResult.status === "fulfilled" ? placesResult.value : []
  const overpassVenues =
    overpassResult.status === "fulfilled" ? overpassResult.value : []
  const currencyRates =
    forexResult.status === "fulfilled" ? forexResult.value : {}

  // Merge and deduplicate venue results
  const venues = deduplicateVenues(geoapifyVenues, overpassVenues)

  return { flights, hotels, venues, currencyRates, errors }
}
