import { GoogleGenAI } from "@google/genai"
import type { Agent, AgentResult, AgentUpdate, TripContext, DayPlan, TimeSlot } from "./types"
import { createUpdate } from "./types"

/**
 * Itinerary Planner Agent
 *
 * Uses Gemini to generate a structured day-by-day itinerary based on the
 * fetched flights, hotels, and venues.
 */
export const itineraryAgent: Agent = {
  name: "itinerary",
  description: "Plans your daily activities and timeline",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest || !ctx.venues || ctx.venues.length === 0) {
      return { success: false, error: "Missing data for itinerary planning" }
    }

    onUpdate(createUpdate("itinerary", "started", `📅 Planning your daily itinerary...`))

    const geminiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_FALLBACK
    if (!geminiKey) {
      onUpdate(createUpdate("itinerary", "error", `❌ Missing Gemini API key for itinerary generation`))
      return { success: false, error: "Missing API key" }
    }

    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey })
      
      const req = ctx.tripRequest
      const dest = req.destination.city
      
      // Calculate trip duration (default to 3 days if not specified)
      let numDays = 3
      if (req.returnDate && req.departureDate) {
         const start = new Date(req.departureDate)
         const end = new Date(req.returnDate)
         const diffTime = Math.abs(end.getTime() - start.getTime())
         numDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
      } else {
         const promptMatch = (ctx.userPrompt || "").match(/(\d+)\s*(?:days?|nights?)/i)
         if (promptMatch) {
            numDays = parseInt(promptMatch[1], 10)
         }
      }
      
      // Allow multi-day trips up to 14 days
      numDays = Math.min(Math.max(numDays, 1), 14)

      // Prepare context for the LLM
      const venueContext = ctx.venues.map(v => 
        `- ${v.name} (${v.types[0] || 'Venue'}): ${v.rating ? v.rating + '⭐' : ''}`
      ).join("\n")
      
      const hotelContext = ctx.hotels && ctx.hotels.length > 0 
        ? `Top hotel recommendation: ${ctx.hotels[0].name}` 
        : "No specific hotel selected yet."

      const prompt = `You are an expert travel planner. Create a realistic ${numDays}-day itinerary for a trip to ${dest}.
      
      Trip Details:
      - Start Date: ${req.departureDate}
      - Duration: ${numDays} days
      - Travelers: ${req.groupSize || 1}
      - Dietary: ${req.dietaryConstraints?.join(", ") || "None"}
      
      Available Venues & Activities (Pick from these primarily!):
      ${venueContext}
      
      Hotel Context:
      ${hotelContext}
      
      Format the output as a valid JSON array of DayPlan objects.
      DO NOT wrap the JSON in markdown code blocks, output ONLY the raw JSON array.
      
      Example shape:
      [
        {
          "day": 1,
          "date": "2026-07-15",
          "title": "Arrival and Exploring Downtown",
          "slots": [
            { "time": "02:00 PM", "activity": "Check into hotel", "category": "hotel" },
            { "time": "04:00 PM", "activity": "Visit Central Park", "category": "sightseeing", "venueName": "Central Park" }
          ]
        }
      ]
      
      Rules:
      1. Create exactly ${numDays} days.
      2. Spread out activities logically by time of day.
      3. Valid categories: "transport", "sightseeing", "food", "hotel", "free".
      4. Try to link activities to the provided venueNames where applicable.`

      let rawJson = "[]";
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.4,
          }
        })
        rawJson = response.text || "[]";
      } catch (geminiError: any) {
        console.warn("[itinerary-agent] Primary Gemini 2.5 failed, trying 3.5-flash-lite...", geminiError.message);
        try {
          const fallbackRes = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              temperature: 0.4,
            }
          })
          rawJson = fallbackRes.text || "[]";
        } catch (subErr: any) {
          console.warn("[itinerary-agent] Gemini generation failed, trying OpenRouter fallback...", subErr.message);
        const openrouterKey = process.env.OPENROUTER_API_KEY;
        if (!openrouterKey) throw geminiError;

        const fallbackResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openrouterKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "openrouter/auto",
            messages: [{ role: "user", content: prompt }]
          })
        });
        
        if (!fallbackResponse.ok) {
           throw new Error("OpenRouter fallback failed with status: " + fallbackResponse.status);
        }

        const fallbackData = await fallbackResponse.json();
        const textContent = fallbackData.choices?.[0]?.message?.content || "[]";
        
        // Extract JSON array if OpenRouter wrapped it in markdown
        const jsonMatch = textContent.match(/\[\s*\{[\s\S]*\}\s*\]/);
        rawJson = jsonMatch ? jsonMatch[0] : textContent;
        }
      }

      let dayPlan: DayPlan[] = []
      
      try {
        dayPlan = JSON.parse(rawJson)
      } catch (parseErr) {
        console.error("[itinerary-agent] Failed to parse JSON", parseErr, rawJson)
        // Fallback or just empty
        dayPlan = []
      }

      ctx.dayPlan = dayPlan

      onUpdate(createUpdate("itinerary", "done", `✅ Day-by-day itinerary generated!`))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("itinerary", "error", `❌ Itinerary generation failed: ${msg}`))
      return { success: false, error: msg }
    }
  },
}
