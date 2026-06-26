import { eq, desc } from "drizzle-orm"
import { getDb } from "./index"
import {
  searches,
  trips,
  itineraryItems,
  savedFlights,
  savedHotels,
  profiles,
} from "./schema"

// ── SEARCH QUERIES ──────────────────────────────────────────────────────────

/**
 * Log a new pipeline search to the database.
 * Returns the created search ID.
 */
export async function saveSearch(
  rawPrompt: string,
  parsedIntent: Record<string, unknown>,
  userId?: string
) {
  const db = getDb()

  if (userId) {
    // Ensure the profile exists to satisfy the foreign key constraint
    await db.insert(profiles).values({ id: userId }).onConflictDoNothing()
  }

  const [result] = await db
    .insert(searches)
    .values({
      rawPrompt,
      parsedIntent,
      userId: userId ?? null,
      status: "pending",
    })
    .returning({ id: searches.id })
  return result.id
}

/**
 * Update a search record with results after the pipeline completes.
 */
export async function updateSearchResult(
  searchId: string,
  resultSummary: Record<string, unknown>,
  status: "completed" | "failed" = "completed",
  errorMessage?: string
) {
  const db = getDb()
  await db
    .update(searches)
    .set({
      resultSummary,
      status,
      errorMessage: errorMessage ?? null,
    })
    .where(eq(searches.id, searchId))
}

/**
 * Get a user's recent searches, newest first.
 */
export async function getUserSearchHistory(userId: string, limit = 20) {
  const db = getDb()
  return db
    .select()
    .from(searches)
    .where(eq(searches.userId, userId))
    .orderBy(desc(searches.createdAt))
    .limit(limit)
}

/**
 * Get a specific search by ID, ensuring it belongs to the user.
 */
export async function getSearchById(id: string, userId: string) {
  const db = getDb()
  const [result] = await db
    .select()
    .from(searches)
    .where(eq(searches.id, id))
  
  if (result && result.userId === userId) {
    return result
  }
  return null
}

/**
 * Delete a specific search by ID.
 */
export async function deleteSearch(id: string, userId: string) {
  const db = getDb()
  // Ensure we only delete if it belongs to the user
  const search = await getSearchById(id, userId)
  if (!search) return false

  await db.delete(searches).where(eq(searches.id, id))
  return true
}

// ── TRIP QUERIES ────────────────────────────────────────────────────────────

/**
 * Create a new trip (draft).
 */
export async function createTrip(tripData: {
  userId: string
  searchId?: string
  title: string
  origin: string
  destination: string
  startDate: string
  endDate?: string
  totalBudget: string
  currency?: string
}) {
  const db = getDb()
  const [result] = await db
    .insert(trips)
    .values({
      userId: tripData.userId,
      searchId: tripData.searchId ?? null,
      title: tripData.title,
      origin: tripData.origin,
      destination: tripData.destination,
      startDate: tripData.startDate,
      endDate: tripData.endDate ?? null,
      totalBudget: tripData.totalBudget,
      currency: tripData.currency ?? "INR",
      status: "draft",
    })
    .returning({ id: trips.id })
  return result.id
}

/**
 * Get all trips for a user, newest first.
 */
export async function getUserTrips(userId: string) {
  const db = getDb()
  return db
    .select()
    .from(trips)
    .where(eq(trips.userId, userId))
    .orderBy(desc(trips.createdAt))
}

// ── ITINERARY ITEM QUERIES ──────────────────────────────────────────────────

/**
 * Batch-insert itinerary items for a trip.
 */
export async function saveItineraryItems(
  tripId: string,
  items: Array<{
    dayNumber: number
    sortOrder: number
    itemType: string
    title: string
    description?: string
    location?: Record<string, unknown>
    startTime?: Date
    endTime?: Date
    price?: string
    currency?: string
    providerData?: Record<string, unknown>
    deepLink?: string
  }>
) {
  const db = getDb()
  if (items.length === 0) return

  await db.insert(itineraryItems).values(
    items.map((item) => ({
      tripId,
      dayNumber: item.dayNumber,
      sortOrder: item.sortOrder,
      itemType: item.itemType,
      title: item.title,
      description: item.description ?? null,
      location: item.location ?? null,
      startTime: item.startTime ?? null,
      endTime: item.endTime ?? null,
      price: item.price ?? null,
      currency: item.currency ?? null,
      providerData: item.providerData ?? null,
      deepLink: item.deepLink ?? null,
    }))
  )
}

/**
 * Get all itinerary items for a trip, ordered by day and sort position.
 */
export async function getTripItinerary(tripId: string) {
  const db = getDb()
  return db
    .select()
    .from(itineraryItems)
    .where(eq(itineraryItems.tripId, tripId))
    .orderBy(itineraryItems.dayNumber, itineraryItems.sortOrder)
}

// ── SAVED FLIGHT QUERIES ────────────────────────────────────────────────────

/**
 * Save a user-selected flight to a trip.
 */
export async function saveFlight(
  tripId: string,
  flightData: {
    provider?: string
    offerId: string
    airline: string
    originIata: string
    destIata: string
    departureAt: Date
    arrivalAt: Date
    durationMin: number
    stops?: number
    cabinClass?: string
    price: string
    currency: string
    deepLink?: string
    rawOffer?: Record<string, unknown>
  }
) {
  const db = getDb()
  const [result] = await db
    .insert(savedFlights)
    .values({
      tripId,
      provider: flightData.provider ?? "duffel",
      offerId: flightData.offerId,
      airline: flightData.airline,
      originIata: flightData.originIata,
      destIata: flightData.destIata,
      departureAt: flightData.departureAt,
      arrivalAt: flightData.arrivalAt,
      durationMin: flightData.durationMin,
      stops: flightData.stops ?? 0,
      cabinClass: flightData.cabinClass ?? null,
      price: flightData.price,
      currency: flightData.currency,
      deepLink: flightData.deepLink ?? null,
      rawOffer: flightData.rawOffer ?? null,
    })
    .returning({ id: savedFlights.id })
  return result.id
}

// ── SAVED HOTEL QUERIES ─────────────────────────────────────────────────────

/**
 * Save a user-selected hotel to a trip.
 */
export async function saveHotel(
  tripId: string,
  hotelData: {
    provider?: string
    hotelId: string
    name: string
    stars?: number
    location?: Record<string, unknown>
    pricePerNight: string
    totalPrice: string
    currency: string
    checkIn: string
    checkOut: string
    thumbnailUrl?: string
    deepLink: string
    rawResponse?: Record<string, unknown>
  }
) {
  const db = getDb()
  const [result] = await db
    .insert(savedHotels)
    .values({
      tripId,
      provider: hotelData.provider ?? "booking",
      hotelId: hotelData.hotelId,
      name: hotelData.name,
      stars: hotelData.stars ?? null,
      location: hotelData.location ?? null,
      pricePerNight: hotelData.pricePerNight,
      totalPrice: hotelData.totalPrice,
      currency: hotelData.currency,
      checkIn: hotelData.checkIn,
      checkOut: hotelData.checkOut,
      thumbnailUrl: hotelData.thumbnailUrl ?? null,
      deepLink: hotelData.deepLink,
      rawResponse: hotelData.rawResponse ?? null,
    })
    .returning({ id: savedHotels.id })
  return result.id
}
