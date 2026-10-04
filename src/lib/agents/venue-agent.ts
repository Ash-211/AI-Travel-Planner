import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"
import { searchPlaces } from "@/lib/clients/geoapify"
import { searchOverpass } from "@/lib/clients/overpass"
import type { NormalizedVenue } from "@/lib/schemas/venue"

/**
 * Deduplicate venues from Geoapify and Overpass by proximity (<100m).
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
      return latDiff < 0.001 && lngDiff < 0.001
    })
    if (!isDuplicate) merged.push(ov)
  }
  return merged
}

/**
 * Venue & Activity Agent
 *
 * Fetches venues from Geoapify + Overpass, deduplicates them,
 * and prepares activity data for the Itinerary Planner.
 */
export const venueAgent: Agent = {
  name: "venues",
  description: "Discovers restaurants, attractions, and activities at the destination",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest) return { success: false, error: "No trip request" }
    const req = ctx.tripRequest

    onUpdate(createUpdate("venues", "started", `🗺️ Discovering things to do in ${req.destination.city}...`))

    try {
      const [geoapifyResult, overpassResult] = await Promise.allSettled([
        searchPlaces(req),
        searchOverpass(req),
      ])

      const geoapifyVenues = geoapifyResult.status === "fulfilled" ? geoapifyResult.value : []
      const overpassVenues = overpassResult.status === "fulfilled" ? overpassResult.value : []

      ctx.venues = deduplicateVenues(geoapifyVenues, overpassVenues)

      const categories = new Set(ctx.venues.map(v => v.types[0] || 'place'))
      const catList = Array.from(categories).slice(0, 3).join(", ")

      onUpdate(createUpdate("venues", "done", `✅ Found ${ctx.venues.length} places (${catList})`))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("venues", "error", `❌ Venue search failed: ${msg}`))
      ctx.venues = []
      return { success: false, error: msg }
    }
  },
}
