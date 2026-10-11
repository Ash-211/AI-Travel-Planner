import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedFlight } from "@/lib/schemas/flight"
import type { NormalizedHotel } from "@/lib/schemas/hotel"
import type { BudgetSummary } from "@/lib/schemas/itinerary"
import { convert, formatPrice } from "@/lib/clients/forex"
import type { FetchAllResult } from "./fetch-all"

export interface ValidatedResult {
  flights: NormalizedFlight[]
  hotels: NormalizedHotel[]
  budget: BudgetSummary
}

/**
 * Deterministic budget validator.
 *
 * Per CLAUDE.md: "filter candidates against constraints. If nothing
 * satisfies all constraints, return the closest matches plus a
 * plain-language explanation of the gap — never return an empty result silently."
 *
 * Budget math is NEVER an LLM's job. This is pure arithmetic.
 */
export async function validateBudget(
  req: TripRequest,
  raw: FetchAllResult
): Promise<ValidatedResult> {
  const budgetCurrency = req.totalBudget.currency
  const budgetAmount = req.totalBudget.amount
  const warnings: string[] = []

  // Convert all flight prices to budget currency
  const flightsWithConverted = await Promise.all(
    raw.flights.map(async (f) => {
      const converted =
        f.price.currency === budgetCurrency
          ? f.price.amount
          : await convert(f.price.amount, f.price.currency, budgetCurrency)
      return { ...f, _convertedPrice: converted }
    })
  )

  // Convert all hotel prices to budget currency
  const hotelsWithConverted = await Promise.all(
    raw.hotels.map(async (h) => {
      const converted =
        h.totalPrice.currency === budgetCurrency
          ? h.totalPrice.amount
          : await convert(
              h.totalPrice.amount,
              h.totalPrice.currency,
              budgetCurrency
            )
      return { ...h, _convertedPrice: converted }
    })
  )

  // Sort by price ascending
  flightsWithConverted.sort((a, b) => a._convertedPrice - b._convertedPrice)
  hotelsWithConverted.sort((a, b) => a._convertedPrice - b._convertedPrice)

  // Find cheapest
  const outboundFlights = flightsWithConverted.filter(f => !f.isReturn)
  const returnFlights = flightsWithConverted.filter(f => f.isReturn)
  
  const cheapestOutbound = outboundFlights[0] || null
  const cheapestReturn = returnFlights[0] || null
  const hasFlights = outboundFlights.length > 0 || returnFlights.length > 0
  
  const cheapestFlightCost = (cheapestOutbound?._convertedPrice || 0) + (cheapestReturn?._convertedPrice || 0)
  const cheapestHotel = hotelsWithConverted[0] || null

  // Budget check
  let filteredFlights = flightsWithConverted
  let filteredHotels = hotelsWithConverted

  if (hasFlights && cheapestHotel) {
    const cheapestCombo = cheapestFlightCost + cheapestHotel._convertedPrice

    if (cheapestCombo > budgetAmount) {
      // Over budget — keep closest matches + warning
      const overBy = cheapestCombo - budgetAmount
      warnings.push(
        `Cheapest flights (${formatPrice(cheapestFlightCost, budgetCurrency)}) + cheapest hotel (${formatPrice(cheapestHotel._convertedPrice, budgetCurrency)}) = ${formatPrice(cheapestCombo, budgetCurrency)}, which is ${formatPrice(overBy, budgetCurrency)} over your ${formatPrice(budgetAmount, budgetCurrency)} budget.`
      )
    } else {
      // Under budget — filter to combos within budget
      // Very loose filter: no single flight or hotel should exceed the total combo threshold individually
      const maxFlightPrice = budgetAmount - cheapestHotel._convertedPrice
      const maxHotelPrice = budgetAmount - cheapestFlightCost

      filteredFlights = flightsWithConverted.filter(
        (f) => f._convertedPrice <= maxFlightPrice
      )
      filteredHotels = hotelsWithConverted.filter(
        (h) => h._convertedPrice <= maxHotelPrice
      )
    }
  }

  // Sub-budget validation
  if (req.subBudgets) {
    if (req.subBudgets.flights && hasFlights) {
      if (cheapestFlightCost > req.subBudgets.flights) {
        warnings.push(
          `Cheapest round-trip flights (${formatPrice(cheapestFlightCost, budgetCurrency)}) exceeds your flight budget of ${formatPrice(req.subBudgets.flights, budgetCurrency)}.`
        )
      }
    }
    if (req.subBudgets.hotels && cheapestHotel) {
      if (cheapestHotel._convertedPrice > req.subBudgets.hotels) {
        warnings.push(
          `Cheapest hotel (${formatPrice(cheapestHotel._convertedPrice, budgetCurrency)}) exceeds your hotel budget of ${formatPrice(req.subBudgets.hotels, budgetCurrency)}.`
        )
      }
    }
  }

  // No results warnings
  if (raw.flights.length === 0) {
    warnings.push(
      "Direct flight schedules could not be confirmed for this route. Consider selecting a nearby international hub or adjusting dates."
    )
  }
  if (raw.hotels.length === 0) {
    warnings.push(
      "No hotel results found. The hotel search may not have returned results for these dates."
    )
  }

  // Calculate remaining budget
  const flightsCheapestAmount = hasFlights ? cheapestFlightCost : null
  const hotelsCheapestAmount = cheapestHotel?._convertedPrice ?? null
  const remaining =
    flightsCheapestAmount !== null && hotelsCheapestAmount !== null
      ? budgetAmount - flightsCheapestAmount - hotelsCheapestAmount
      : null

  // Strip _convertedPrice from output and format to target currency
  const cleanFlights = filteredFlights.map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ({ _convertedPrice, ...rest }) => ({
      ...rest,
      price: { amount: Math.round(_convertedPrice), currency: budgetCurrency }
    })
  )
  const cleanHotels = filteredHotels.map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ({ _convertedPrice, ...rest }) => {
      // Convert pricePerNight proportionately
      const ratio = rest.totalPrice.amount > 0 ? _convertedPrice / rest.totalPrice.amount : 1;
      return {
        ...rest,
        totalPrice: { amount: Math.round(_convertedPrice), currency: budgetCurrency },
        pricePerNight: { amount: Math.round(rest.pricePerNight.amount * ratio), currency: budgetCurrency }
      }
    }
  )

  return {
    flights: cleanFlights,
    hotels: cleanHotels,
    budget: {
      totalBudget: { amount: budgetAmount, currency: budgetCurrency },
      flightsCheapest: flightsCheapestAmount !== null
        ? { amount: flightsCheapestAmount, currency: budgetCurrency }
        : null,
      hotelsCheapestTotal: hotelsCheapestAmount !== null
        ? { amount: hotelsCheapestAmount, currency: budgetCurrency }
        : null,
      remaining:
        remaining !== null
          ? { amount: remaining, currency: budgetCurrency }
          : null,
      warnings,
    },
  }
}
