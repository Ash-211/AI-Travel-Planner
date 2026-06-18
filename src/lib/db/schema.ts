import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  date,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"

// ── PROFILES ────────────────────────────────────────────────────────────────
// User profile — linked to auth provider (Phase 4). For now, optional.
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  currencyPref: text("currency_pref").notNull().default("INR"), // ISO 4217
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const profilesRelations = relations(profiles, ({ many }) => ({
  searches: many(searches),
  trips: many(trips),
}))

// ── SEARCHES ────────────────────────────────────────────────────────────────
// Every pipeline run is logged here for analytics + replay.
export const searches = pgTable(
  "searches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "set null" }),
    rawPrompt: text("raw_prompt").notNull(),
    parsedIntent: jsonb("parsed_intent").notNull(), // Zod-validated TripRequest
    resultSummary: jsonb("result_summary"), // lightweight: counts, cheapest prices
    status: text("status").notNull().default("pending"), // pending | completed | failed
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_searches_user").on(t.userId)]
)

export const searchesRelations = relations(searches, ({ one, many }) => ({
  user: one(profiles, {
    fields: [searches.userId],
    references: [profiles.id],
  }),
  trips: many(trips),
}))

// ── TRIPS ───────────────────────────────────────────────────────────────────
// A saved/confirmed itinerary. Can trace back to the search that created it.
export const trips = pgTable(
  "trips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    searchId: uuid("search_id").references(() => searches.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    origin: text("origin").notNull(),
    destination: text("destination").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    totalBudget: numeric("total_budget").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: text("status").notNull().default("draft"), // draft | confirmed | completed
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_trips_user").on(t.userId)]
)

export const tripsRelations = relations(trips, ({ one, many }) => ({
  user: one(profiles, {
    fields: [trips.userId],
    references: [profiles.id],
  }),
  search: one(searches, {
    fields: [trips.searchId],
    references: [searches.id],
  }),
  itineraryItems: many(itineraryItems),
  savedFlights: many(savedFlights),
  savedHotels: many(savedHotels),
}))

// ── ITINERARY ITEMS ─────────────────────────────────────────────────────────
// Day-by-day plan within a trip. sortOrder supports dnd-kit reordering.
export const itineraryItems = pgTable(
  "itinerary_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    dayNumber: integer("day_number").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    itemType: text("item_type").notNull(), // flight | hotel | venue | activity
    title: text("title").notNull(),
    description: text("description"),
    location: jsonb("location"), // { lat, lng, address }
    startTime: timestamp("start_time", { withTimezone: true }),
    endTime: timestamp("end_time", { withTimezone: true }),
    price: numeric("price"),
    currency: text("currency"),
    providerData: jsonb("provider_data"), // full provider-specific payload
    deepLink: text("deep_link"), // affiliate booking URL
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_itinerary_trip").on(t.tripId)]
)

export const itineraryItemsRelations = relations(itineraryItems, ({ one }) => ({
  trip: one(trips, {
    fields: [itineraryItems.tripId],
    references: [trips.id],
  }),
}))

// ── SAVED FLIGHTS ───────────────────────────────────────────────────────────
// User-selected flights from search results, linked to a trip.
export const savedFlights = pgTable(
  "saved_flights",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("duffel"),
    offerId: text("offer_id").notNull(),
    airline: text("airline").notNull(),
    originIata: text("origin_iata").notNull(),
    destIata: text("dest_iata").notNull(),
    departureAt: timestamp("departure_at", { withTimezone: true }).notNull(),
    arrivalAt: timestamp("arrival_at", { withTimezone: true }).notNull(),
    durationMin: integer("duration_min").notNull(),
    stops: integer("stops").notNull().default(0),
    cabinClass: text("cabin_class"),
    price: numeric("price").notNull(),
    currency: text("currency").notNull(),
    deepLink: text("deep_link"),
    rawOffer: jsonb("raw_offer"), // full Duffel offer for re-validation
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_saved_flights_trip").on(t.tripId)]
)

export const savedFlightsRelations = relations(savedFlights, ({ one }) => ({
  trip: one(trips, {
    fields: [savedFlights.tripId],
    references: [trips.id],
  }),
}))

// ── SAVED HOTELS ────────────────────────────────────────────────────────────
// User-selected hotels from search results, linked to a trip.
export const savedHotels = pgTable(
  "saved_hotels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("booking"),
    hotelId: text("hotel_id").notNull(),
    name: text("name").notNull(),
    stars: integer("stars"),
    location: jsonb("location"), // { lat, lng, address }
    pricePerNight: numeric("price_per_night").notNull(),
    totalPrice: numeric("total_price").notNull(),
    currency: text("currency").notNull(),
    checkIn: date("check_in").notNull(),
    checkOut: date("check_out").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    deepLink: text("deep_link").notNull(),
    rawResponse: jsonb("raw_response"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_saved_hotels_trip").on(t.tripId)]
)

export const savedHotelsRelations = relations(savedHotels, ({ one }) => ({
  trip: one(trips, {
    fields: [savedHotels.tripId],
    references: [trips.id],
  }),
}))
