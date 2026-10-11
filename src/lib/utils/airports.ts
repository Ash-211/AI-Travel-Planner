/**
 * Airport and Gateway Hub Directory
 * Provides comprehensive IATA resolution and nearest international gateway routing.
 */

export interface AirportInfo {
  iata: string
  city: string
  country: string
  isHub?: boolean
  gatewayHub?: string // IATA code of nearest major international hub if this is a regional airport
}

export const AIRPORT_DATABASE: Record<string, AirportInfo> = {
  // --- Indian Regional & Major Airports ---
  IXU: { iata: "IXU", city: "Chhatrapati Sambhajinagar", country: "IN", gatewayHub: "BOM" },
  BOM: { iata: "BOM", city: "Mumbai", country: "IN", isHub: true },
  DEL: { iata: "DEL", city: "New Delhi", country: "IN", isHub: true },
  BLR: { iata: "BLR", city: "Bengaluru", country: "IN", isHub: true },
  HYD: { iata: "HYD", city: "Hyderabad", country: "IN", isHub: true },
  MAA: { iata: "MAA", city: "Chennai", country: "IN", isHub: true },
  CCU: { iata: "CCU", city: "Kolkata", country: "IN", isHub: true },
  AMD: { iata: "AMD", city: "Ahmedabad", country: "IN", isHub: true, gatewayHub: "BOM" },
  PNQ: { iata: "PNQ", city: "Pune", country: "IN", gatewayHub: "BOM" },
  GOI: { iata: "GOI", city: "Goa (Dabolim)", country: "IN", gatewayHub: "BOM" },
  GOX: { iata: "GOX", city: "Goa (Mopa)", country: "IN", gatewayHub: "BOM" },
  JAI: { iata: "JAI", city: "Jaipur", country: "IN", gatewayHub: "DEL" },
  COK: { iata: "COK", city: "Kochi", country: "IN", isHub: true, gatewayHub: "BLR" },
  TRV: { iata: "TRV", city: "Thiruvananthapuram", country: "IN", gatewayHub: "BLR" },
  LKO: { iata: "LKO", city: "Lucknow", country: "IN", gatewayHub: "DEL" },
  IXC: { iata: "IXC", city: "Chandigarh", country: "IN", gatewayHub: "DEL" },
  IDR: { iata: "IDR", city: "Indore", country: "IN", gatewayHub: "BOM" },
  NAG: { iata: "NAG", city: "Nagpur", country: "IN", gatewayHub: "BOM" },
  VNS: { iata: "VNS", city: "Varanasi", country: "IN", gatewayHub: "DEL" },
  ATQ: { iata: "ATQ", city: "Amritsar", country: "IN", gatewayHub: "DEL" },
  PAT: { iata: "PAT", city: "Patna", country: "IN", gatewayHub: "DEL" },
  BHO: { iata: "BHO", city: "Bhopal", country: "IN", gatewayHub: "DEL" },
  STV: { iata: "STV", city: "Surat", country: "IN", gatewayHub: "BOM" },
  BDQ: { iata: "BDQ", city: "Vadodara", country: "IN", gatewayHub: "BOM" },
  CJB: { iata: "CJB", city: "Coimbatore", country: "IN", gatewayHub: "BLR" },
  VTZ: { iata: "VTZ", city: "Visakhapatnam", country: "IN", gatewayHub: "HYD" },
  IXR: { iata: "IXR", city: "Ranchi", country: "IN", gatewayHub: "CCU" },
  GAU: { iata: "GAU", city: "Guwahati", country: "IN", gatewayHub: "CCU" },
  BBI: { iata: "BBI", city: "Bhubaneswar", country: "IN", gatewayHub: "CCU" },
  IXB: { iata: "IXB", city: "Bagdogra", country: "IN", gatewayHub: "CCU" },
  IXE: { iata: "IXE", city: "Mangalore", country: "IN", gatewayHub: "BLR" },
  SXR: { iata: "SXR", city: "Srinagar", country: "IN", gatewayHub: "DEL" },
  IXL: { iata: "IXL", city: "Leh", country: "IN", gatewayHub: "DEL" },
  UDR: { iata: "UDR", city: "Udaipur", country: "IN", gatewayHub: "DEL" },
  JDH: { iata: "JDH", city: "Jodhpur", country: "IN", gatewayHub: "DEL" },

  // --- Americas ---
  GIG: { iata: "GIG", city: "Rio de Janeiro", country: "BR", isHub: true },
  SDU: { iata: "SDU", city: "Rio de Janeiro (Santos Dumont)", country: "BR", gatewayHub: "GIG" },
  GRU: { iata: "GRU", city: "São Paulo", country: "BR", isHub: true },
  EZE: { iata: "EZE", city: "Buenos Aires", country: "AR", isHub: true },
  SCL: { iata: "SCL", city: "Santiago", country: "CL", isHub: true },
  BOG: { iata: "BOG", city: "Bogota", country: "CO", isHub: true },
  LIM: { iata: "LIM", city: "Lima", country: "PE", isHub: true },
  JFK: { iata: "JFK", city: "New York", country: "US", isHub: true },
  EWR: { iata: "EWR", city: "Newark", country: "US", isHub: true },
  LGA: { iata: "LGA", city: "New York (LaGuardia)", country: "US", gatewayHub: "JFK" },
  LAX: { iata: "LAX", city: "Los Angeles", country: "US", isHub: true },
  SFO: { iata: "SFO", city: "San Francisco", country: "US", isHub: true },
  ORD: { iata: "ORD", city: "Chicago", country: "US", isHub: true },
  MIA: { iata: "MIA", city: "Miami", country: "US", isHub: true },
  DFW: { iata: "DFW", city: "Dallas", country: "US", isHub: true },
  ATL: { iata: "ATL", city: "Atlanta", country: "US", isHub: true },
  SEA: { iata: "SEA", city: "Seattle", country: "US", isHub: true },
  BOS: { iata: "BOS", city: "Boston", country: "US", isHub: true },
  YYZ: { iata: "YYZ", city: "Toronto", country: "CA", isHub: true },
  YVR: { iata: "YVR", city: "Vancouver", country: "CA", isHub: true },
  MEX: { iata: "MEX", city: "Mexico City", country: "MX", isHub: true },
  CUN: { iata: "CUN", city: "Cancun", country: "MX", isHub: true },

  // --- Europe ---
  LHR: { iata: "LHR", city: "London (Heathrow)", country: "GB", isHub: true },
  LGW: { iata: "LGW", city: "London (Gatwick)", country: "GB", isHub: true },
  STN: { iata: "STN", city: "London (Stansted)", country: "GB", gatewayHub: "LHR" },
  CDG: { iata: "CDG", city: "Paris (Charles de Gaulle)", country: "FR", isHub: true },
  ORY: { iata: "ORY", city: "Paris (Orly)", country: "FR", gatewayHub: "CDG" },
  FCO: { iata: "FCO", city: "Rome (Fiumicino)", country: "IT", isHub: true },
  CIA: { iata: "CIA", city: "Rome (Ciampino)", country: "IT", gatewayHub: "FCO" },
  MXP: { iata: "MXP", city: "Milan (Malpensa)", country: "IT", isHub: true },
  AMS: { iata: "AMS", city: "Amsterdam", country: "NL", isHub: true },
  FRA: { iata: "FRA", city: "Frankfurt", country: "DE", isHub: true },
  MUC: { iata: "MUC", city: "Munich", country: "DE", isHub: true },
  BER: { iata: "BER", city: "Berlin", country: "DE", isHub: true },
  ZRH: { iata: "ZRH", city: "Zurich", country: "CH", isHub: true },
  GVA: { iata: "GVA", city: "Geneva", country: "CH", isHub: true },
  MAD: { iata: "MAD", city: "Madrid", country: "ES", isHub: true },
  BCN: { iata: "BCN", city: "Barcelona", country: "ES", isHub: true },
  LIS: { iata: "LIS", city: "Lisbon", country: "PT", isHub: true },
  VIE: { iata: "VIE", city: "Vienna", country: "AT", isHub: true },
  PRG: { iata: "PRG", city: "Prague", country: "CZ", isHub: true },
  ATH: { iata: "ATH", city: "Athens", country: "GR", isHub: true },
  IST: { iata: "IST", city: "Istanbul", country: "TR", isHub: true },

  // --- Asia & Middle East ---
  DXB: { iata: "DXB", city: "Dubai", country: "AE", isHub: true },
  AUH: { iata: "AUH", city: "Abu Dhabi", country: "AE", isHub: true },
  DOH: { iata: "DOH", city: "Doha", country: "QA", isHub: true },
  SIN: { iata: "SIN", city: "Singapore", country: "SG", isHub: true },
  BKK: { iata: "BKK", city: "Bangkok (Suvarnabhumi)", country: "TH", isHub: true },
  DMK: { iata: "DMK", city: "Bangkok (Don Mueang)", country: "TH", gatewayHub: "BKK" },
  HKT: { iata: "HKT", city: "Phuket", country: "TH", isHub: true },
  DPS: { iata: "DPS", city: "Bali (Denpasar)", country: "ID", isHub: true },
  CGK: { iata: "CGK", city: "Jakarta", country: "ID", isHub: true },
  KUL: { iata: "KUL", city: "Kuala Lumpur", country: "MY", isHub: true },
  NRT: { iata: "NRT", city: "Tokyo (Narita)", country: "JP", isHub: true },
  HND: { iata: "HND", city: "Tokyo (Haneda)", country: "JP", isHub: true },
  KIX: { iata: "KIX", city: "Osaka (Kansai)", country: "JP", isHub: true },
  ICN: { iata: "ICN", city: "Seoul (Incheon)", country: "KR", isHub: true },
  HKG: { iata: "HKG", city: "Hong Kong", country: "HK", isHub: true },
  TPE: { iata: "TPE", city: "Taipei", country: "TW", isHub: true },
  HAN: { iata: "HAN", city: "Hanoi", country: "VN", isHub: true },
  SGN: { iata: "SGN", city: "Ho Chi Minh City", country: "VN", isHub: true },
  MLE: { iata: "MLE", city: "Maldives (Male)", country: "MV", isHub: true },
  CMB: { iata: "CMB", city: "Colombo", country: "LK", isHub: true },

  // --- Oceania & Africa ---
  SYD: { iata: "SYD", city: "Sydney", country: "AU", isHub: true },
  MEL: { iata: "MEL", city: "Melbourne", country: "AU", isHub: true },
  BNE: { iata: "BNE", city: "Brisbane", country: "AU", isHub: true },
  PER: { iata: "PER", city: "Perth", country: "AU", isHub: true },
  AKL: { iata: "AKL", city: "Auckland", country: "NZ", isHub: true },
  CAI: { iata: "CAI", city: "Cairo", country: "EG", isHub: true },
  CPT: { iata: "CPT", city: "Cape Town", country: "ZA", isHub: true },
  JNB: { iata: "JNB", city: "Johannesburg", country: "ZA", isHub: true },
  NBO: { iata: "NBO", city: "Nairobi", country: "KE", isHub: true },
}

