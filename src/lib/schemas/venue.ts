import { z } from "zod"

export const DietaryInfoSchema = z.object({
  vegetarian: z.boolean().nullable().default(null),
  vegan: z.boolean().nullable().default(null),
  halal: z.boolean().nullable().default(null),
})

export const NormalizedVenueSchema = z.object({
  source: z.enum(["geoapify", "overpass"]),
  placeId: z.string(),
  name: z.string(),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
  types: z.array(z.string()).default([]),
  dietary: DietaryInfoSchema.default({ vegetarian: null, vegan: null, halal: null }),
  rating: z.number().nullable().default(null),
  priceLevel: z.number().int().min(0).max(4).nullable().default(null),
  openingHours: z.array(z.string()).nullable().default(null),
  address: z.string().nullable().default(null),
  deepLink: z.string().url().nullable().default(null),
})

export type NormalizedVenue = z.infer<typeof NormalizedVenueSchema>
export type DietaryInfo = z.infer<typeof DietaryInfoSchema>
