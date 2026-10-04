import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"
import { searchHotels } from "@/lib/clients/booking"

/**
 * Hotel Scout Agent
 *
 * Searches for hotels via the Booking.com RapidAPI integration.
 * Filters out zero-priced results.
 */
export const hotelAgent: Agent = {
  name: "hotels",
  description: "Searches for the best hotel deals near the destination",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest) return { success: false, error: "No trip request" }
    const req = ctx.tripRequest

    onUpdate(createUpdate("hotels", "started", `🏨 Searching hotels in ${req.destination.city}...`))

    try {
      const hotels = await searchHotels(req)
      ctx.hotels = hotels.filter(h => h.totalPrice.amount > 0)

      onUpdate(createUpdate("hotels", "done", `✅ Found ${ctx.hotels.length} hotels`))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("hotels", "error", `❌ Hotel search failed: ${msg}`))
      ctx.hotels = []
      return { success: false, error: msg }
    }
  },
}