/**
 * City / Alias to IATA mapping table
 */
const CITY_TO_IATA: Record<string, string> = {
  // Aurangabad / Sambhajinagar
  aurangabad: "IXU",
  "chhatrapati sambhajinagar": "IXU",
  sambhajinagar: "IXU",
  ixu: "IXU",

  // Major Indian cities
  mumbai: "BOM",
  bombay: "BOM",
  delhi: "DEL",
  "new delhi": "DEL",
  bengaluru: "BLR",
  bangalore: "BLR",
  hyderabad: "HYD",
  chennai: "MAA",
  madras: "MAA",
  kolkata: "CCU",
  calcutta: "CCU",
  pune: "PNQ",
  ahmedabad: "AMD",
  goa: "GOI",
  "mopa goa": "GOX",
  jaipur: "JAI",
  kochi: "COK",
  cochin: "COK",
  trivandrum: "TRV",
  thiruvananthapuram: "TRV",
  lucknow: "LKO",
  chandigarh: "IXC",
  indore: "IDR",
  nagpur: "NAG",
  varanasi: "VNS",
  banaras: "VNS",
  kashi: "VNS",
  amritsar: "ATQ",
  patna: "PAT",
  bhopal: "BHO",
  surat: "STV",
  vadodara: "BDQ",
  baroda: "BDQ",
  coimbatore: "CJB",
  visakhapatnam: "VTZ",
  vizag: "VTZ",
  ranchi: "IXR",
  guwahati: "GAU",
  bhubaneswar: "BBI",
  bagdogra: "IXB",
  mangalore: "IXE",
  mangaluru: "IXE",
  srinagar: "SXR",
  leh: "IXL",
  ladakh: "IXL",
  udaipur: "UDR",
  jodhpur: "JDH",

  // Global Destinations
  "rio de janeiro": "GIG",
  rio: "GIG",
  "sao paulo": "GRU",
  "buenos aires": "EZE",
  santiago: "SCL",
  bogota: "BOG",
  lima: "LIM",
  "new york": "JFK",
  nyc: "JFK",
  "los angeles": "LAX",
  "san francisco": "SFO",
  chicago: "ORD",
  miami: "MIA",
  dallas: "DFW",
  atlanta: "ATL",
  seattle: "SEA",
  boston: "BOS",
  toronto: "YYZ",
  vancouver: "YVR",
  "mexico city": "MEX",
  cancun: "CUN",

  // Europe
  london: "LHR",
  paris: "CDG",
  rome: "FCO",
  milan: "MXP",
  amsterdam: "AMS",
  frankfurt: "FRA",
  munich: "MUC",
  berlin: "BER",
  zurich: "ZRH",
  geneva: "GVA",
  madrid: "MAD",
  barcelona: "BCN",
  lisbon: "LIS",
  vienna: "VIE",
  prague: "PRG",
  athens: "ATH",
  istanbul: "IST",

  // Asia / Middle East
  dubai: "DXB",
  "abu dhabi": "AUH",
  doha: "DOH",
  singapore: "SIN",
  bali: "DPS",
  denpasar: "DPS",
  bangkok: "BKK",
  phuket: "HKT",
  jakarta: "CGK",
  "kuala lumpur": "KUL",
  tokyo: "NRT",
  osaka: "KIX",
  kyoto: "KIX",
  seoul: "ICN",
  "hong kong": "HKG",
  taipei: "TPE",
  hanoi: "HAN",
  "ho chi minh": "SGN",
  saigon: "SGN",
  maldives: "MLE",
  male: "MLE",
  colombo: "CMB",

  // Oceania / Africa
  sydney: "SYD",
  melbourne: "MEL",
  brisbane: "BNE",
  perth: "PER",
  auckland: "AKL",
  cairo: "CAI",
  "cape town": "CPT",
  johannesburg: "JNB",
  nairobi: "NBO",
}

