import type { AgentUpdate, TripContext } from "./types"
import { intentAgent } from "./intent-agent"
import { flightAgent } from "./flight-agent"
import { hotelAgent } from "./hotel-agent"
import { venueAgent } from "./venue-agent"
import { forexAgent } from "./forex-agent"
import { budgetAgent } from "./budget-agent"
import { itineraryAgent } from "./itinerary-agent"

/**
 * Multi-Agent Orchestrator
 *
 * Coordinates the execution of all agents in the correct order.
 * Takes a user prompt and streams progress updates.
 */
export async function runTripPlanningOrchestrator(
  prompt: string,
  userMessage: string | undefined,
  previousContext: any | undefined,
  onUpdate: (update: AgentUpdate) => void
): Promise<TripContext> {
  
  // 1. Initialize Shared Context
  const ctx: TripContext = {
    userPrompt: prompt,
    userMessage,
    previousContext,
    updates: [],
  }

  // Helper to intercept and store updates
  const handleUpdate = (u: AgentUpdate) => {
    ctx.updates.push(u)
    onUpdate(u)
  }

  // ─── PHASE 1: Intent Extraction ───
  const intentResult = await intentAgent.run(ctx, handleUpdate)
  if (!intentResult.success) {
    return ctx // Abort early if we can't understand the prompt
  }

  // ─── PHASE 2: Parallel Data Scouting ───
  // Run Flights, Hotels, Venues, and Forex concurrently
  await Promise.allSettled([
    flightAgent.run(ctx, handleUpdate),
    hotelAgent.run(ctx, handleUpdate),
    venueAgent.run(ctx, handleUpdate),
    forexAgent.run(ctx, handleUpdate),
  ])

  // ─── PHASE 3: Budget Analysis ───
  // Depends on flights, hotels, and forex
  await budgetAgent.run(ctx, handleUpdate)

  // ─── PHASE 4: Itinerary Planning ───
  // Depends on venues and intent
  await itineraryAgent.run(ctx, handleUpdate)

  return ctx
}
