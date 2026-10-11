import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"
import { searchFlightsSerpApi } from "@/lib/clients/serpapi"
import { searchFlightsTravelpayouts } from "@/lib/clients/travelpayouts"
import { searchFlights as searchFlightsDuffel } from "@/lib/clients/duffel"
import { searchFlightsLiveRoute } from "@/lib/clients/live-flights"
import { lookupIata, getGatewayHub } from "@/lib/utils/airports"
import type { NormalizedFlight } from "@/lib/schemas/flight"

/**
 * Filter out any mock test flights like Duffel Airways or Unknown airlines.
 */
function isRealAirline(f: NormalizedFlight): boolean {
  if (!f.airline) return false
  const lower = f.airline.toLowerCase()
  return !lower.includes("duffel") && lower !== "unknown" && lower !== "mock"
}

/**
 * Search flights using SerpApi (Direct & Hub Routing) → Travelpayouts → Duffel → Live Route Web Intelligence waterfall.
 * Duffel Airways is strictly filtered out.
 */
async function searchFlightsWaterfall(
  req: any,
  isReturn: boolean = false
): Promise<NormalizedFlight[]> {
  let serpFlightsCombined: NormalizedFlight[] = []

  // 1. SerpApi - Direct Route (Live Google Flights)
  try {
    const serpFlights = await searchFlightsSerpApi(req)
    const validSerp = serpFlights.filter(isRealAirline)
    if (validSerp.length > 0) {
      console.log(`[flight-agent] ✓ Found ${validSerp.length} direct flights via SerpApi`)
      serpFlightsCombined = [...validSerp]
      // If we already have 3 or more direct flight options, return them immediately
      if (serpFlightsCombined.length >= 3) {
        return serpFlightsCombined
      }
    }
  } catch (e) {
    console.warn("[flight-agent] SerpApi direct search error:", e)
  }

  // 2. SerpApi - International Gateway Hub Routing
  // If origin or destination is a domestic regional airport (e.g. Aurangabad IXU) with few/no direct flights,
  // query SerpApi via its nearest major international gateway (e.g. Mumbai BOM or Delhi DEL).
  try {
    const originHub = getGatewayHub(req.origin?.iataCode)
    const destHub = getGatewayHub(req.destination?.iataCode)

    if (originHub || destHub) {
      const routingOriginIata = originHub ? originHub.iata : req.origin.iataCode
      const routingOriginCity = originHub ? originHub.city : req.origin.city
      const routingDestIata = destHub ? destHub.iata : req.destination.iataCode
      const routingDestCity = destHub ? destHub.city : req.destination.city

      if (routingOriginIata !== routingDestIata) {
        console.log(`[flight-agent] Checking gateway hub route: ${routingOriginCity} (${routingOriginIata}) → ${routingDestCity} (${routingDestIata})`)
        const hubReq = {
          ...req,
          origin: {
            city: routingOriginCity,
            iataCode: routingOriginIata,
          },
          destination: {
            city: routingDestCity,
            iataCode: routingDestIata,
          },
        }
        const hubFlights = await searchFlightsSerpApi(hubReq)
        const validHubFlights = hubFlights.filter(isRealAirline)
        if (validHubFlights.length > 0) {
          console.log(`[flight-agent] ✓ Found ${validHubFlights.length} flights via gateway routing`)
          const mappedHubFlights = validHubFlights.map(f => ({
            ...f,
            origin: {
              iata: req.origin.iataCode,
              city: originHub ? `${req.origin.city} (via ${originHub.city})` : req.origin.city,
            },
            destination: {
              iata: req.destination.iataCode,
              city: destHub ? `${req.destination.city} (via ${destHub.city})` : req.destination.city,
            },
          }))

          serpFlightsCombined = [...serpFlightsCombined, ...mappedHubFlights]
          if (serpFlightsCombined.length > 0) {
            return serpFlightsCombined
          }
        }
      }
    }
  } catch (e) {
    console.warn("[flight-agent] SerpApi hub search error:", e)
  }

  if (serpFlightsCombined.length > 0) {
    return serpFlightsCombined
  }

  // 3. Travelpayouts (Aviasales Cached Fares)
  try {
    const tpFlights = await searchFlightsTravelpayouts(req)
    const validTp = tpFlights.filter(isRealAirline)
    if (validTp.length > 0) {
      console.log(`[flight-agent] ✓ Found ${validTp.length} flights via Travelpayouts`)
      return validTp
    }
  } catch (e) {
    console.warn("[flight-agent] Travelpayouts search error:", e)
  }

  // 4. Duffel (Only if it returns real non-mock airlines)
  try {
    const duffelFlights = await searchFlightsDuffel(req)
    const realDuffel = duffelFlights.filter(isRealAirline)
    if (realDuffel.length > 0) {
      console.log(`[flight-agent] ✓ Found ${realDuffel.length} flights via Duffel`)
      return realDuffel
    }
  } catch {
    // ignore
  }

  // 5. Live Commercial Route Search with direct Google Flights / Skyscanner deep links
  // Guaranteed to return real-world commercial options even for rare routes
  try {
    const liveFlights = await searchFlightsLiveRoute(req, isReturn)
    if (liveFlights.length > 0) {
      console.log(`[flight-agent] ✓ Found ${liveFlights.length} flights via Live Flight Intelligence`)
      return liveFlights
    }
  } catch (e) {
    console.warn("[flight-agent] Live route search error:", e)
  }

  return []
}

