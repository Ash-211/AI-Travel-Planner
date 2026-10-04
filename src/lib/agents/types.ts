import type { TripRequest } from "@/lib/schemas/trip-request"
import type { NormalizedFlight } from "@/lib/schemas/flight"
import type { NormalizedHotel } from "@/lib/schemas/hotel"
import type { NormalizedVenue } from "@/lib/schemas/venue"
import type { BudgetSummary } from "@/lib/schemas/itinerary"

// ─── Agent Update (streamed to frontend as progress) ──────────
export interface AgentUpdate {
  agent: string
  status: "started" | "done" | "error"
  message: string
  timestamp: number
}

// ─── Day-by-Day Itinerary ─────────────────────────────────────
export interface TimeSlot {
  time: string          // e.g. "09:00 AM"
  activity: string      // e.g. "Visit Senso-ji Temple"
  category: "transport" | "sightseeing" | "food" | "hotel" | "free"
  notes?: string        // e.g. "Entry fee: ¥1000"
  venueName?: string    // Links to a venue from our search
}

export interface DayPlan {
  day: number           // 1-indexed
  date: string          // "2026-07-15"
  title: string         // "Arrival & First Impressions"
  slots: TimeSlot[]
}

// ─── Shared Trip Context (all agents read/write) ──────────────
export interface TripContext {
  // ── Input ──
  userPrompt: string
  userMessage?: string
  previousContext?: any

  // ── Phase 1: Intent (IntentAgent) ──
  tripRequest?: TripRequest

  // ── Phase 2: Data (Scout Agents - run in parallel) ──
  flights?: NormalizedFlight[]
  hotels?: NormalizedHotel[]
  venues?: NormalizedVenue[]
  currencyRates?: Record<string, number>
  fetchErrors?: string[]

  // ── Phase 3: Analysis (BudgetAgent) ──
  budget?: BudgetSummary
  budgetAdvice?: string[]

  // ── Phase 4: Planning (ItineraryAgent) ──
  dayPlan?: DayPlan[]

  // ── Phase 5: Summary (SummaryAgent) ──
  summary?: string

  // ── Progress Tracking ──
  updates: AgentUpdate[]
}

// ─── Agent Result ─────────────────────────────────────────────
export interface AgentResult {
  success: boolean
  error?: string
}

// ─── Base Agent Interface ─────────────────────────────────────
export interface Agent {
  name: string
  description: string
  run(ctx: TripContext, onUpdate: (update: AgentUpdate) => void): Promise<AgentResult>
}

// ─── Helper: Create an update event ───────────────────────────
export function createUpdate(
  agent: string,
  status: AgentUpdate["status"],
  message: string
): AgentUpdate {
  return { agent, status, message, timestamp: Date.now() }
}
