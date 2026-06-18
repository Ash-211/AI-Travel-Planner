import { z } from "zod";

// Schema for the output: What a valid hotel looks like in our system
export const HotelOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  stars: z.number().min(1).max(5).optional(), // Some places don't have official star ratings
  priceTotal: z.number(), // The total price for the entire stay, not per night
  currency: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  amenities: z.array(z.string()).default([]),
  bookingLink: z.string().url(), // The most important part: the affiliate deep-link
  photoUrl: z.string().url().optional(), // Useful for the UI cards later
});

// Infer the TypeScript type from the Zod schema
export type HotelOption = z.infer<typeof HotelOptionSchema>;

// Schema for the input: What the budget validator/pipeline passes to us
export const HotelSearchInputSchema = z.object({
  destination: z.string(),
  checkInDate: z.string().date(), // YYYY-MM-DD
  checkOutDate: z.string().date(), // YYYY-MM-DD
  adults: z.number().min(1).default(1),
  rooms: z.number().min(1).default(1),
  hotelStarPreference: z.number().min(1).max(5).optional(),
});

export type HotelSearchInput = z.infer<typeof HotelSearchInputSchema>;
