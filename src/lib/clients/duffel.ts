import { Duffel } from "@duffel/api"
import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedFlight } from "@/lib/schemas/flight"

const token = process.env.DUFFEL_ACCESS_TOKEN

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let duffelClient: any = null

function getClient() {
  if (!token) {
    throw new Error("[duffel] DUFFEL_ACCESS_TOKEN not set")
  }
  if (!duffelClient) {
    duffelClient = new Duffel({ token })
  }
  return duffelClient
}

/**
 * Build passenger list from group size and room config.
 */
function buildPassengers(req: TripRequest) {
  const adults = req.roomConfig?.adults ?? req.groupSize
  const children = req.roomConfig?.children ?? 0
  const passengers: Array<{ type: "adult" } | { age: number }> = []

  for (let i = 0; i < adults; i++) {
    passengers.push({ type: "adult" })
  }
  for (let i = 0; i < children; i++) {
    passengers.push({ age: 10 }) // default child age
  }

  return passengers
}

/**
 * Calculate duration in minutes between two ISO datetime strings.
 */
function calcDuration(departure: string, arrival: string): number {
  const diff = new Date(arrival).getTime() - new Date(departure).getTime()
  return Math.round(diff / 60000)
}

/**
 * Search flights via Duffel and normalize results.
 */
export async function searchFlights(
  req: TripRequest
): Promise<NormalizedFlight[]> {
  if (!token) {
    console.warn("[duffel] No DUFFEL_ACCESS_TOKEN — returning empty results")
    return []
  }

  const duffel = getClient()

  // Build slices (outbound + optional return)
  const slices: Array<{
    origin: string
    destination: string
    departure_date: string
  }> = [
    {
      origin: req.origin.iataCode || req.origin.city,
      destination: req.destination.iataCode || req.destination.city,
      departure_date: req.departureDate,
    },
  ]

  if (req.returnDate) {
    slices.push({
      origin: req.destination.iataCode || req.destination.city,
      destination: req.origin.iataCode || req.origin.city,
      departure_date: req.returnDate,
    })
  }

  try {
    const offerRequest = await duffel.offerRequests.create({
      slices,
      passengers: buildPassengers(req),
      cabin_class: "economy",
      return_offers: true,
      max_connections: 1,
    })

    const offers = offerRequest.data.offers || []

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return offers.slice(0, 20).map((offer: any): NormalizedFlight => {
      const firstSlice = offer.slices[0]
      const firstSegment = firstSlice.segments[0]
      const lastSegment = firstSlice.segments[firstSlice.segments.length - 1]

      return {
        provider: "duffel",
        offerId: offer.id,
        airline: firstSegment.operating_carrier?.name || firstSegment.marketing_carrier?.name || "Unknown",
        airlineLogoUrl: firstSegment.operating_carrier?.logo_symbol_url || null,
        origin: {
          iata: firstSegment.origin.iata_code || "",
          city: firstSegment.origin.city_name || undefined,
          airport: firstSegment.origin.name || undefined,
        },
        destination: {
          iata: lastSegment.destination.iata_code || "",
          city: lastSegment.destination.city_name || undefined,
          airport: lastSegment.destination.name || undefined,
        },
        departureAt: firstSegment.departing_at,
        arrivalAt: lastSegment.arriving_at,
        durationMinutes: calcDuration(
          firstSegment.departing_at,
          lastSegment.arriving_at
        ),
        stops: firstSlice.segments.length - 1,
        cabinClass: firstSegment.passengers?.[0]?.cabin_class || "economy",
        price: {
          amount: parseFloat(offer.total_amount),
          currency: offer.total_currency,
        },
        deepLink: null, // filled later by travelpayouts
      }
    })
  } catch (error) {
    console.error("[duffel] Flight search failed:", error)
    return []
  }
}
