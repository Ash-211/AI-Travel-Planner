import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedFlight } from "@/lib/schemas/flight"

function getToken() { return process.env.TRAVELPAYOUTS_API_TOKEN }
function getMarker() { return process.env.TRAVELPAYOUTS_MARKER }
const PRICES_URL = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates"

/**
 * IATA code for common Indian airports — used for airline name lookup.
 */
const AIRLINE_NAMES: Record<string, string> = {
  "6E": "IndiGo",
  AI: "Air India",
  SG: "SpiceJet",
  UK: "Vistara",
  QP: "Akasa Air",
  I5: "AirAsia India",
  G8: "Go First",
  IX: "Air India Express",
  S5: "Star Air",
  "2T": "TruJet",
  EK: "Emirates",
  QR: "Qatar Airways",
  SQ: "Singapore Airlines",
  LH: "Lufthansa",
  BA: "British Airways",
  AA: "American Airlines",
  DL: "Delta",
  UA: "United Airlines",
  TK: "Turkish Airlines",
  EY: "Etihad Airways",
}

/**
 * Search flights using Travelpayouts Aviasales Prices API.
 * Returns cached/aggregated price data — covers Indian domestic + international routes.
 * Free tier, no payment needed.
 *
 * Endpoint: /aviasales/v3/prices_for_dates
 * Docs: https://support.travelpayouts.com/hc/en-us/articles/203956163
 */
export async function searchFlightsTravelpayouts(
  req: TripRequest
): Promise<NormalizedFlight[]> {
  const token = getToken()
  if (!token) {
    console.warn(
      "[travelpayouts] No TRAVELPAYOUTS_API_TOKEN — skipping flight search"
    )
    return []
  }

  const originIata = req.origin.iataCode
  const destIata = req.destination.iataCode

  if (!originIata || !destIata) {
    console.warn(
      "[travelpayouts] Missing IATA codes — cannot search flights"
    )
    return []
  }

  try {
    const url = new URL(PRICES_URL)
    url.searchParams.set("origin", originIata)
    url.searchParams.set("destination", destIata)
    url.searchParams.set("departure_at", req.departureDate)
    // Only include return_at if within Travelpayouts' supported 1-28 day limit
    if (req.returnDate && req.departureDate) {
      const depTime = new Date(req.departureDate).getTime()
      const retTime = new Date(req.returnDate).getTime()
      const diffDays = Math.round((retTime - depTime) / (1000 * 60 * 60 * 24))
      if (diffDays > 0 && diffDays <= 28) {
        url.searchParams.set("return_at", req.returnDate)
      }
    }
    url.searchParams.set("sorting", "price")
    url.searchParams.set("direct", "false") // include connecting flights
    url.searchParams.set("limit", "30")
    url.searchParams.set("currency", req.totalBudget.currency.toLowerCase())
    url.searchParams.set("token", token)

    console.log(
      `[travelpayouts] Searching flights: ${originIata} → ${destIata} on ${req.departureDate}`
    )

    const response = await fetch(url.toString())

    if (!response.ok) {
      const errBody = await response.text()
      console.error(
        `[travelpayouts] API error ${response.status}: ${errBody}`
      )
      return []
    }

    const data = await response.json()

    if (!data.success || !Array.isArray(data.data)) {
      console.warn("[travelpayouts] No flight data returned")
      return []
    }

    console.log(
      `[travelpayouts] Found ${data.data.length} flight offers`
    )

    const passengersCount = req.roomConfig 
      ? (req.roomConfig.adults + req.roomConfig.children)
      : (req.groupSize || 1);

    return data.data.slice(0, 20).map(
      (ticket: Record<string, unknown>): NormalizedFlight => {
        const airlineCode = (ticket.airline as string) || "??"
        const airlineName =
          AIRLINE_NAMES[airlineCode] || airlineCode

        const transfers = (ticket.transfers as number) || 0
        const durationMinutes = (ticket.duration as number) || (ticket.duration_to as number) || 0

        // Build Aviasales deep-link with affiliate marker
        const deepLink = buildSearchUrl(
          originIata,
          destIata,
          req.departureDate,
          req.returnDate,
          req.groupSize
        )

        return {
          provider: "travelpayouts",
          offerId: `tp-${originIata}${destIata}-${ticket.departure_at || req.departureDate}-${airlineCode}`,
          airline: airlineName,
          airlineLogoUrl: `https://pics.avs.io/200/200/${airlineCode}.png`,
          origin: {
            iata: originIata,
            city: req.origin.city,
          },
          destination: {
            iata: destIata,
            city: req.destination.city,
          },
          departureAt: (ticket.departure_at as string) || req.departureDate,
          arrivalAt: (ticket.return_at as string) || "",
          durationMinutes,
          stops: transfers,
          cabinClass: "economy",
          price: {
            amount: ((ticket.price as number) || 0) * passengersCount,
            currency: req.totalBudget.currency,
          },
          deepLink,
        }
      }
    )
  } catch (error) {
    console.error("[travelpayouts] Flight search failed:", error)
    return []
  }
}

/**
 * Build an Aviasales search URL with affiliate marker.
 */
function buildSearchUrl(
  originIata: string,
  destIata: string,
  departureDate: string,
  returnDate?: string,
  passengers: number = 1
): string {
  const depDate = new Date(departureDate)
  const depStr = `${String(depDate.getDate()).padStart(2, "0")}${String(depDate.getMonth() + 1).padStart(2, "0")}`

  let searchPath = `${originIata}${depStr}${destIata}`

  if (returnDate) {
    const retDate = new Date(returnDate)
    const retStr = `${String(retDate.getDate()).padStart(2, "0")}${String(retDate.getMonth() + 1).padStart(2, "0")}`
    searchPath += retStr
  }

  searchPath += String(passengers)

  const marker = getMarker()
  const baseUrl = `https://www.aviasales.com/search/${searchPath}`
  return marker ? `${baseUrl}?marker=${marker}` : baseUrl
}

/**
 * Generate affiliate deep-links for a batch of URLs.
 * Uses the Travelpayouts Partner Links API.
 */
export async function generateDeepLinks(
  urls: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  const marker = getMarker()
  const token = getToken()

  if (!marker || !token) {
    console.warn(
      "[travelpayouts] No TRAVELPAYOUTS_MARKER or TOKEN — skipping deep-links"
    )
    return result
  }

  if (urls.length === 0) return result

  try {
    const response = await fetch(
      "https://api.travelpayouts.com/links/v1/create",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify({
          marker: parseInt(marker, 10),
          trs: parseInt(marker, 10),
          shorten: true,
          links: urls.map((url, i) => ({
            url,
            sub_id: `search_${i}`,
          })),
        }),
      }
    )

    if (!response.ok) {
      console.error(
        `[travelpayouts] Deep-link generation failed: ${response.status}`
      )
      return result
    }

    const data = await response.json()

    if (Array.isArray(data)) {
      data.forEach(
        (item: {
          url?: string
          short_url?: string
          original_url?: string
        }) => {
          if (item.original_url && (item.short_url || item.url)) {
            result.set(
              item.original_url,
              item.short_url || item.url || ""
            )
          }
        }
      )
    }

    return result
  } catch (error) {
    console.error("[travelpayouts] Deep-link generation failed:", error)
    return result
  }
}
