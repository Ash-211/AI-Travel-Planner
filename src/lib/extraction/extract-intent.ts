import {
  TripRequestSchema,
  getTripRequestJsonSchema,
  type TripRequest,
} from "@/lib/schemas/trip-request"

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
const PRIMARY_MODEL = "nex-agi/nex-n2-pro:free"
const FALLBACK_MODEL = "qwen/qwen3-235b-a22b:free"

const EXTRACTION_SYSTEM_PROMPT = `You extract travel intent from text into JSON. Output ONLY valid JSON, no explanation.

Required fields:
- origin: {city, iataCode?} 
- destination: {city, iataCode?}
- departureDate: "YYYY-MM-DD"
- totalBudget: {amount: number, currency: "INR"|"USD"|"EUR"|etc}

Optional fields:
- returnDate: "YYYY-MM-DD"
- subBudgets: {flights?, hotels?, food?, activities?}
- dietaryConstraints: ["vegetarian"|"vegan"|"halal"|"kosher"|"gluten-free"|"none"]
    - Ensure accurate 3-letter IATA codes for airports (e.g., Goa, India is GOI or GOX, NOT GOA which is Genoa).
    - If the user provides a budget without a currency, assume INR (Indian Rupee).
    - If no dietary constraints are mentioned, return ["none"].
- groupSize: number (default 1)
- roomConfig: {rooms, adults, children}
- hotelStarPreference: 1-5

IATA codes: DEL=Delhi, GOA=Goa, BOM=Mumbai, BLR=Bangalore, CCU=Kolkata, MAA=Chennai, HYD=Hyderabad, JFK=NewYork, LHR=London, CDG=Paris, DXB=Dubai, SIN=Singapore

Today: ${new Date().toISOString().split("T")[0]}`

/**
 * Call OpenRouter to extract structured travel intent from free text.
 * Tries primary model, falls back to secondary if it fails.
 * Defensive parsing: strip markdown fences → JSON.parse → Zod.parse
 */
export async function extractIntent(prompt: string): Promise<TripRequest> {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error(
      "[extraction] OPENROUTER_API_KEY not set. Cannot extract intent."
    )
  }

  // Try primary model, fallback to secondary
  const models = [PRIMARY_MODEL, FALLBACK_MODEL]
  let lastError: Error | null = null

  for (const model of models) {
    try {
      console.log(`[extraction] Trying model: ${model}`)
      const result = await callModel(apiKey, model, prompt)
      return result
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      console.warn(`[extraction] Model ${model} failed: ${lastError.message}`)
    }
  }

  throw lastError || new Error("[extraction] All models failed")
}

async function callModel(
  apiKey: string,
  model: string,
  prompt: string
): Promise<TripRequest> {
  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer":
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      "X-Title": "AI Travel Planner",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Parse this trip request into JSON:\n\n${prompt}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "trip_request",
          strict: false,
          schema: getTripRequestJsonSchema(),
        },
      },
      temperature: 0.1,
      max_tokens: 1024, // ensure enough space for output
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`OpenRouter API error ${response.status}: ${errorBody}`)
  }

  const data = await response.json()

  if (!data.choices?.[0]?.message?.content) {
    throw new Error("Empty response from OpenRouter")
  }

  const content = data.choices[0].message.content

  // Defensive: strip markdown code fences if present
  const cleaned = content
    .replace(/^```(?:json)?\s*\n?/gm, "")
    .replace(/\n?```\s*$/gm, "")
    .trim()

  let raw: unknown
  try {
    raw = JSON.parse(cleaned)
  } catch {
    throw new Error(
      `Failed to parse LLM output as JSON: ${cleaned.substring(0, 300)}`
    )
  }

  // Zod validation
  const result = TripRequestSchema.safeParse(raw)
  if (!result.success) {
    throw new Error(
      `LLM output failed Zod validation: ${result.error.message}`
    )
  }

  return result.data
}
