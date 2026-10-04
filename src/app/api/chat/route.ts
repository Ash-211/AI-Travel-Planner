import { GoogleGenAI } from "@google/genai"
import { auth } from "@clerk/nextjs/server"
import { saveSearch, updateSearchResult } from "@/lib/db/queries"
import { runTripPlanningOrchestrator } from "@/lib/agents/orchestrator"
import { assembleItinerary } from "@/lib/pipeline/assemble"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { prompt, userMessage, previousContext } = body

    if (!prompt || typeof prompt !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'prompt' field" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }

    const { userId } = await auth()
    
    // We create a stream immediately so the user doesn't wait
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        
        let searchId: string | undefined;
        let finalItinerary: any = null;

        // 1. Run the Multi-Agent Orchestrator
        // We pass a callback that streams updates live to the frontend!
        const ctx = await runTripPlanningOrchestrator(prompt, userMessage, previousContext, (update) => {
          // Stream the update as a specially formatted JSON chunk
          const updateChunk = `__AGENT_UPDATE__${JSON.stringify(update)}__AGENT_UPDATE__\n`
          controller.enqueue(encoder.encode(updateChunk))
        })

        // If the intent agent failed, we abort early
        if (!ctx.tripRequest) {
          controller.enqueue(encoder.encode("\nSorry, I couldn't understand your trip request. Could you rephrase it?"))
          controller.close()
          return
        }

        // Save initial DB record now that we have the intent
        try {
          searchId = await saveSearch(prompt, ctx.tripRequest as any, userId ?? undefined)
        } catch (e) {
          console.error("Failed to save initial search to DB:", e)
        }

        // 2. Assemble the final structured Itinerary object from the Agent Context
        finalItinerary = assembleItinerary(
          ctx.tripRequest,
          {
            flights: ctx.flights || [],
            hotels: ctx.hotels || [],
            budget: ctx.budget || {
              totalBudget: ctx.tripRequest.totalBudget,
              flightsCheapest: null,
              hotelsCheapestTotal: null,
              remaining: null,
              warnings: ["Budget calculation failed"],
            },
          },
          ctx.venues || [],
          ctx.currencyRates || {},
          ctx.fetchErrors || []
        )
        
        // Inject new Agent data into the itinerary so the frontend can render it
        finalItinerary.dayPlan = ctx.dayPlan || []
        finalItinerary.budgetAdvice = ctx.budgetAdvice || []
        finalItinerary.userMessage = userMessage

        // 3. Generate the final conversational summary using Gemini (or fallback)
        let fullText = ""
        try {
          const geminiKey = process.env.GEMINI_API_KEY
          if (geminiKey) {
            const ai = new GoogleGenAI({ apiKey: geminiKey })
            const summaryPrompt = buildSummaryPrompt(finalItinerary)
            
            const response = await ai.models.generateContentStream({
              model: "gemini-2.5-flash",
              contents: summaryPrompt,
              config: {
                systemInstruction: `You are Miles, a friendly AI travel assistant. 
ALWAYS start your response with a fun, catchy title for the trip on the first line:
# TITLE: [Fun Trip Title]

Then leave a blank line and summarize the findings conversationally in 2-3 short paragraphs.
Be enthusiastic but concise. Do NOT list every option — just highlight the best finds.
Do NOT include prices or links — the rich cards will show those.`,
                temperature: 0.7,
              },
            })

            for await (const chunk of response) {
              const text = chunk.text
              if (text) {
                fullText += text
                controller.enqueue(encoder.encode(text))
              }
            }
          }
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
                    { role: "system", content: "You are Miles, a friendly AI travel assistant. Start your response with a fun catchy title on the first line formatted exactly like this:\n# TITLE: [Fun Trip Title]\n\nThen summarize the trip conversationally in 2 paragraphs." },
                    { role: "user", content: buildSummaryPrompt(finalItinerary) }
                  ]
                })
              })
              const fallbackData = await fallbackResponse.json()
              const fallbackText = fallbackData.choices?.[0]?.message?.content
              if (fallbackText) {
                fullText = fallbackText
                controller.enqueue(encoder.encode(fallbackText))
              }
            }
          } catch (fallbackError) {
             const staticFallback = `# TITLE: ${finalItinerary.request.destination.city} Adventure\n\nHere are your trip details!`
             controller.enqueue(encoder.encode(staticFallback))
             fullText = staticFallback
          }
        }

        // 4. Send the structured data chunk at the very end
        const dataChunk = `\n\n__DATA__${JSON.stringify(finalItinerary)}__DATA__`
        controller.enqueue(encoder.encode(dataChunk))

        // 5. Update DB with final results
        if (searchId) {
          updateSearchResult(searchId, {
            ...finalItinerary,
            chatResponse: fullText,
            flightCount: finalItinerary.flights.length,
            hotelCount: finalItinerary.hotels.length,
            venueCount: finalItinerary.venues.length,
            destination: finalItinerary.request.destination.city,
            startDate: finalItinerary.request.departureDate,
          }).catch(console.error)
        }

        controller.close()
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
    return new Response(
      JSON.stringify({ error: "Unknown pipeline error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }
}

function buildSummaryPrompt(itinerary: any): string {
  const { request, flights, hotels, venues, budget } = itinerary
  const dest = request.destination.city
  
  return `The user wants to travel to ${dest}.
I found ${flights.length} flights, ${hotels.length} hotels, and ${venues.length} places to visit.
Budget: ${budget.totalBudget.currency} ${Math.round(budget.totalBudget.amount)}
Summarize these findings conversationally.`
}
