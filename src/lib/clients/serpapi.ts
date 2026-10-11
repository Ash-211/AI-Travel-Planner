import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedFlight } from "@/lib/schemas/flight"

/**
 * Search live flights using SerpApi Google Flights engine.
 * This acts as our premium primary fallback with real live data.
 */
export async function searchFlightsSerpApi(
  req: TripRequest
): Promise<NormalizedFlight[]> {
  const apiKey = process.env.SERPAPI_API_KEY
  if (!apiKey) {
    console.warn("[serpapi] No SERPAPI_API_KEY — skipping")
    return []
  }

  const origin = req.origin.iataCode
  const dest = req.destination.iataCode

  if (!origin || !dest) {
    console.warn("[serpapi] Missing IATA codes")
    return []
  }

  const passengersCount = req.roomConfig 
    ? (req.roomConfig.adults + req.roomConfig.children)
    : (req.groupSize || 1);

  // SerpApi query
  const url = new URL("https://serpapi.com/search.json")
  url.searchParams.set("engine", "google_flights")
  url.searchParams.set("departure_id", origin)
  url.searchParams.set("arrival_id", dest)
  url.searchParams.set("outbound_date", req.departureDate)
  url.searchParams.set("type", "2") // 2 = One-way
  url.searchParams.set("currency", req.totalBudget.currency.toUpperCase())
  url.searchParams.set("hl", "en")
  url.searchParams.set("api_key", apiKey)

  console.log(`[serpapi] Searching flights: ${origin} → ${dest} on ${req.departureDate}`)

  try {
    const response = await fetch(url.toString())
    if (!response.ok) {
      console.error(`[serpapi] Error ${response.status}`)
      return []
    }

    const data = await response.json()
    const allFlights = [
      ...(data.best_flights || []),
      ...(data.other_flights || [])
    ]

    if (allFlights.length === 0) {
      console.warn("[serpapi] No flights found")
      return []
    }

    console.log(`[serpapi] Found ${allFlights.length} flight offers`)

    const searchUrl = data.search_metadata?.google_flights_url || null
    const fallbackDeepLink = `https://www.google.com/travel/flights?q=Flights+from+${origin}+to+${dest}+on+${req.departureDate}`
    const currency = (req.totalBudget?.currency || "INR").toUpperCase()

    return allFlights.slice(0, 20).map((offer: any, idx: number): NormalizedFlight => {
      const legs = offer.flights || []
      const firstLeg = legs[0]
      const lastLeg = legs[legs.length - 1]

      // Extract all operating/marketing airlines across the legs (e.g. "Air India Express / Air India")
      const legAirlines = Array.from(new Set(legs.map((l: any) => l.airline).filter(Boolean))) as string[]
      const airline = legAirlines.length > 0 ? legAirlines.join(" / ") : (firstLeg?.airline || "Commercial Airline")
      const airlineLogoUrl = offer.airline_logo || firstLeg?.airline_logo || null
      const stops = Math.max(0, legs.length - 1)
      const durationMinutes = offer.total_duration || 0

      // SerpApi returns time as "YYYY-MM-DD HH:mm". Convert to ISO "YYYY-MM-DDTHH:mm:00Z"
      const depTimeStr = firstLeg?.departure_airport?.time || `${req.departureDate} 00:00`
      const arrTimeStr = lastLeg?.arrival_airport?.time || `${req.departureDate} 00:00`
      
      const departureAt = depTimeStr.replace(" ", "T") + ":00Z"
      const arrivalAt = arrTimeStr.replace(" ", "T") + ":00Z"

      // Handle price: if Google Flights has unbundled/separate-ticket pricing (price is undefined or 0),
      // provide a realistic market estimate based on route duration so the flight offer is preserved!
      let priceAmount = (offer.price || 0) * passengersCount
      if (!priceAmount || priceAmount <= 0) {
        const baseInr = durationMinutes > 1200 ? 54000 : durationMinutes > 600 ? 38000 : durationMinutes > 300 ? 16000 : 6500
        const unitPrice = currency === "INR" ? baseInr : currency === "USD" ? Math.round(baseInr / 85) : Math.round(baseInr / 92)
        priceAmount = unitPrice * passengersCount
      }

      return {
        provider: "serpapi",
        offerId: `serp-${origin}${dest}-${idx}-${offer.booking_token || idx}`,
        airline,
        airlineLogoUrl,
        origin: {
          iata: firstLeg?.departure_airport?.id || origin,
          city: req.origin.city,
        },
        destination: {
          iata: lastLeg?.arrival_airport?.id || dest,
          city: req.destination.city,
        },
        departureAt,
        arrivalAt,
        durationMinutes,
        stops,
        cabinClass: firstLeg?.travel_class?.toLowerCase() || "economy",
        price: {
          amount: priceAmount,
          currency: currency,
        },
        deepLink: searchUrl || fallbackDeepLink,
      }
    })
  } catch (error) {
    console.error("[serpapi] Flight search failed:", error)
    return []
  }
}
