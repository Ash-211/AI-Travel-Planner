import type { Agent, AgentResult, AgentUpdate, TripContext } from "./types"
import { createUpdate } from "./types"
import { getExchangeRates } from "@/lib/clients/forex"

/**
 * Forex Agent
 *
 * Fetches live currency exchange rates so all prices
 * can be converted to the user's budget currency.
 */
export const forexAgent: Agent = {
  name: "forex",
  description: "Fetches live currency exchange rates",

  async run(ctx: TripContext, onUpdate: (u: AgentUpdate) => void): Promise<AgentResult> {
    if (!ctx.tripRequest) return { success: false, error: "No trip request" }

    onUpdate(createUpdate("forex", "started", `💱 Fetching exchange rates for ${ctx.tripRequest.totalBudget.currency}...`))

    try {
      ctx.currencyRates = await getExchangeRates(ctx.tripRequest.totalBudget.currency)
      onUpdate(createUpdate("forex", "done", `✅ Got live exchange rates`))
      return { success: true }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      onUpdate(createUpdate("forex", "error", `⚠️ Exchange rate fetch failed, using defaults`))
      ctx.currencyRates = {}
      return { success: false, error: msg }
    }
  },
}
