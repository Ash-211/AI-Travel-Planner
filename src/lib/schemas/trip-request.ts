import { z } from "zod"

/**
 * Schema for the LLM's structured extraction output.
 * This is the handoff contract between the non-deterministic LLM
 * and the deterministic pipeline. Every field the LLM outputs
 * must conform to this schema or be rejected.
 */

export const LocationSchema = z.object({
  city: z.string().min(1),
  iataCode: z
    .string()
    .length(3)
    .toUpperCase()
    .optional()
    .describe("3-letter IATA airport code if known"),
})

export const BudgetSchema = z.object({
  amount: z.number().positive(),
  currency: z
    .string()
    .length(3)
    .toUpperCase()
    .default("INR")
    .describe("ISO 4217 currency code"),
})

export const SubBudgetsSchema = z
  .object({
    flights: z.number().nonnegative().optional(),
    hotels: z.number().nonnegative().optional(),
    food: z.number().nonnegative().optional(),
    activities: z.number().nonnegative().optional(),
  })
  .optional()

export const RoomConfigSchema = z
  .object({
    rooms: z.number().int().positive().default(1),
    adults: z.number().int().positive().default(1),
    children: z.number().int().nonnegative().default(0),
  })
  .optional()

export const DietaryConstraint = z.enum([
  "vegetarian",
  "vegan",
  "halal",
  "kosher",
  "gluten-free",
  "none",
])

export const TripRequestSchema = z.object({
  origin: LocationSchema,
  destination: LocationSchema,
  departureDate: z.string().date().describe("ISO 8601 date string YYYY-MM-DD"),
  returnDate: z
    .string()
    .date()
    .optional()
    .describe("ISO 8601 date string, omit for one-way"),
  totalBudget: BudgetSchema,
  subBudgets: SubBudgetsSchema,
  dietaryConstraints: z.array(DietaryConstraint).default(["none"]),
  groupSize: z.number().int().positive().default(1),
  roomConfig: RoomConfigSchema,
  hotelStarPreference: z.number().int().min(1).max(5).optional(),
})

export type TripRequest = z.infer<typeof TripRequestSchema>
export type DietaryConstraintType = z.infer<typeof DietaryConstraint>

/**
 * Convert the Zod schema to a JSON Schema object for OpenRouter's
 * response_format.json_schema. We strip Zod-specific metadata
 * and produce a clean JSON Schema Draft 7 compatible object.
 */
export function getTripRequestJsonSchema() {
  return {
    type: "object" as const,
    properties: {
      origin: {
        type: "object" as const,
        properties: {
          city: { type: "string" as const },
          iataCode: { type: "string" as const },
        },
        required: ["city"],
      },
      destination: {
        type: "object" as const,
        properties: {
          city: { type: "string" as const },
          iataCode: { type: "string" as const },
        },
        required: ["city"],
      },
      departureDate: { type: "string" as const },
      returnDate: { type: "string" as const },
      totalBudget: {
        type: "object" as const,
        properties: {
          amount: { type: "number" as const, description: "The total numerical budget for the trip" },
          currency: { type: "string" as const, description: "The 3-letter currency code, e.g. USD or INR" },
        },
        required: ["amount", "currency"],
      },
      subBudgets: {
        type: "object" as const,
        properties: {
          flights: { type: "number" as const },
          hotels: { type: "number" as const },
          food: { type: "number" as const },
          activities: { type: "number" as const },
        },
      },
      dietaryConstraints: {
        type: "array" as const,
        items: {
          type: "string" as const,
          enum: ["vegetarian", "vegan", "halal", "kosher", "gluten-free", "none"],
        },
      },
      groupSize: { type: "number" as const },
      roomConfig: {
        type: "object" as const,
        properties: {
          rooms: { type: "number" as const },
          adults: { type: "number" as const },
          children: { type: "number" as const },
        },
      },
      hotelStarPreference: { type: "number" as const },
    },
    required: ["origin", "destination", "departureDate", "totalBudget"],
  }
}
