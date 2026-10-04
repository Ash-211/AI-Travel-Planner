import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"
import { validateBudget } from "@/lib/pipeline/budget-validator"
import type { ValidatedResult } from "@/lib/pipeline/budget-validator"

/**
 * Budget Analyst Agent
 *
 * Validates the budget constraints against the fetched flights and hotels,
 * converts all prices to the user's currency, scores them, and generates
 * smart budget advice.
 */
export const budgetAgent: Agent = {
  name: "budget",
  description: "Analyzes costs and ensures the trip fits your budget",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest || !ctx.flights || !ctx.hotels || !ctx.venues) {
      return { success: false, error: "Missing required data for budget analysis" }
    }

    onUpdate(createUpdate("budget", "started", `💰 Analyzing costs and budget...`))

    try {
      const rawData = {
        flights: ctx.flights,
        hotels: ctx.hotels,
        venues: ctx.venues,
        currencyRates: ctx.currencyRates || {},
        errors: ctx.fetchErrors || [],
      }

      const validated: ValidatedResult = await validateBudget(ctx.tripRequest, rawData)
      
      // Update context with scored/filtered data
      ctx.flights = validated.flights
      ctx.hotels = validated.hotels
      ctx.budget = validated.budget

      // Generate smart budget advice (simple rule-based for now, can be LLM later)
      const advice: string[] = []
      if (validated.budget.warnings.length > 0) {
        advice.push(...validated.budget.warnings)
      }
      
      if (ctx.flights.length > 0 && ctx.flights[0].price.amount > (ctx.tripRequest.totalBudget.amount * 0.6)) {
        advice.push(`💡 Flights are taking up over 60% of your budget. Consider flexible dates or a nearby airport.`)
      }

      if (ctx.hotels.length > 0 && ctx.hotels[0].totalPrice.amount > (ctx.tripRequest.totalBudget.amount * 0.4)) {
         advice.push(`💡 Hotels are quite expensive for this destination. We prioritized budget options.`)
      }

      ctx.budgetAdvice = advice

      let msg = "✅ Budget analysis complete"
      if (validated.budget.warnings.length > 0) msg += " (with warnings)"
      
      onUpdate(createUpdate("budget", "done", msg))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("budget", "error", `❌ Budget analysis failed: ${msg}`))
      return { success: false, error: msg }
    }
  },
}
