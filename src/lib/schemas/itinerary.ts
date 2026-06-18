import { z } from "zod"
import { TripRequestSchema } from "./trip-request"
import { NormalizedFlightSchema } from "./flight"
import { NormalizedHotelSchema } from "./hotel"
import { NormalizedVenueSchema } from "./venue"

const PriceSchema = z.object({
  amount: z.number(),
  currency: z.string().length(3),
})

const BudgetSummarySchema = z.object({
  totalBudget: PriceSchema,
  flightsCheapest: PriceSchema.nullable(),
  hotelsCheapestTotal: PriceSchema.nullable(),
  remaining: PriceSchema.nullable(),
  warnings: z.array(z.string()),
})

const MetaSchema = z.object({
  fetchedAt: z.string(),
  currencyRates: z.record(z.string(), z.number()),
  errors: z.array(z.string()),
})

export const ItineraryEnvelopeSchema = z.object({
  request: TripRequestSchema,
  flights: z.array(NormalizedFlightSchema),
  hotels: z.array(NormalizedHotelSchema),
  venues: z.array(NormalizedVenueSchema),
  budget: BudgetSummarySchema,
  meta: MetaSchema,
})

export type ItineraryEnvelope = z.infer<typeof ItineraryEnvelopeSchema>
export type BudgetSummary = z.infer<typeof BudgetSummarySchema>
