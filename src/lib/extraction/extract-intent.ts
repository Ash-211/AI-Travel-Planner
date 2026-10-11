import { GoogleGenAI, Schema } from "@google/genai"
import {
  TripRequestSchema,
  getTripRequestJsonSchema,
  type TripRequest,
} from "@/lib/schemas/trip-request"

import { lookupIata } from "@/lib/utils/airports"

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.0-flash"]
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
const OPENROUTER_MODELS = [
  "google/gemini-2.5-flash:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemini-2.5-pro:free",
  "openrouter/auto"
]

const SYSTEM_PROMPT = `You extract travel intent from text into JSON. Output ONLY valid JSON, no explanation.

Required fields:
- origin: {city, iataCode}
- destination: {city, iataCode}
- departureDate: "YYYY-MM-DD"
- totalBudget: {amount: number, currency: "INR"|"USD"|"EUR"|etc}

CRITICAL RULES FOR DEFAULTS:
- If origin is NOT mentioned by the user, default to { "city": "New Delhi", "iataCode": "DEL" } for INR budgets, or { "city": "New York", "iataCode": "JFK" } for USD.
- If departureDate is NOT mentioned, pick a realistic date 7 to 14 days from today.
- If totalBudget is NOT mentioned, assume { "amount": 150000, "currency": "INR" }.

CRITICAL RULES FOR IATA CODES:
- iataCode is MANDATORY for both origin and destination. You MUST always include it.
- You are an expert in global airport codes. Use your knowledge to determine the correct 3-letter IATA code for ANY city in the world.
- If a city has multiple airports, use the MAIN international airport (e.g., Tokyo = NRT, London = LHR, New York = JFK, Chicago = ORD, Osaka = KIX, Paris = CDG, Dubai = DXB, Mumbai = BOM, Delhi = DEL, Bangalore = BLR, Goa = GOI, Bali = DPS).
- NEVER guess or make up codes. If you truly cannot determine the code, use the nearest major airport.

CRITICAL RULES FOR DIETARY CONSTRAINTS:
- CAREFULLY read the user's prompt for ANY mention of diet, food preferences, or restrictions.
- Words like "vegan", "vegetarian", "halal", "kosher", "gluten-free" MUST be captured in dietaryConstraints.
- "I am vegan" → ["vegan"]. "I eat halal" → ["halal"]. "vegetarian and gluten-free" → ["vegetarian", "gluten-free"].
- ONLY return ["none"] if the user does NOT mention ANY dietary preference at all.

Optional fields:
- returnDate: "YYYY-MM-DD"
- subBudgets: {flights?, hotels?, food?, activities?}
- dietaryConstraints: ["vegetarian"|"vegan"|"halal"|"kosher"|"gluten-free"|"none"]
- groupSize: number (default 1)
- roomConfig: {rooms, adults, children}
- hotelStarPreference: 1-5

If the user provides a budget without a currency, assume INR (Indian Rupee).

Today: ${new Date().toISOString().split("T")[0]}`

/**
 * Extract structured travel intent from free text.
 * Strategy: Try Google Gemini first (fastest). If Gemini is down,
 * automatically fall back to OpenRouter (reliable free tier).
 */
