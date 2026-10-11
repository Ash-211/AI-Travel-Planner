import { z } from "zod"

const AirportSchema = z.object({
  iata: z.string().length(3),
  city: z.string().optional(),
  airport: z.string().optional(),
})

const PriceSchema = z.object({
  amount: z.number().nonnegative(),
  currency: z.string().length(3).toUpperCase(),
})

export const NormalizedFlightSchema = z.object({
  provider: z.enum(["duffel", "travelpayouts", "serpapi", "google_flights", "skyscanner", "live"]),
  offerId: z.string(),
  airline: z.string(),
  airlineLogoUrl: z.string().url().nullable(),
  origin: AirportSchema,
  destination: AirportSchema,
  departureAt: z.string().describe("ISO 8601 datetime"),
  arrivalAt: z.string().describe("ISO 8601 datetime"),
  durationMinutes: z.number().nonnegative(),
  stops: z.number().int().nonnegative(),
  cabinClass: z.string().default("economy"),
  price: PriceSchema,
  deepLink: z.string().url().nullable(),
  isReturn: z.boolean().optional(),
})

export type NormalizedFlight = z.infer<typeof NormalizedFlightSchema>
