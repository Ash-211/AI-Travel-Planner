import { NextResponse } from "next/server"
import { extractIntent } from "@/lib/extraction/extract-intent"
import { fetchAll } from "@/lib/pipeline/fetch-all"
import { validateBudget } from "@/lib/pipeline/budget-validator"
import { assembleItinerary } from "@/lib/pipeline/assemble"

/**
 * POST /api/pipeline
 *
 * The core pipeline endpoint. Takes a free-text trip prompt,
 * extracts intent via LLM, fetches all data sources in parallel,
 * validates budget deterministically, and returns the assembled itinerary.
 *
 * Body: { prompt: string }
 * Returns: ItineraryEnvelope
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { prompt } = body

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid 'prompt' field" },
        { status: 400 }
      )
    }

    console.log("[pipeline] Starting pipeline for prompt:", prompt)

    // Step 1: Extract intent (LLM + Zod validation)
    console.log("[pipeline] Step 1: Extracting intent...")
    const tripRequest = await extractIntent(prompt)
    console.log("[pipeline] Intent extracted:", JSON.stringify(tripRequest, null, 2))

    // Step 2: Parallel fetch all data sources
    console.log("[pipeline] Step 2: Fetching data sources in parallel...")
    const rawData = await fetchAll(tripRequest)
    console.log(
      `[pipeline] Fetched: ${rawData.flights.length} flights, ${rawData.hotels.length} hotels, ${rawData.venues.length} venues`
    )

    // Step 3: Budget validation (deterministic)
    console.log("[pipeline] Step 3: Validating budget...")
    const validated = await validateBudget(tripRequest, rawData)
    console.log(
      `[pipeline] After validation: ${validated.flights.length} flights, ${validated.hotels.length} hotels`
    )

    if (validated.budget.warnings.length > 0) {
      console.log("[pipeline] Warnings:", validated.budget.warnings)
    }

    // Step 4: Assemble final response
    console.log("[pipeline] Step 4: Assembling response...")
    const itinerary = assembleItinerary(
      tripRequest,
      validated,
      rawData.venues,
      rawData.currencyRates,
      rawData.errors
    )

    console.log("[pipeline] ✓ Pipeline complete")

    return NextResponse.json(itinerary)
  } catch (error) {
    console.error("[pipeline] Pipeline failed:", error)

    const message =
      error instanceof Error ? error.message : "Unknown pipeline error"

    return NextResponse.json(
      {
        error: message,
        hint: "Check your API keys in .env.local and try again.",
      },
      { status: 500 }
    )
  }
}