export async function extractIntent(prompt: string, previousContext?: any): Promise<TripRequest> {
  let lastError: Error | null = null;
  
  let dynamicSystemPrompt = SYSTEM_PROMPT;
  if (previousContext) {
     dynamicSystemPrompt += `\n\nCRITICAL FOLLOW-UP INSTRUCTIONS:
The user is asking a follow-up question to modify an EXISTING trip. 
Here is the JSON of their PREVIOUS trip request:
${JSON.stringify(previousContext, null, 2)}

You MUST merge the user's new request into this previous context. 
If they just say "find me cheaper hotels", KEEP the origin, destination, and dates exactly the same, but lower the hotel budget.
ONLY change the fields they explicitly ask to change. Retain ALL other fields from the previous context.`
  }

  // --- ATTEMPT 1: Google Gemini (primary) ---
  const geminiKey = process.env.GEMINI_API_KEY
  if (geminiKey) {
    try {
      const result = await tryGemini(geminiKey, prompt, dynamicSystemPrompt)
      if (result) return result
    } catch (e: any) {
      console.warn("[extraction] Primary Gemini key failed. Trying fallback key...")
      lastError = e;
      
      const geminiFallback = process.env.GEMINI_API_KEY_FALLBACK
      if (geminiFallback) {
        try {
          const fallbackResult = await tryGemini(geminiFallback, prompt, dynamicSystemPrompt)
          if (fallbackResult) return fallbackResult
        } catch (fallbackErr: any) {
          console.warn("[extraction] Fallback Gemini key also failed.")
          lastError = fallbackErr
        }
      }
    }
  }

  // --- ATTEMPT 2: OpenRouter (fallback) ---
  const openrouterKey = process.env.OPENROUTER_API_KEY
  if (openrouterKey) {
    try {
      const result = await tryOpenRouter(openrouterKey, prompt, dynamicSystemPrompt)
      if (result) return result
    } catch (e: any) {
      lastError = e;
    }
  }

  throw lastError || new Error("[extraction] All LLM providers failed. Please check GEMINI_API_KEY or OPENROUTER_API_KEY in .env.local")
}

// ─── Gemini Path ──────────────────────────────────────────────
async function tryGemini(apiKey: string, prompt: string, systemInstruction: string): Promise<TripRequest | null> {
  const ai = new GoogleGenAI({ apiKey })
  let lastGeminiError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[extraction] Trying Gemini ${model} (attempt ${attempt})...`)

        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: getTripRequestJsonSchema() as unknown as Schema,
          }
        })

        const content = response.text
        if (!content) throw new Error("Empty response")

        console.log("[extraction] Gemini raw output:", content)
        return parseAndValidate(content, `Gemini ${model}`)

      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        lastGeminiError = error instanceof Error ? error : new Error(msg)
        if (msg.includes("503") || msg.includes("429") || msg.includes("UNAVAILABLE") || msg.includes("RESOURCE_EXHAUSTED")) {
          console.warn(`[extraction] Gemini ${model} attempt ${attempt} overloaded. ${attempt < 2 ? "Retrying in 3s..." : "Trying next..."}`)
          if (attempt < 2) await sleep(3000)
          continue
        }
        // Non-retryable Gemini error — try next model
        console.warn(`[extraction] Gemini ${model} error: ${msg.substring(0, 150)}`)
        break
      }
    }
  }

  console.warn("[extraction] All Gemini models failed. Falling back to OpenRouter...")
  throw lastGeminiError || new Error("Unknown Gemini error")
}

// ─── OpenRouter Path ──────────────────────────────────────────
async function tryOpenRouter(apiKey: string, prompt: string, systemInstruction: string): Promise<TripRequest | null> {
  let lastOpenRouterError: Error | null = null;
  
  for (const model of OPENROUTER_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[extraction] Trying OpenRouter ${model} (attempt ${attempt})...`)

        const response = await fetch(OPENROUTER_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
            "X-Title": "AI Travel Planner",
          },
          body: JSON.stringify({
            model: model,
            messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: `Parse this trip request into JSON:\n\n${prompt}` },
          ],
          response_format: {
            type: "json_object"
          },
          temperature: 0.1,
          max_tokens: 1024,
        }),
      })

      if (!response.ok) {
        const errorBody = await response.text()
        throw new Error(`OpenRouter ${response.status}: ${errorBody.substring(0, 200)}`)
      }

      const data = await response.json()
      const content = data.choices?.[0]?.message?.content
      if (!content) throw new Error("Empty OpenRouter response")

      // Strip markdown fences if present
      const cleaned = content
        .replace(/^```(?:json)?\s*\n?/gm, "")
        .replace(/\n?```\s*$/gm, "")
        .trim()

      console.log("[extraction] OpenRouter raw output:", cleaned)
      return parseAndValidate(cleaned, "OpenRouter")

      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error)
        if (msg.includes("429") || msg.includes("rate-limited")) {
          console.warn(`[extraction] OpenRouter ${model} attempt ${attempt} rate-limited. ${attempt < 2 ? "Retrying in 3s..." : "Trying next model..."}`)
          if (attempt < 2) await sleep(3000)
          continue
        }
        console.warn(`[extraction] OpenRouter error: ${msg.substring(0, 200)}`)
        lastOpenRouterError = error instanceof Error ? error : new Error(msg)
        break
      }
    }
  }

  throw lastOpenRouterError || new Error("Unknown OpenRouter error")
}

