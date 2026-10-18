import { GoogleGenAI } from "@google/genai"
import { auth } from "@clerk/nextjs/server"
import { saveSearch, updateSearchResult } from "@/lib/db/queries"
import { runTripPlanningOrchestrator } from "@/lib/agents/orchestrator"
import { assembleItinerary } from "@/lib/pipeline/assemble"
import { distillItineraryContext } from "@/lib/utils/context-distiller"

/**
 * Classify whether a user message is a new trip planning request
 * or a conversational follow-up question about an existing trip.
 */
async function classifyIntent(
  userMessage: string,
  previousContext: any | null
): Promise<"new_trip" | "follow_up"> {
  // If there's no previous context, it's always a new trip
  if (!previousContext) return "new_trip"

  // ─── FAST KEYWORD PRE-CLASSIFIER (no API call needed) ───
  // Catches obviously conversational follow-ups without burning an API call.
  // Only the LLM can handle ambiguous cases like "what about Paris?" (new trip or follow-up?)
  const lower = userMessage.toLowerCase().trim()
  const followUpPatterns = [
    /^(what|how|tell|show|any|are there|is there|can you|could you|do you|what's|how's|where)/,
    /\b(nightlife|restaurants?|food|weather|activities|things to do|places to visit|beaches?|temples?|culture|shopping|safety|transport|visa|packing|tips|recommend|suggestion|budget|hotel|flight|cheaper|expensive|luxury|itinerary|schedule|plan)\b/,
    /\b(more about|more info|tell me|what about the|how about the|what else|anything else)\b/,
    /\?$/, // ends with a question mark
  ]
  const newTripPatterns = [
    /\b(plan a trip|new trip|i want to go to|take me to|book a trip|let's go to|i'd like to visit)\b/,
    /\b(fly me to|travel to|trip to)\b.*\b(from)\b/,
  ]
  
  const looksLikeFollowUp = followUpPatterns.some(p => p.test(lower))
  const looksLikeNewTrip = newTripPatterns.some(p => p.test(lower))
  
  // If it clearly looks like a follow-up and NOT a new trip, skip the API call
  if (looksLikeFollowUp && !looksLikeNewTrip) {
    console.log(`[classify] Fast pre-classifier: "${userMessage}" → follow_up (keyword match)`)
    return "follow_up"
  }

  // ─── LLM CLASSIFIER (for ambiguous cases) ───
  const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-2.0-flash"]
  const keys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_FALLBACK].filter(Boolean) as string[]
  const pastDest = previousContext?.request?.destination?.city || previousContext?.destination?.city || "unknown"

  for (const model of GEMINI_MODELS) {
    for (const key of keys) {
      try {
        const ai = new GoogleGenAI({ apiKey: key })
        const response = await ai.models.generateContent({
          model,
          contents: `You are an intent classifier. The user is in a travel planning chat.
They previously planned a trip to: ${pastDest}.

Their new message is: "${userMessage}"

Classify this message as EXACTLY one of:
- "new_trip" — if the user is asking to plan a completely NEW trip to a different destination, or starting fresh
- "follow_up" — if the user is asking a follow-up question about the EXISTING trip (e.g. nightlife, restaurants, weather, what to wear, tips, recommendations, more details, changes to the current plan)

Reply with ONLY "new_trip" or "follow_up". Nothing else.`,
          config: {
            temperature: 0,
            maxOutputTokens: 10,
          },
        })

        const classification = response.text?.trim().toLowerCase()
        console.log(`[classify] User msg: "${userMessage}" → ${classification} (via ${model})`)

        if (classification?.includes("follow_up")) return "follow_up"
        return "new_trip"
      } catch (err: any) {
        console.warn(`[classify] ${model} with key failed:`, err?.message || err)
      }
    }
  }

  // OpenRouter fallback for classifier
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
            { role: "system", content: "You are an intent classifier. The user is in a travel planning chat. They previously planned a trip to: " + pastDest + ".\nClassify their new message as EXACTLY one of:\n- 'new_trip'\n- 'follow_up'\nReply with ONLY 'new_trip' or 'follow_up'." },
            { role: "user", content: userMessage }
          ]
        })
      })
      const fallbackData = await fallbackResponse.json()
      const fallbackText = fallbackData.choices?.[0]?.message?.content?.trim().toLowerCase()
      if (fallbackText?.includes("follow_up")) return "follow_up"
      return "new_trip"
    }
  } catch (fallbackError) {
    console.error("[classify] OpenRouter classification failed:", fallbackError)
  }

  return "follow_up"
}

/**
 * Handle a conversational follow-up question using the distilled trip context and recent chat history.
 */
