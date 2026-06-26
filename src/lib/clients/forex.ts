const ACCESS_KEY = process.env.EXCHANGERATE_ACCESS_KEY
const API_URL = "http://api.exchangeratesapi.io/v1/latest"

// In-memory cache: rates expire after 1 hour
let cachedRates: Record<string, number> | null = null
let cacheSource: string = ""
let cacheExpiry: number = 0
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

// Promise lock to prevent Cache Stampede (429 errors)
let fetchPromise: Promise<Record<string, number>> | null = null;

/**
 * Fetch latest exchange rates from exchangeratesapi.io.
 * Caches results in-memory for 1 hour.
 */
export async function getExchangeRates(
  baseCurrency: string = "EUR" // Free tier of exchangeratesapi.io forces EUR as base
): Promise<Record<string, number>> {
  // Check cache
  const now = Date.now()
  if (cachedRates && cacheSource === baseCurrency && now < cacheExpiry) {
    return cachedRates
  }

  // If a fetch is already in progress, wait for it instead of spamming the API
  if (fetchPromise) {
    return fetchPromise;
  }

  if (!ACCESS_KEY) {
    console.warn(
      "[forex] No EXCHANGERATE_ACCESS_KEY — returning empty rates"
    )
    return {}
  }

  fetchPromise = (async () => {
    try {
      const url = new URL(API_URL)
      url.searchParams.set("access_key", ACCESS_KEY)
      url.searchParams.set("base", baseCurrency)

      const response = await fetch(url.toString())

      if (!response.ok) {
        console.error(`[forex] API failed: ${response.status}`)
        return cachedRates ?? {}
      }

      const data = await response.json()

      if (data.success === false) {
        console.error("[forex] API error:", data.error)
        return cachedRates ?? {}
      }

      const rates = data.rates || {}
      cachedRates = rates
      cacheSource = baseCurrency
      cacheExpiry = now + CACHE_TTL_MS

      return rates
    } catch (error) {
      console.error("[forex] Fetch failed:", error)
      return cachedRates ?? {}
    } finally {
      fetchPromise = null; // Clear the lock when done
    }
  })();

  return fetchPromise;
}

/**
 * Convert an amount from one currency to another using cached rates.
 */
export async function convert(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): Promise<number> {
  if (fromCurrency === toCurrency) return amount

  const rates = await getExchangeRates("EUR")

  const fromRate = fromCurrency === "EUR" ? 1 : rates[fromCurrency]
  const toRate = toCurrency === "EUR" ? 1 : rates[toCurrency]

  if (!fromRate || !toRate) {
    console.warn(
      `[forex] Missing rate for ${fromCurrency} or ${toCurrency} — returning unconverted`
    )
    return amount
  }

  // Convert: amount in FROM → EUR → TO
  return (amount / fromRate) * toRate
}

/**
 * Format a price with currency symbol.
 */
export function formatPrice(amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
  }
  const symbol = symbols[currency] || currency + " "
  return `${symbol}${Math.round(amount).toLocaleString()}`
}