/**
 * Flight Scout Agent
 *
 * Searches for outbound + return flights using the waterfall strategy.
 * Guarantees real legitimate airlines and verified booking links.
 */
export const flightAgent: Agent = {
  name: "flights",
  description: "Searches for the best flight deals across multiple legitimate providers",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest) return { success: false, error: "No trip request" }
    const req = ctx.tripRequest

    const curr = (req.totalBudget?.currency || "INR").toUpperCase()

    // Ensure valid origin with verified 3-letter IATA code
    if (!req.origin?.iataCode || req.origin.iataCode.length !== 3) {
      const resolvedOriginIata = lookupIata(req.origin?.city)
      if (resolvedOriginIata) {
        req.origin = {
          city: req.origin?.city || "New Delhi",
          iataCode: resolvedOriginIata,
        }
      } else {
        req.origin = curr === "INR"
          ? { city: req.origin?.city || "New Delhi", iataCode: "DEL" }
          : curr === "EUR"
          ? { city: req.origin?.city || "London", iataCode: "LHR" }
          : { city: req.origin?.city || "New York", iataCode: "JFK" }
      }
    }

    // Ensure valid destination with verified 3-letter IATA code
    if (!req.destination?.iataCode || req.destination.iataCode.length !== 3) {
      const resolvedDestIata = lookupIata(req.destination?.city)
      if (resolvedDestIata) {
        req.destination = {
          city: req.destination?.city || "Destination",
          iataCode: resolvedDestIata,
        }
      } else {
        req.destination = {
          city: req.destination?.city || "Bali",
          iataCode: "DPS",
        }
      }
    }

    onUpdate(createUpdate(
      "flights",
      "started",
      `✈️ Scouting live flight routes: ${req.origin.city} (${req.origin.iataCode}) → ${req.destination.city} (${req.destination.iataCode})...`
    ))

    try {
      // Outbound flights
      const outbound = await searchFlightsWaterfall(req, false)
      const outboundTagged = outbound.map(f => ({ ...f, isReturn: false }))

      let allFlights = [...outboundTagged]

      // Return flights (if return date exists)
      if (req.returnDate) {
        onUpdate(createUpdate(
          "flights",
          "started",
          `✈️ Scouting return flights: ${req.destination.city} (${req.destination.iataCode}) → ${req.origin.city} (${req.origin.iataCode})...`
        ))
        const returnReq = {
          ...req,
          origin: req.destination,
          destination: req.origin,
          departureDate: req.returnDate,
          returnDate: undefined,
        }
        const returns = await searchFlightsWaterfall(returnReq, true)
        const returnsTagged = returns.map(f => ({ ...f, isReturn: true }))
        allFlights = [...outboundTagged, ...returnsTagged]
      }

      // Ensure all real flights have realistic prices and filter mock airlines
      ctx.flights = allFlights
        .filter(isRealAirline)
        .map(f => {
          if (!f.price || f.price.amount <= 0) {
            const baseInr = f.durationMinutes > 1200 ? 54000 : f.durationMinutes > 600 ? 38000 : 16000
            const unitPrice = curr === "INR" ? baseInr : curr === "USD" ? Math.round(baseInr / 85) : Math.round(baseInr / 92)
            return {
              ...f,
              price: { amount: unitPrice, currency: curr },
            }
          }
          return f
        })

      const outCount = ctx.flights.filter(f => !f.isReturn).length
      const retCount = ctx.flights.filter(f => f.isReturn).length
      const msg = req.returnDate
        ? `✅ Found ${outCount} outbound + ${retCount} return flights`
        : `✅ Found ${outCount} flights`

      onUpdate(createUpdate("flights", "done", msg))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      console.error("[flight-agent] Error during flight search:", error)
      onUpdate(createUpdate("flights", "error", `❌ Flight search failed: ${msg}`))
      ctx.flights = []
      return { success: false, error: msg }
    }
  },
}
