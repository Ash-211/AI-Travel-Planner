const ACCESS_KEY = process.env.EXCHANGERATE_ACCESS_KEY
const API_URL = "https://api.apilayer.com/exchangerates_data/latest"

// In-memory cache: rates expire after 1 hour
let cachedRates: Record<string, number> | null = null
let cacheSource: string = ""
let cacheExpiry: number = 0
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

/**
 * Fetch latest exchange rates from exchangerate.host via APILayer.
 * Caches results in-memory for 1 hour.
 */
export async function getExchangeRates(
  baseCurrency: string = "USD"
): Promise<Record<string, number>> {
  // Check cache
  const now = Date.now()
  if (cachedRates && cacheSource === baseCurrency && now < cacheExpiry) {
    return cachedRates
  }

  if (!ACCESS_KEY) {
    console.warn(
      "[forex] No EXCHANGERATE_ACCESS_KEY — returning empty rates"
    )
    return {}
  }

  try {
    const url = new URL(API_URL)
    url.searchParams.set("base", baseCurrency)

    const response = await fetch(url.toString(), {
      headers: {
        apikey: ACCESS_KEY,
      },
    })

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
  }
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

  const rates = await getExchangeRates("USD")

  const fromRate = fromCurrency === "USD" ? 1 : rates[fromCurrency]
  const toRate = toCurrency === "USD" ? 1 : rates[toCurrency]

  if (!fromRate || !toRate) {
    console.warn(
      `[forex] Missing rate for ${fromCurrency} or ${toCurrency} — returning unconverted`
    )
    return amount
  }

  // Convert: amount in FROM → USD → TO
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
