import type { TripRequest, DietaryConstraintType } from "@/lib/schemas/trip-request"
import type { NormalizedVenue } from "@/lib/schemas/venue"

const OVERPASS_URL = "https://overpass-api.de/api/interpreter"

/**
 * Common IATA airport codes → ISO 3166-1 alpha-2 country codes.
 * Used to tell Nominatim which country to search in,
 * so "Tokyo" resolves to Japan (not a village in India).
 */
const IATA_TO_COUNTRY: Record<string, string> = {
  // India
  DEL: "in", BOM: "in", BLR: "in", CCU: "in", MAA: "in",
  HYD: "in", GOI: "in", GOX: "in", COK: "in", AMD: "in",
  JAI: "in", PNQ: "in", GAU: "in", IXB: "in", IXC: "in",
  // Japan
  NRT: "jp", HND: "jp", KIX: "jp", ITM: "jp", FUK: "jp",
  // Southeast Asia
  SIN: "sg", BKK: "th", DMK: "th", KUL: "my", CGK: "id",
  MNL: "ph", HAN: "vn", SGN: "vn",
  // Middle East
  DXB: "ae", AUH: "ae", DOH: "qa", RUH: "sa", JED: "sa",
  // Europe
  LHR: "gb", LGW: "gb", CDG: "fr", ORY: "fr", FCO: "it",
  AMS: "nl", FRA: "de", MUC: "de", MAD: "es", BCN: "es",
  IST: "tr", ZRH: "ch", VIE: "at",
  // Americas
  JFK: "us", LAX: "us", ORD: "us", SFO: "us", MIA: "us",
  ATL: "us", YYZ: "ca", YVR: "ca", GRU: "br", MEX: "mx",
  // Oceania & Africa
  SYD: "au", MEL: "au", AKL: "nz", JNB: "za", CAI: "eg",
  NBO: "ke",
}

/**
 * Get a rough bounding box for a city using Nominatim (free geocoding).
 * Uses IATA code to determine the correct country so we never
 * confuse Tokyo, Japan with Takyo, India.
 */
async function getCityBBox(
  cityName: string,
  iataCode?: string
): Promise<{ south: number; west: number; north: number; east: number } | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search")

    // Use IATA code to find the correct country
    const countryCode = iataCode ? IATA_TO_COUNTRY[iataCode.toUpperCase()] : undefined

    url.searchParams.set("q", cityName)
    url.searchParams.set("format", "json")
    url.searchParams.set("limit", "1")
    // Only return city-level results (never villages or hamlets)
    url.searchParams.set("featuretype", "city")

    // If we know the country from the IATA code, restrict the search
    if (countryCode) {
      url.searchParams.set("countrycodes", countryCode)
      console.log(`[overpass] Using IATA ${iataCode} → country "${countryCode}" for geocoding`)
    }

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "AiTravelPlanner/1.0",
      },
    })

    if (!response.ok) return null

    const data = await response.json()
    if (!Array.isArray(data) || data.length === 0) return null

    const result = data[0]
    const bbox = result.boundingbox // [south, north, west, east] as strings

    // Clamp bbox to max ~0.2 deg (~20km) to avoid overly broad state-level queries
    const lat = parseFloat(result.lat)
    const lon = parseFloat(result.lon)
    const halfSize = 0.1 // ~11km in each direction

    console.log(`[overpass] Geocoded "${cityName}" → ${result.display_name} (${lat}, ${lon})`)

    return {
      south: Math.max(parseFloat(bbox[0]), lat - halfSize),
      north: Math.min(parseFloat(bbox[1]), lat + halfSize),
      west: Math.max(parseFloat(bbox[2]), lon - halfSize),
      east: Math.min(parseFloat(bbox[3]), lon + halfSize),
    }
  } catch (error) {
    console.error("[overpass] Geocode failed:", error)
    return null
  }
}

/**
 * Build Overpass QL query for dietary-tagged restaurants.
 */
function buildOverpassQuery(
  bbox: { south: number; west: number; north: number; east: number },
  dietaryConstraints: DietaryConstraintType[]
): string {
  const bboxStr = `${bbox.south},${bbox.west},${bbox.north},${bbox.east}`

  // Build diet filter lines
  const dietFilters = dietaryConstraints
    .filter((d) => d !== "none")
    .map((d) => {
      const tag = d === "gluten-free" ? "gluten_free" : d
      return `  nwr["amenity"="restaurant"]["diet:${tag}"~"yes|only"](${bboxStr});`
    })

  // If no dietary constraints, just get all restaurants
  if (dietFilters.length === 0) {
    return `[out:json][timeout:15];
(
  node["amenity"="restaurant"](${bboxStr});
  way["amenity"="restaurant"](${bboxStr});
);
out center 20;`
  }

  return `[out:json][timeout:15];
(
${dietFilters.join("\n")}
);
out center 20;`
}

/**
 * Search OpenStreetMap for dietary-tagged venues via Overpass API.
 * This supplements Geoapify with community-driven diet:* tags.
 */
export async function searchOverpass(
  req: TripRequest
): Promise<NormalizedVenue[]> {
  try {
    const bbox = await getCityBBox(req.destination.city, req.destination.iataCode)
    if (!bbox) {
      console.warn("[overpass] Could not get bbox for:", req.destination.city)
      return []
    }

    const query = buildOverpassQuery(bbox, req.dietaryConstraints)

    const response = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
    })

    if (!response.ok) {
      console.error(`[overpass] Query failed: ${response.status}`)
      return []
    }

    const data = await response.json()
    const elements = data.elements || []

    return elements
      .filter(
        (el: Record<string, unknown>) =>
          el.tags && (el.tags as Record<string, string>).name
      )
      .slice(0, 20)
      .map((el: Record<string, unknown>): NormalizedVenue => {
        const tags = el.tags as Record<string, string>
        const lat = (el.lat as number) || (el.center as Record<string, number>)?.lat || 0
        const lng = (el.lon as number) || (el.center as Record<string, number>)?.lon || 0

        return {
          source: "overpass",
          placeId: `osm-${el.type}-${el.id}`,
          name: tags.name || "Unknown",
          location: { lat, lng },
          types: [tags.amenity || "restaurant", tags.cuisine || ""].filter(Boolean),
          dietary: {
            vegetarian: tags["diet:vegetarian"] === "yes" || tags["diet:vegetarian"] === "only" || null,
            vegan: tags["diet:vegan"] === "yes" || tags["diet:vegan"] === "only" || null,
            halal: tags["diet:halal"] === "yes" || tags["diet:halal"] === "only" || null,
          },
          rating: null,
          priceLevel: null,
          openingHours: tags.opening_hours ? [tags.opening_hours] : null,
          address: [tags["addr:street"], tags["addr:city"]].filter(Boolean).join(", ") || null,
          deepLink: tags.website || `https://www.openstreetmap.org/${el.type}/${el.id}`,
        }
      })
  } catch (error) {
    console.error("[overpass] Search failed:", error)
    return []
  }
}
