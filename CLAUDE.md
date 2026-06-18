# CLAUDE.md — Travel Metasearch App

Context file for agents working in this repo (Antigravity, Claude Code, or any tool that reads this). Read this in full before making architectural changes. If a decision below conflicts with something that seems "better," flag it for discussion rather than silently overriding it — these were already debated.

## What this project is
A premium, personalized travel metasearch web app (Trivago-like, but deeply personalized with editable itineraries). Solo-founder business project, not an academic exercise. Priority: ship a working MVP fast, validate on real trips, then expand scope. Revenue model is affiliate commission on completed bookings — no payment processing, no ads in v1.

## Non-negotiable architectural decisions
- **Hybrid pipeline only.** The LLM is used for one thing: turning a free-text trip request into structured JSON (intent extraction). All budget math, filtering, and validation is deterministic code. Never let the LLM compute totals or make pass/fail budget calls.
- **No full booking flow.** We are not the merchant of record. Every booking action is an affiliate deep-link to the provider's own checkout. Do not build payment processing, anything PCI-scoped, or anything that touches card details.
- **No multi-agent orchestration framework for the core data pipeline** (no CrewAI, no LangGraph). Extract → parallel fetch → validate → render stays one deterministic pipeline. Budget math and geographic clustering are never an LLM's job. A separate, deliberately scoped multi-agent layer exists for itinerary curation — see "Itinerary curation layer" below — don't confuse the two or let agentic patterns creep into the budget/data layer.
- **No scraping live commercial inventory** (flight prices, hotel rooms, restaurant menus). Real APIs/affiliate programs already cover this data; scraping it is against ToS on the major platforms and breaks constantly against anti-bot measures.

## Tech stack (final — don't swap without flagging it)
- **Frontend:** Next.js (App Router) + React + Tailwind + shadcn/ui
- **State:** Zustand — syncs the split-screen UI (itinerary list ↔ map)
- **Interaction:** Framer Motion (panel/card animation), dnd-kit (drag-and-drop itinerary reordering)
- **Map:** Mapbox GL JS only. Use its native pitch / 3D building extrusion / `flyTo()` for the premium feel. **Do not add React Three Fiber or a second WebGL context** unless there's a specific effect Mapbox genuinely can't do — explicitly cut from v1 because syncing two camera systems isn't worth it for a visual sparkle.
- **Backend:** Next.js **Route Handlers** for the core extract → fetch → validate pipeline (it returns/streams JSON to a complex client; it isn't a form mutation). Server Actions are fine for simple mutations (save a swapped hotel, delete an itinerary item) but should not house the core pipeline.
- **Validation:** Zod schemas enforce strict JSON shape on every LLM output before it touches the deterministic pipeline.

## Data sources (final — the caveats are load-bearing, don't skip them)
- **Flights:** Duffel API for live search/pricing (search only, never their checkout). No MAU minimum required.
  - **Do not use Travelpayouts/Aviasales as the primary live search source.** Their real-time Flight Search API requires 50,000+ MAU; below that, it's cached historical price data, not real results. Travelpayouts is fine as a secondary "typical price" signal, and more importantly as the **affiliate deep-link mechanism for the "Book" button** (their marker/deep-link system isn't gated by the MAU rule).
  - Flight booking CTA → Travelpayouts deep-link or an Indian affiliate network (Admitad / vCommission) carrying MakeMyTrip/Cleartrip — never Duffel's own checkout.
- **Hotels:** Booking.com Affiliate API (primary) + Travelpayouts hotel data for comparison. Both are affiliate-native; booking CTA goes through their own links.
- **Trains (India domestic): out of scope for v1.** IRCTC's real API requires a partner/commercial agreement we don't qualify for yet. Surface train options informationally only; deep-link to IRCTC/ConfirmTkt for actual booking. Don't build IRCTC integration until there's a partner conversation worth having.
- **Venues & dietary:** Google Places API (structured fields like `servesVegetarianFood`) as primary, OpenStreetMap Overpass API (`diet:vegetarian/vegan/halal` tags) as a free supplement. This is the actual product differentiator — competitors let the LLM guess at dietary fit; we use real structured data.
- **Currency:** a forex API (e.g. exchangerate.host) — required since the product spans India and international trips from day one.

