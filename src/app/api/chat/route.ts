import { extractIntent } from "@/lib/extraction/extract-intent"
import { fetchAll } from "@/lib/pipeline/fetch-all"
import { validateBudget } from "@/lib/pipeline/budget-validator"
import { assembleItinerary } from "@/lib/pipeline/assemble"
import { GoogleGenAI } from "@google/genai"
import { auth } from "@clerk/nextjs/server"
import { saveSearch, updateSearchResult } from "@/lib/db/queries"

/**
 * POST /api/chat
 *
 * Streaming chat endpoint. Runs the pipeline to get structured data,
 * then streams a conversational Gemini summary token-by-token.
 * Ends with a `__DATA__` JSON chunk containing flights/hotels/venues
 * so the frontend can render the rich cards.
 *
 * Body: { prompt: string }
 * Returns: ReadableStream (text/event-stream)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { prompt, userMessage } = body

    if (!prompt || typeof prompt !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'prompt' field" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }

    const { userId } = await auth();

    console.log("[chat] Starting pipeline for prompt:", prompt)

    // Step 1: Run the full pipeline (non-streaming — this fetches real data)
    const tripRequest = await extractIntent(prompt)
    
    // Save the initial search to DB
    const searchId = await saveSearch(prompt, tripRequest as any, userId ?? undefined)
    
    const rawData = await fetchAll(tripRequest)
    const validated = await validateBudget(tripRequest, rawData)
    const itinerary = assembleItinerary(
      tripRequest,
      validated,
      rawData.venues,
      rawData.currencyRates,
      rawData.errors
    )

    // Inject userMessage into itinerary so it persists across all DB updates
    Object.assign(itinerary, { userMessage });

    // Update the DB record with the pipeline success and full itinerary
    await updateSearchResult(searchId, {
      ...itinerary,
      flightCount: itinerary.flights.length,
      hotelCount: itinerary.hotels.length,
      venueCount: itinerary.venues.length,
      destination: itinerary.request.destination.city,
      startDate: itinerary.request.departureDate,
    })

    console.log("[chat] Pipeline complete. Starting Gemini stream...")

    // Step 2: Build summary prompt for Gemini
    const summaryPrompt = buildSummaryPrompt(itinerary)

    // Step 3: Stream the Gemini response + append structured data
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        let fullText = "";
        try {
          // Try streaming with Gemini
          const geminiKey = process.env.GEMINI_API_KEY
          if (geminiKey) {
            const ai = new GoogleGenAI({ apiKey: geminiKey })
            const response = await ai.models.generateContentStream({
              model: "gemini-2.5-flash",
              contents: summaryPrompt,
              config: {
                systemInstruction: `You are Miles, a friendly and knowledgeable AI travel assistant. 
You've just found flights, hotels, and venues for the user's trip. 
ALWAYS start your response with a fun, catchy title for the trip on the first line, formatted exactly like this:
# TITLE: [Fun Trip Title]
(e.g., "# TITLE: Tokyo Neon Adventure" or "# TITLE: Parisian Cafe Tour").

Then leave a blank line and summarize the findings conversationally in 3-4 short paragraphs.
Be enthusiastic but concise. Use emoji sparingly (1-2 max).
Do NOT list every option — just highlight the best 2-3 finds.
Do NOT include prices or links — the rich cards below will show those.
End with a short encouraging line like "Scroll through the options below!"`,
                temperature: 0.7,
                maxOutputTokens: 400,
              },
            })

            for await (const chunk of response) {
              const text = chunk.text
              if (text) {
                fullText += text;
                controller.enqueue(encoder.encode(text))
              }
            }
          } else {
            // Fallback: no Gemini key, just send a static message
            const staticFallbackText = `# TITLE: ${itinerary.request.destination.city} Adventure\n\nGreat news! I found ${itinerary.flights.length} flights, ${itinerary.hotels.length} hotels, and ${itinerary.venues.length} places to visit for your trip to ${itinerary.request.destination.city}. Check out the options below! 🎉`;
            fullText = staticFallbackText;
            controller.enqueue(encoder.encode(staticFallbackText));
          }

          // Step 4: Send structured data as a final delimited JSON chunk
          const dataChunk = `\n\n__DATA__${JSON.stringify(itinerary)}__DATA__`
          controller.enqueue(encoder.encode(dataChunk))

          // Save the generated text to the database
          updateSearchResult(searchId, {
            ...itinerary,
            chatResponse: fullText,
            flightCount: itinerary.flights.length,
            hotelCount: itinerary.hotels.length,
            venueCount: itinerary.venues.length,
            destination: itinerary.request.destination.city,
            startDate: itinerary.request.departureDate,
          }).catch(console.error);

          controller.close()
        } catch (streamError: any) {
          const msg = streamError?.message || String(streamError)
          if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
            console.warn("[chat] Gemini rate limit hit. Falling back to OpenRouter...")
          } else {
            console.error("[chat] Stream error:", streamError)
          }
          
          try {
            const openrouterKey = process.env.OPENROUTER_API_KEY
            if (openrouterKey) {
              const fallbackResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${openrouterKey}`,
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  model: "openrouter/auto",
                  messages: [
                    { role: "system", content: "You are Miles, a friendly AI travel assistant. Start your response with a fun catchy title on the first line formatted exactly like this:\n# TITLE: [Fun Trip Title]\n\nThen leave a blank line and summarize the user's trip conversationally in 3 short paragraphs. Be enthusiastic but concise. Do not include prices or links. End with a short encouraging line." },
                    { role: "user", content: summaryPrompt }
                  ]
                })
              })
              const fallbackData = await fallbackResponse.json()
              const fallbackText = fallbackData.choices?.[0]?.message?.content
              if (fallbackText) {
                fullText = fallbackText;
                controller.enqueue(encoder.encode(fallbackText))
              } else {
                throw new Error("Empty openrouter fallback")
              }
            } else {
              throw new Error("No openrouter key")
            }
          } catch (fallbackError) {
            console.error("[chat] Fallback failed:", fallbackError)
            const staticFallback = `# TITLE: ${itinerary.request.destination.city} Adventure\n\nSorry, I encountered an issue generating the full summary. But I still found your travel data — check below!`;
            controller.enqueue(encoder.encode(staticFallback));
            fullText = staticFallback;
          }
          const dataChunk = `\n\n__DATA__${JSON.stringify(itinerary)}__DATA__`
          controller.enqueue(encoder.encode(dataChunk))

          // Save the fallback text to the database
          updateSearchResult(searchId, {
            ...itinerary,
            chatResponse: fullText,
            flightCount: itinerary.flights.length,
            hotelCount: itinerary.hotels.length,
            venueCount: itinerary.venues.length,
            destination: itinerary.request.destination.city,
            startDate: itinerary.request.departureDate,
          }).catch(console.error);

          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    })
  } catch (error) {
    console.error("[chat] Pipeline failed:", error)
    const message =
      error instanceof Error ? error.message : "Unknown pipeline error"

    return new Response(
      JSON.stringify({
        error: message,
        hint: "Check your API keys in .env.local and try again.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
}

function buildSummaryPrompt(itinerary: any): string {
  const { request, flights, hotels, venues, budget } = itinerary
  const dest = request.destination.city
  const origin = request.origin.city

  const topFlights = flights.slice(0, 3).map((f: any) => 
    `${f.airline}: ${f.origin.iata}→${f.destination.iata}, ${f.price.currency} ${Math.round(f.price.amount)}, ${f.stops === 0 ? 'nonstop' : f.stops + ' stop(s)'}`
  ).join("; ")

  const topHotels = hotels.slice(0, 3).map((h: any) =>
    `${h.name} (${h.stars || '?'}★, ${h.totalPrice.currency} ${Math.round(h.totalPrice.amount)} total)`
  ).join("; ")

  const venueHighlights = venues.slice(0, 4).map((v: any) => v.name).join(", ")

  return `The user wants to travel from ${origin} to ${dest}.
I found ${flights.length} flights, ${hotels.length} hotels, and ${venues.length} places to visit.

Top flights: ${topFlights || "none found"}
Top hotels: ${topHotels || "none found"}  
Notable venues: ${venueHighlights || "none found"}

Budget: ${budget.totalBudget.currency} ${Math.round(budget.totalBudget.amount)}
${budget.warnings.length > 0 ? "Warnings: " + budget.warnings.join(", ") : "Budget looks good!"}

Summarize these findings conversationally for the user.`
}
