import { HotelOption, HotelSearchInputSchema } from "../schemas/hotel";

/**
 * Fetches hotel options using the RapidAPI Booking.com wrapper.
 * Currently uses mock data if RAPIDAPI_KEY is missing,
 * allowing parallel development of the deterministic budget validator.
 */
export async function fetchHotels(params: any): Promise<HotelOption[]> {
  const searchInput = HotelSearchInputSchema.parse(params);

  // We look for a RapidAPI key now
  const apiKey = process.env.RAPIDAPI_KEY;

  if (!apiKey || apiKey === "your_rapidapi_key_here") {
    console.warn("No valid RAPIDAPI_KEY found. Returning mock hotel data.");
    return getMockHotels(searchInput.destination);
  }

  try {
    const headers = {
      'x-rapidapi-host': 'booking-com.p.rapidapi.com',
      'x-rapidapi-key': apiKey
    };

    // STEP 1: Find the Destination ID (Booking.com requires a dest_id, not a raw string)
    const locationUrl = `https://booking-com.p.rapidapi.com/v1/hotels/locations?name=${encodeURIComponent(searchInput.destination)}&locale=en-gb`;
    const locResponse = await fetch(locationUrl, { headers });
    
    if (!locResponse.ok) throw new Error("Location fetch failed");
    const locData = await locResponse.json();

    if (!locData || locData.length === 0) {
      throw new Error(`Could not find Booking.com destination ID for ${searchInput.destination}`);
    }

    const destId = locData[0].dest_id;
    const destType = locData[0].dest_type;

    // STEP 2: Search for the actual hotels using the dest_id
    const searchUrl = new URL("https://booking-com.p.rapidapi.com/v1/hotels/search");
    searchUrl.searchParams.append("dest_id", destId);
    searchUrl.searchParams.append("dest_type", destType);
    searchUrl.searchParams.append("checkin_date", searchInput.checkInDate);
    searchUrl.searchParams.append("checkout_date", searchInput.checkOutDate);
    searchUrl.searchParams.append("adults_number", searchInput.adults.toString());
    searchUrl.searchParams.append("room_number", searchInput.rooms.toString());
    searchUrl.searchParams.append("filter_by_currency", "USD");
    searchUrl.searchParams.append("units", "metric");
    searchUrl.searchParams.append("locale", "en-gb");
    searchUrl.searchParams.append("order_by", "popularity");
    searchUrl.searchParams.append("page_number", "0");
    searchUrl.searchParams.append("include_adjacency", "true");

    const searchResponse = await fetch(searchUrl.toString(), { headers });
    
    if (!searchResponse.ok) {
      throw new Error(`RapidAPI Booking.com returned ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    const results = searchData.result || [];

    // STEP 3: Map the giant Booking.com JSON down to our clean Zod schema!
    return results.slice(0, 10).map((hotel: any) => ({
      id: hotel.hotel_id?.toString(),
      name: hotel.hotel_name,
      stars: hotel.class || 3,
      priceTotal: hotel.composite_price_breakdown?.gross_amount_per_night?.value || hotel.min_total_price || 0,
      currency: "USD",
      latitude: hotel.latitude,
      longitude: hotel.longitude,
      amenities: [], // Detailed amenities require a 3rd API call, skipping for speed in v1
      bookingLink: hotel.url, // Booking.com gives us the direct link
      photoUrl: hotel.max_photo_url,
    }));

  } catch (error) {
    console.error("RapidAPI fetch failed, falling back to mock data:", error);
    return getMockHotels(searchInput.destination);
  }
}

/**
 * Returns Zod-compliant mock data for development.
 */
function getMockHotels(destination: string): HotelOption[] {
  return [
    {
      id: "mock-hotel-1",
      name: `Grand ${destination} Resort & Spa`,
      stars: 5,
      priceTotal: 450,
      currency: "USD",
      latitude: 15.2993,
      longitude: 74.1240,
      amenities: ["Free WiFi", "Pool", "Spa"],
      bookingLink: "https://booking.com/affiliate-link-mock-1",
      photoUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&q=80"
    },
    {
      id: "mock-hotel-2",
      name: `Budget Inn ${destination}`,
      stars: 3,
      priceTotal: 120,
      currency: "USD",
      latitude: 15.3000,
      longitude: 74.1200,
      amenities: ["Free WiFi", "AC"],
      bookingLink: "https://booking.com/affiliate-link-mock-2",
      photoUrl: "https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=500&q=80"
    },
    {
      id: "mock-hotel-3",
      name: `${destination} Boutique Hotel`,
      stars: 4,
      priceTotal: 280,
      currency: "USD",
      latitude: 15.2800,
      longitude: 74.1300,
      amenities: ["Free WiFi", "Breakfast Included", "Bar"],
      bookingLink: "https://booking.com/affiliate-link-mock-3",
    }
  ];
}
