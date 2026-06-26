import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedHotel } from "@/lib/schemas/hotel"

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY
const RAPIDAPI_HOST = "booking-com.p.rapidapi.com"

/**
 * Step 1: Get the dest_id for a city name from Booking.com via RapidAPI.
 */
async function getDestinationId(
  cityName: string
): Promise<{ destId: string; destType: string } | null> {
  if (!RAPIDAPI_KEY) return null

  try {
    const url = new URL(
      `https://${RAPIDAPI_HOST}/v1/hotels/locations`
    )
    url.searchParams.set("name", cityName)
    url.searchParams.set("locale", "en-us")

    const response = await fetch(url.toString(), {
      headers: {
        "x-rapidapi-key": RAPIDAPI_KEY,
        "x-rapidapi-host": RAPIDAPI_HOST,
      },
    })

    if (!response.ok) {
      console.error(`[booking] Location search failed: ${response.status}`)
      return null
    }

    const data = await response.json()
    if (!Array.isArray(data) || data.length === 0) return null

    // Pick the first city-type result, or fallback to first result
    const cityResult =
      data.find((d: Record<string, string>) => d.dest_type === "city") || data[0]
    return {
      destId: cityResult.dest_id,
      destType: cityResult.dest_type || "city",
    }
  } catch (error) {
    console.error("[booking] Location lookup failed:", error)
    return null
  }
}

/**
 * Step 2: Search hotels by dest_id + dates.
 */
export async function searchHotels(
  req: TripRequest
): Promise<NormalizedHotel[]> {
  if (!RAPIDAPI_KEY) {
    console.warn("[booking] No RAPIDAPI_KEY — returning empty results")
    return []
  }

  // Calculate checkout date
  const checkOut =
    req.returnDate ||
    (() => {
      const d = new Date(req.departureDate)
      d.setDate(d.getDate() + 3) // default 3 nights if no return
      return d.toISOString().split("T")[0]
    })()

  try {
    // Get destination ID
    const dest = await getDestinationId(req.destination.city)
    if (!dest) {
      console.warn("[booking] Could not resolve destination:", req.destination.city)
      return []
    }

    // Search hotels
    const url = new URL(`https://${RAPIDAPI_HOST}/v1/hotels/search`)
    url.searchParams.set("dest_id", dest.destId)
    url.searchParams.set("dest_type", dest.destType)
    url.searchParams.set("checkin_date", req.departureDate)
    url.searchParams.set("checkout_date", checkOut)
    url.searchParams.set("adults_number", String(req.roomConfig?.adults ?? req.groupSize))
    url.searchParams.set("room_number", String(req.roomConfig?.rooms ?? 1))
    url.searchParams.set("units", "metric")
    url.searchParams.set("locale", "en-us")
    url.searchParams.set("currency", req.totalBudget.currency || "INR")
    url.searchParams.set("filter_by_currency", req.totalBudget.currency || "INR")
    url.searchParams.set("order_by", "popularity")
    url.searchParams.set("page_number", "0")
    if (req.hotelStarPreference) {
      url.searchParams.set(
        "categories_filter_ids",
        `class::${req.hotelStarPreference}`
      )
    }

    const response = await fetch(url.toString(), {
      headers: {
        "x-rapidapi-key": RAPIDAPI_KEY,
        "x-rapidapi-host": RAPIDAPI_HOST,
      },
    })

    if (!response.ok) {
      console.error(`[booking] Hotel search failed: ${response.status}`)
      return []
    }

    const data = await response.json()
    const results = data.result || []

    // Calculate number of nights for per-night price
    const nights = Math.max(
      1,
      Math.round(
        (new Date(checkOut).getTime() - new Date(req.departureDate).getTime()) /
          86400000
      )
    )

    return results.slice(0, 20).map(
      (hotel: Record<string, unknown>): NormalizedHotel => {
        const totalPrice =
          (hotel.min_total_price as number) ||
          (hotel.composite_price_breakdown as Record<string, unknown>)?.gross_amount_per_night
            ? ((hotel.composite_price_breakdown as Record<string, Record<string, number>>)
                ?.gross_amount_per_night?.value ?? 0) * nights
            : 0

        return {
          provider: "booking_rapidapi",
          hotelId: String(hotel.hotel_id || ""),
          name: (hotel.hotel_name as string) || "Unknown Hotel",
          stars: (hotel.class as number) || null,
          reviewScore: (hotel.review_score as number) || null,
          location: {
            lat: (hotel.latitude as number) || 0,
            lng: (hotel.longitude as number) || 0,
            address: (hotel.address as string) || undefined,
          },
          pricePerNight: {
            amount: totalPrice / nights,
            currency: (hotel.currency_code as string) || req.totalBudget.currency,
          },
          totalPrice: {
            amount: totalPrice,
            currency: (hotel.currency_code as string) || req.totalBudget.currency,
          },
          checkIn: req.departureDate,
          checkOut: checkOut,
          thumbnailUrl: (hotel.max_photo_url as string) || (hotel.main_photo_url as string) || null,
          deepLink: (hotel.url as string) || null,
        }
      }
    )
  } catch (error) {
    console.error("[booking] Hotel search failed:", error)
    return []
  }
}
