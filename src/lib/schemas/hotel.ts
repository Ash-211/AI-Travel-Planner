import { z } from "zod"

const PriceSchema = z.object({
  amount: z.number().nonnegative(),
  currency: z.string().length(3).toUpperCase(),
})

const LocationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  address: z.string().optional(),
})

export const NormalizedHotelSchema = z.object({
  provider: z.literal("booking_rapidapi"),
  hotelId: z.string(),
  name: z.string(),
  stars: z.number().int().min(1).max(5).nullable(),
  reviewScore: z.number().nullable(),
  location: LocationSchema,
  pricePerNight: PriceSchema,
  totalPrice: PriceSchema,
  checkIn: z.string().describe("ISO date YYYY-MM-DD"),
  checkOut: z.string().describe("ISO date YYYY-MM-DD"),
  thumbnailUrl: z.string().url().nullable(),
  deepLink: z.string().url().nullable(),
})

export type NormalizedHotel = z.infer<typeof NormalizedHotelSchema>
