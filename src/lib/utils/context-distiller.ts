/**
 * Context Distillation Utility for Multi-Turn AI Travel Planning.
 *
 * Compresses rich itinerary objects (hotels, venues, day plans, flights)
 * into a high-density, token-optimized Markdown summary (< 400 tokens)
 * for conversational follow-ups.
 */

export interface DistilledTripManifest {
  destination: string
  origin?: string
  dates?: string
  budget?: string
  travelers?: string
  manifestMarkdown: string
}

export function distillItineraryContext(contextData: any): DistilledTripManifest {
  if (!contextData) {
    return {
      destination: "the destination",
      manifestMarkdown: "No previous itinerary context available.",
    }
  }

  // Handle both full itinerary payload (data) and raw request object
  const req = contextData.request || contextData
  const dest = req.destination?.city 
    ? `${req.destination.city}${req.destination.country ? `, ${req.destination.country}` : ""}`
    : "the destination"
  
  const origin = req.origin?.city || undefined
  const dates = req.departureDate 
    ? `${req.departureDate}${req.returnDate ? ` to ${req.returnDate}` : ""}`
    : undefined

  const budget = req.totalBudget?.amount 
    ? `${req.totalBudget.currency || "USD"} ${req.totalBudget.amount}`
    : undefined

  const travelers = req.travelers 
    ? `${req.travelers.adults || 1} adults${req.travelers.children ? `, ${req.travelers.children} children` : ""}`
    : req.groupSize ? `${req.groupSize} travelers` : undefined

  const sections: string[] = []

  // 1. Core Trip Details
  sections.push(`### Trip Overview:`)
  sections.push(`- Destination: ${dest}`)
  if (origin) sections.push(`- Departing From: ${origin}`)
  if (dates) sections.push(`- Dates: ${dates}`)
  if (budget) sections.push(`- Total Budget: ${budget}`)
  if (travelers) sections.push(`- Party: ${travelers}`)

  // 2. Recommended Hotels (top 4, compact)
  const hotels = contextData.hotels || []
  if (Array.isArray(hotels) && hotels.length > 0) {
    sections.push(`\n### Recommended Hotels:`)
    hotels.slice(0, 4).forEach((h: any) => {
      const priceStr = h.pricePerNight?.amount 
        ? ` | ${h.pricePerNight.currency || "$"} ${Math.round(h.pricePerNight.amount)}/night` 
        : ""
      const starsStr = h.stars ? ` (${h.stars}★)` : ""
      const scoreStr = h.reviewScore ? ` [Rating: ${h.reviewScore}]` : ""
      const addressStr = h.location?.address ? ` - ${h.location.address}` : ""
      sections.push(`- **${h.name}**${starsStr}${scoreStr}${priceStr}${addressStr}`)
    })
  }

  // 3. Recommended Venues & Dining (top 8, categorized)
  const venues = contextData.venues || []
  if (Array.isArray(venues) && venues.length > 0) {
    sections.push(`\n### Recommended Places & Dining:`)
    venues.slice(0, 8).forEach((v: any) => {
      const typeStr = v.types && v.types.length > 0 ? ` (${v.types.slice(0, 2).join(", ")})` : ""
      const ratingStr = v.rating ? ` [${v.rating}★]` : ""
      const descStr = v.description ? ` — ${v.description.slice(0, 80)}...` : ""
      sections.push(`- **${v.name}**${typeStr}${ratingStr}${descStr}`)
    })
  }

  // 4. Day-by-Day Timeline Highlights (if present)
  const dayPlan = contextData.dayPlan || []
  if (Array.isArray(dayPlan) && dayPlan.length > 0) {
    sections.push(`\n### Day Plan Outline:`)
    dayPlan.slice(0, 10).forEach((d: any) => {
      const activities = (d.slots || [])
        .map((s: any) => s.activity || s.venueName)
        .filter(Boolean)
        .slice(0, 3)
        .join("; ")
      sections.push(`- Day ${d.day} (${d.title || d.date || "Itinerary"}): ${activities || "Exploring"}`)
    })
  }

  // 5. Flights Summary (top option)
  const flights = contextData.flights || []
  if (Array.isArray(flights) && flights.length > 0) {
    const cheapest = flights[0]
    if (cheapest?.airline) {
      sections.push(`\n### Flight Option:`)
      const fPrice = cheapest.price?.amount ? ` (~${cheapest.price.currency} ${Math.round(cheapest.price.amount)})` : ""
      sections.push(`- ${cheapest.airline}${cheapest.flightNumber ? ` ${cheapest.flightNumber}` : ""}${fPrice}`)
    }
  }

  return {
    destination: dest,
    origin,
    dates,
    budget,
    travelers,
    manifestMarkdown: sections.join("\n"),
  }
}