// ─── Shared Helpers ───────────────────────────────────────────
function parseAndValidate(content: string, source: string): TripRequest {
  let raw: unknown;
  let cleaned = content.trim();
  try {
    raw = JSON.parse(cleaned)
  } catch (err) {
    try {
      if (cleaned.endsWith(",")) cleaned = cleaned.slice(0, -1)
      if (cleaned.endsWith(".")) cleaned = cleaned.slice(0, -1)
      
      const unescapedQuotes = (cleaned.match(/[^\\]"/g) || []).length
      const totalQuotes = unescapedQuotes + (cleaned.startsWith('"') ? 1 : 0)
      if (totalQuotes % 2 !== 0) cleaned += '"'
      
      const numOpens = (cleaned.match(/\{/g) || []).length
      const numCloses = (cleaned.match(/\}/g) || []).length
      if (numOpens > numCloses) cleaned += "}".repeat(numOpens - numCloses)
      
      const arrayOpens = (cleaned.match(/\[/g) || []).length
      const arrayCloses = (cleaned.match(/\]/g) || []).length
      if (arrayOpens > arrayCloses) cleaned += "]".repeat(arrayOpens - arrayCloses)

      raw = JSON.parse(cleaned)
      console.log(`[extraction] Auto-repaired truncated JSON from ${source}`)
    } catch {
      throw new Error(`[${source}] Failed to parse JSON: ${content.substring(0, 300)}`)
    }
  }

  // Sanitize and supply robust defaults for partial/minimal user queries (e.g., just "Bali")
  if (typeof raw === "object" && raw !== null) {
    const obj = raw as Record<string, any>
    
    // Default currency & budget
    if (!obj.totalBudget || typeof obj.totalBudget !== "object" || !obj.totalBudget.amount) {
      obj.totalBudget = { amount: 150000, currency: "INR" }
    } else if (!obj.totalBudget.currency) {
      obj.totalBudget.currency = "INR"
    }

    // Resolve origin IATA code
    const curr = (obj.totalBudget.currency || "INR").toUpperCase()
    if (!obj.origin || typeof obj.origin !== "object" || !obj.origin.city) {
      obj.origin = curr === "INR"
        ? { city: "New Delhi", iataCode: "DEL" }
        : curr === "EUR" ? { city: "London", iataCode: "LHR" }
        : { city: "New York", iataCode: "JFK" }
    } else {
      const resolvedIata = lookupIata(obj.origin.iataCode || obj.origin.city)
      if (resolvedIata) {
        obj.origin.iataCode = resolvedIata
      } else if (!obj.origin.iataCode || obj.origin.iataCode.length !== 3) {
        obj.origin.iataCode = curr === "INR" ? "DEL" : "JFK"
      }
    }

    // Resolve destination IATA code
    if (obj.destination && typeof obj.destination === "object" && obj.destination.city) {
      const resolvedDest = lookupIata(obj.destination.iataCode || obj.destination.city)
      if (resolvedDest) {
        obj.destination.iataCode = resolvedDest
      } else if (!obj.destination.iataCode || obj.destination.iataCode.length !== 3) {
        obj.destination.iataCode = "DPS"
      }
    }

    // Default departure date if missing
    if (!obj.departureDate) {
      const d = new Date()
      d.setDate(d.getDate() + 7)
      obj.departureDate = d.toISOString().split("T")[0]
    }
  }

  const result = TripRequestSchema.safeParse(raw)
  if (!result.success) {
    throw new Error(`[${source}] Zod validation failed: ${result.error.message}`)
  }

  console.log(`[extraction] ✓ Successfully extracted intent via ${source}!`)
  return result.data
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
