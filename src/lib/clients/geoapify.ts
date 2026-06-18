import type { TripRequest, DietaryConstraintType } from "@/lib/schemas/trip-request"
import type { NormalizedVenue } from "@/lib/schemas/venue"

const GEOAPIFY_KEY = process.env.GEOAPIFY_API_KEY
const BASE_URL = "https://api.geoapify.com/v2/places"
const GEOCODE_URL = "https://api.geoapify.com/v1/geocode/search"

/**
 * Geocode a city name → lat/lng for Geoapify places search.
 * Uses origin city as context to disambiguate (e.g., "Goa" near "Delhi" = India).
 */
async function geocodeCity(
  cityName: string,
  contextCity?: string
): Promise<{ lat: number; lng: number } | null> {
  if (!GEOAPIFY_KEY) return null

  try {
    const url = new URL(GEOCODE_URL)
    // Add country context for better disambiguation
    const searchText = contextCity
      ? `${cityName}, India` // If there's a context city, assume same country
      : cityName
    url.searchParams.set("text", searchText)
    url.searchParams.set("type", "city")
    url.searchParams.set("limit", "1")
    url.searchParams.set("apiKey", GEOAPIFY_KEY)

    const response = await fetch(url.toString())
    if (!response.ok) return null

    const data = await response.json()
    const feature = data.features?.[0]
    if (!feature) return null

    const [lng, lat] = feature.geometry.coordinates
    console.log(
      `[geoapify] Geocoded "${cityName}" → ${feature.properties?.formatted} (${lat}, ${lng})`
    )
    return { lat, lng }
  } catch (error) {
    console.error("[geoapify] Geocode failed:", error)
    return null
  }
}

/**
 * Map dietary constraints to Geoapify conditions.
 */
function mapDietaryToConditions(
  constraints: DietaryConstraintType[]
): string[] {
  const conditionMap: Record<string, string> = {
    vegetarian: "vegetarian",
    vegan: "vegan",
    halal: "halal",
    kosher: "kosher",
    "gluten-free": "gluten_free",
  }

  return constraints
    .filter((c) => c !== "none" && conditionMap[c])
    .map((c) => conditionMap[c])
}

/**
 * Search venues using Geoapify Places API with dietary filters.
 */
export async function searchPlaces(
  req: TripRequest
): Promise<NormalizedVenue[]> {
  if (!GEOAPIFY_KEY) {
    console.warn("[geoapify] No GEOAPIFY_API_KEY — returning empty results")
    return []
  }

  try {
    // Step 1: Geocode destination with origin city as context
    const coords = await geocodeCity(req.destination.city, req.origin.city)
    if (!coords) {
      console.warn("[geoapify] Could not geocode:", req.destination.city)
      return []
    }

    // Step 2: Search for restaurants/cafes
    const url = new URL(BASE_URL)
    url.searchParams.set(
      "categories",
      "catering.restaurant,catering.cafe,catering.fast_food"
    )

    // NOTE: Dietary conditions filter removed — too few venues in most regions
    // have these tags in Geoapify's data. We fetch all restaurants and show
    // dietary info where available from the venue's own tags.

    url.searchParams.set(
      "filter",
      `circle:${coords.lng},${coords.lat},10000`
    ) // 10km radius for better coverage
    url.searchParams.set("bias", `proximity:${coords.lng},${coords.lat}`)
    url.searchParams.set("limit", "20")
    url.searchParams.set("apiKey", GEOAPIFY_KEY)

    const response = await fetch(url.toString())
    if (!response.ok) {
      console.error(`[geoapify] Places search failed: ${response.status}`)
      return []
    }

    const data = await response.json()
    const features = data.features || []

    return features.map(
      (feature: Record<string, unknown>): NormalizedVenue => {
        const props = feature.properties as Record<string, unknown>
        const [lng, lat] = (feature.geometry as Record<string, number[]>)
          .coordinates

        // Extract dietary info from Geoapify's catering conditions
        const catering = (props.catering as Record<string, unknown>) || {}

        return {
          source: "geoapify",
          placeId: (props.place_id as string) || "",
          name: (props.name as string) || "Unknown Venue",
          location: { lat, lng },
          types: ((props.categories as string[]) || []).map((c: string) =>
            c.replace("catering.", "")
          ),
          dietary: {
            vegetarian: (catering.vegetarian as boolean) ?? null,
            vegan: (catering.vegan as boolean) ?? null,
            halal: (catering.halal as boolean) ?? null,
          },
          rating: null, // Geoapify doesn't provide rating
          priceLevel: null,
          openingHours: (props.opening_hours as string[]) || null,
          address: (props.formatted as string) || null,
          deepLink: props.website
            ? (props.website as string)
            : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
        }
      }
    )
  } catch (error) {
    console.error("[geoapify] Places search failed:", error)
    return []
  }
}