## Monetization
- v1: affiliate deep-links only. Every result card's "Book" button carries the affiliate ID/marker.
- **Explicitly deferred:** display ads, "sponsored placement" cards. These need advertiser relationships or ad-network traffic minimums that don't exist pre-launch. Don't scaffold ad-slot infrastructure until there's a v2 reason to.

## The core pipeline (build this first, in order)
1. **Extraction:** free-text trip prompt → LLM → Zod-validated JSON (origin, destination, dates, total budget, sub-budgets if given, dietary constraints, group size/room config, hotel star preference).
2. **Parallel fetch:** `Promise.all` across Duffel (flights), Booking.com (hotels), Places/Overpass (dietary-filtered venues).
3. **Budget validator (deterministic, graceful degradation):** filter candidates against constraints. If nothing satisfies all constraints, return the closest matches plus a plain-language explanation of the gap (e.g. "cheapest flight is ₹400 over your cap") — never return an empty result silently.
4. **Render:** validated itinerary → Zustand store → split-screen UI.

## Itinerary curation layer (multi-agent, deliberately scoped)
This is the one place in the system where a real multi-agent pattern belongs, after the deterministic validator has already locked in a valid flight, hotel, and budget envelope. Itinerary sequencing (what order to do things, whether a day feels too packed, whether a restaurant actually fits) is a judgment problem, not an arithmetic one, which is why an LLM agent is the right tool here and nowhere else in the pipeline.

- **Concierge agent:** takes the dietary-filtered venue list, hotel location, and trip dates, and proposes the day-by-day plan. Has real tool access: `check_opening_hours`, `get_weather_forecast`, and a deterministic `optimize_route` tool (geographic clustering is still code — same reasoning as the budget validator, a real nearest-neighbor heuristic beats an LLM eyeballing lat/longs). If a tool call surfaces a conflict ("museum closed Tuesdays"), the agent revises that slot itself before returning a plan.
- **Critic agent:** a separate call, different system prompt, can run on a cheaper model. Reviews the Concierge's plan for pacing and coherence only — budget is still the deterministic validator's job, not the Critic's. Either approves the plan or returns structured feedback for one revision pass (propose → critique → revise, not an open-ended loop).
- **Parallel generation for longer trips:** for trips beyond ~3 days, run the Concierge across day-ranges concurrently (e.g. days 1–3 and 4–6 in parallel), then one continuity pass to merge and smooth the boundary. This is a real latency win, not just agentic theater, so it's worth keeping even outside the portfolio angle.
- **Human-in-the-loop pause:** show the user the flight/hotel options from the deterministic pipeline and wait for a click before the Concierge starts. This is a real state-management feature (not agent-specific) and should exist regardless.
- This layer is intentionally the *only* place agents make decisions. If a future feature seems to need another agent, check first whether it's actually a deterministic problem wearing an agent costume.

## Build phases
1. **(current)** Budget + dietary engine end-to-end for one route, no UI polish — prove the pipeline returns a correct, explainable itinerary for a real trip.
2. Duffel flight search + affiliate deep-link wiring.
3. Booking.com hotel search + affiliate wiring.
4. Split-screen UI — Zustand sync, dnd-kit itinerary, Mapbox (native 3D, no R3F).
5. Itinerary curation layer — Concierge + Critic agents (see "Itinerary curation layer" above). Build only once phases 1–4 work; the deterministic pipeline must be solid before agents are layered on top of it.
6. Expand route/city coverage once the core loop is validated on real trips.

## Guardrails
- Don't add dependencies or external services not listed above without flagging it first.
- Don't build booking/checkout flows, payment handling, or ad infrastructure.
- Don't attempt IRCTC integration.
- Don't add React Three Fiber speculatively.
- The budget validator and geographic clustering are deterministic code, never an LLM call — this applies even inside the itinerary curation layer.
- Agents (Concierge/Critic) only operate inside the itinerary curation layer (phase 5), after the deterministic pipeline has already produced a valid flight/hotel/budget result. Don't introduce agentic decision-making anywhere upstream of that.
