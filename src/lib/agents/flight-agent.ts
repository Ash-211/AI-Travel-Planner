import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"
import { searchFlightsSerpApi } from "@/lib/clients/serpapi"
import { searchFlightsTravelpayouts } from "@/lib/clients/travelpayouts"
import { searchFlights as searchFlightsDuffel } from "@/lib/clients/duffel"
import type { NormalizedFlight } from "@/lib/schemas/flight"

/**
 * Search flights using SerpApi → Travelpayouts → Duffel waterfall.
 */
async function searchFlightsWaterfall(
  req: any
): Promise<NormalizedFlight[]> {
  // 1. SerpApi (Live Google Flights)
  const serpFlights = await searchFlightsSerpApi(req)
  if (serpFlights.length > 0) return serpFlights

  // 2. Travelpayouts (Cached)
  const tpFlights = await searchFlightsTravelpayouts(req)
  if (tpFlights.length > 0) return tpFlights

  // 3. Duffel (Test mock)
  try {
    return await searchFlightsDuffel(req)
  } catch {
    return []
  }
}

/**
 * Flight Scout Agent
 *
 * Searches for outbound + return flights using the waterfall strategy.
 * Filters out zero-priced results.
 */
export const flightAgent: Agent = {
  name: "flights",
  description: "Searches for the best flight deals across multiple providers",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest) return { success: false, error: "No trip request" }
    const req = ctx.tripRequest

    onUpdate(createUpdate("flights", "started", `✈️ Searching flights from ${req.origin.city} to ${req.destination.city}...`))

    try {
      // Outbound flights
      const outbound = await searchFlightsWaterfall(req)
      const outboundTagged = outbound.map(f => ({ ...f, isReturn: false }))

      let allFlights = [...outboundTagged]

      // Return flights (if return date exists)
      if (req.returnDate) {
        onUpdate(createUpdate("flights", "started", `✈️ Also searching return flights for ${req.returnDate}...`))
        const returnReq = {
          ...req,
          origin: req.destination,
          destination: req.origin,
          departureDate: req.returnDate,
          returnDate: undefined,
        }
        const returns = await searchFlightsWaterfall(returnReq)
        const returnsTagged = returns.map(f => ({ ...f, isReturn: true }))
        allFlights = [...outboundTagged, ...returnsTagged]
      }

      // Filter zero-priced flights
      ctx.flights = allFlights.filter(f => f.price.amount > 0)

      const outCount = ctx.flights.filter(f => !f.isReturn).length
      const retCount = ctx.flights.filter(f => f.isReturn).length
      const msg = req.returnDate
        ? `✅ Found ${outCount} outbound + ${retCount} return flights`
        : `✅ Found ${outCount} flights`

      onUpdate(createUpdate("flights", "done", msg))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("flights", "error", `❌ Flight search failed: ${msg}`))
      ctx.flights = []
      return { success: false, error: msg }
    }
  },
}