async function handleFollowUp(
  userMessage: string,
  previousContext: any,
  chatHistory: { role: string; content: string }[] | undefined,
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder
) {
  const distilled = distillItineraryContext(previousContext)
  const dest = distilled.destination

  // Format recent chat turns (sliding window of last 6 messages)
  let conversationBlock = ""
  if (Array.isArray(chatHistory) && chatHistory.length > 0) {
    const recent = chatHistory
      .slice(-6)
      .map((m) => `${m.role === "user" ? "User" : "Miles"}: ${m.content.trim()}`)
      .filter((line) => line.length > 6)
      .join("\n")
    if (recent) {
      conversationBlock = `\n\n=== RECENT CONVERSATION HISTORY ===\n${recent}\n====================================\n`
    }
  }

  const systemPrompt = `You are Miles, a friendly and knowledgeable AI travel assistant.
The user is planning a trip to ${dest}.

=== CURRENT TRIP PLAN & SOURCED RECOMMENDATIONS ===
${distilled.manifestMarkdown}
===================================================
${conversationBlock}
The user is asking a follow-up question or request about this trip.
Guidelines:
1. Ground your answer in the specific hotels, restaurants, venues, and day plan listed above whenever relevant. For example, if the user asks "which of these are pure veg?" or "what restaurant should I visit?", inspect the places in the recommendations above first, indicate whether they offer vegetarian/vegan options, and then mention additional well-known spots in ${dest} if needed.
2. Be conversational, enthusiastic, and concise (2-3 short paragraphs max).
3. Use clean Markdown formatting: **bold** key places and use clean bullet points for lists.
4. Do NOT re-plan the entire trip or output JSON card markers like __DATA__. Just answer their specific question naturally.`

  const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-2.0-flash"]
  const keys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_FALLBACK].filter(Boolean) as string[]

  for (const model of GEMINI_MODELS) {
    for (const key of keys) {
      try {
        const ai = new GoogleGenAI({ apiKey: key })
        const response = await ai.models.generateContentStream({
          model,
          contents: userMessage,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.8,
          },
        })

        let hasChunk = false
        for await (const chunk of response) {
          const text = chunk.text
          if (text) {
            hasChunk = true
            controller.enqueue(encoder.encode(text))
          }
        }
        if (hasChunk) return; // Success!
      } catch (err: any) {
        console.warn(`[followup] ${model} with key failed:`, err?.message || err)
      }
    }
  }

  // Fallback to OpenRouter
  try {
    const openrouterKey = process.env.OPENROUTER_API_KEY
    if (openrouterKey) {
      const fallbackResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openrouterKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openrouter/auto",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
        }),
      })
      const fallbackData = await fallbackResponse.json()
      const fallbackText = fallbackData.choices?.[0]?.message?.content
      if (fallbackText) {
        controller.enqueue(encoder.encode(fallbackText))
        return
      }
    }
  } catch (fallbackError) {
    console.error("[followup] OpenRouter failed:", fallbackError)
  }

  controller.enqueue(
    encoder.encode("Sorry, I'm having trouble answering right now. Could you try asking again in a moment?")
  )
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { prompt, userMessage, previousContext, chatHistory } = body

    if (!prompt || typeof prompt !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'prompt' field" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }

    const { userId } = await auth()
    
    // ─── STEP 0: Classify Intent ───
    const intentType = await classifyIntent(userMessage || prompt, previousContext)
    
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        
        // ─── FOLLOW-UP PATH ───
        if (intentType === "follow_up" && previousContext) {
          await handleFollowUp(userMessage || prompt, previousContext, chatHistory, controller, encoder)
          controller.close()
          return
        }

        // ─── NEW TRIP PATH ───
        let searchId: string | undefined;
        let finalItinerary: any = null;

        // 1. Run the Multi-Agent Orchestrator
        const ctx = await runTripPlanningOrchestrator(prompt, userMessage, previousContext, (update) => {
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
        const summaryPrompt = buildSummaryPrompt(finalItinerary)
        const summaryModels = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-2.0-flash"]
        const summaryKeys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_FALLBACK].filter(Boolean) as string[]
        let streamSuccess = false

        for (const model of summaryModels) {
          if (streamSuccess) break
          for (const key of summaryKeys) {
            try {
              const ai = new GoogleGenAI({ apiKey: key })
              const response = await ai.models.generateContentStream({
                model,
                contents: summaryPrompt,
                config: {
                  systemInstruction: `You are Miles, a friendly AI travel assistant. 
ALWAYS start your response with a fun, catchy title for the trip on the first line:
# TITLE: [Fun Trip Title]

Then leave a blank line and summarize the findings conversationally in 2-3 short paragraphs.
Be enthusiastic but concise. Highlight key finds with formatting like bold (**bold**) and clean bullet points.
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
              if (fullText.trim()) {
                streamSuccess = true
                break
              }
            } catch (streamError: any) {
              console.warn(`[chat] Summary ${model} with key failed:`, streamError?.message || streamError)
            }
          }
        }

        // OpenRouter fallback if all Gemini models failed
        if (!streamSuccess && !fullText.trim()) {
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
        if (searchId) {
          finalItinerary.searchId = searchId;
        }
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
