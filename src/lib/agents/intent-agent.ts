import { extractIntent } from "@/lib/extraction/extract-intent"
import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"

/**
 * Intent Extractor Agent
 * 
 * Parses the user's natural language trip request into a structured
 * TripRequest object using Gemini (primary) or OpenRouter (fallback).
 */
export const intentAgent: Agent = {
  name: "intent",
  description: "Extracts structured travel intent from natural language",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    onUpdate(createUpdate("intent", "started", "🧠 Understanding your trip request..."))

    try {
      const tripRequest = await extractIntent(ctx.userPrompt, ctx.previousContext)
      ctx.tripRequest = tripRequest

      const dest = tripRequest.destination.city
      const origin = tripRequest.origin.city
      const dates = `${tripRequest.departureDate}${tripRequest.returnDate ? ` to ${tripRequest.returnDate}` : ""}`

      onUpdate(createUpdate("intent", "done", `✅ Got it! ${origin} → ${dest} (${dates})`))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("intent", "error", `❌ Could not understand the request: ${msg}`))
      return { success: false, error: msg }
    }
  },
}