/**
 * Match a city name or string to a valid 3-letter IATA code.
 */
export function lookupIata(input: string | undefined | null): string | null {
  if (!input) return null
  const clean = input.trim().toLowerCase()
  if (clean.length === 3 && AIRPORT_DATABASE[clean.toUpperCase()]) {
    return clean.toUpperCase()
  }

  // Exact match in dictionary
  if (CITY_TO_IATA[clean]) {
    return CITY_TO_IATA[clean]
  }

  // Substring search
  for (const [key, code] of Object.entries(CITY_TO_IATA)) {
    if (clean.includes(key) || key.includes(clean)) {
      return code
    }
  }

  return null
}

/**
 * Given an IATA code, returns its international gateway hub if it is a regional airport.
 */
export function getGatewayHub(iataCode: string | undefined | null): AirportInfo | null {
  if (!iataCode) return null
  const code = iataCode.toUpperCase()
  const info = AIRPORT_DATABASE[code]
  if (!info) return null

  // If this airport itself is a major international hub, no redirection needed
  if (info.isHub) return null

  // If it has an assigned gateway hub
  if (info.gatewayHub && AIRPORT_DATABASE[info.gatewayHub]) {
    return AIRPORT_DATABASE[info.gatewayHub]
  }

  // Default Indian regional airports to Mumbai or Delhi
  if (info.country === "IN") {
    return AIRPORT_DATABASE["BOM"]
  }

  return null
}
