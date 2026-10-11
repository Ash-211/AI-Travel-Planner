/**
 * Curated Scenic Destination Photography & Dynamic Image Resolver.
 * Guarantees high-resolution, aesthetic landmark and landscape photography for grid views.
 * Strictly NEVER returns hotel rooms, beds, maps, or generic coats-of-arms.
 */

// Handpicked, world-class scenic landscape & landmark photography (Unsplash HD 4K)
export const SCENIC_DESTINATION_MAP: Record<string, string> = {
  // Global Iconic Destinations
  paris: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=85", // Eiffel Tower sunset
  rome: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=85", // Colosseum golden hour
  "rio de janeiro": "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=85", // Christ the Redeemer & ocean
  rio: "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=85",
  bali: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=85", // Bali Uluwatu cliff temple
  denpasar: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=85",
  tokyo: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=85", // Tokyo Tower skyline
  london: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=85", // Big Ben & Westminster
  "new york": "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1200&q=85", // Manhattan skyline dusk
  nyc: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1200&q=85",
  dubai: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=85", // Burj Khalifa skyline
  singapore: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=85", // Marina Bay Sands
  bangkok: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1200&q=85", // Wat Arun twilight
  amsterdam: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=1200&q=85", // Canals at dusk
  barcelona: "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=85", // Sagrada Familia vista
  sydney: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=85", // Sydney Opera House
  venice: "https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=85", // Grand Canal gondola
  santorini: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=85", // Oia caldera sunset
  athens: "https://images.unsplash.com/photo-1555993539-1732916b8235?auto=format&fit=crop&w=1200&q=85", // Parthenon Acropolis
  cairo: "https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&w=1200&q=85", // Giza Pyramids
  "cape town": "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=1200&q=85", // Table Mountain & coast
  maldives: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=85", // Crystal turquoise lagoon
  kyoto: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=85", // Japanese pagoda & nature
  seoul: "https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=1200&q=85", // Palaces & modern skyline
  prague: "https://images.unsplash.com/photo-1541849546-216549ae216d?auto=format&fit=crop&w=1200&q=85", // Charles Bridge
  vienna: "https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&w=1200&q=85", // Schonbrunn Palace
  florence: "https://images.unsplash.com/photo-1543429776-2782fc8e1acd?auto=format&fit=crop&w=1200&q=85", // Duomo panorama
  zurich: "https://images.unsplash.com/photo-1515488764276-beab7607c1e6?auto=format&fit=crop&w=1200&q=85", // Swiss lake & Alps
  geneva: "https://images.unsplash.com/photo-1574873215043-44119461cb3b?auto=format&fit=crop&w=1200&q=85", // Lake Geneva
  istanbul: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=85", // Bosphorus & minarets
  lisbon: "https://images.unsplash.com/photo-1588532039690-3b246a053181?auto=format&fit=crop&w=1200&q=85", // Yellow tram & hills
  madrid: "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1200&q=85", // Gran Via sunset
  berlin: "https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=1200&q=85", // Brandenburg Gate
  munich: "https://images.unsplash.com/photo-1595867818082-083862f3d630?auto=format&fit=crop&w=1200&q=85", // Marienplatz vista
  hawaii: "https://images.unsplash.com/photo-1542259009477-d625272157b7?auto=format&fit=crop&w=1200&q=85", // Tropical emerald coast
  "san francisco": "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1200&q=85", // Golden Gate Bridge
  "los angeles": "https://images.unsplash.com/photo-1580655653885-65763b2597d0?auto=format&fit=crop&w=1200&q=85", // Palm-lined sunset
  chicago: "https://images.unsplash.com/photo-1494522855154-9297ac14b55f?auto=format&fit=crop&w=1200&q=85", // Chicago river skyline
  miami: "https://images.unsplash.com/photo-1506953823976-52e1fdc0149a?auto=format&fit=crop&w=1200&q=85", // Ocean Drive & palms
  toronto: "https://images.unsplash.com/photo-1517090504586-fde19ea6066f?auto=format&fit=crop&w=1200&q=85", // CN Tower skyline
  vancouver: "https://images.unsplash.com/photo-1559511260-66a65e0982d5?auto=format&fit=crop&w=1200&q=85", // Mountains & ocean
  "mexico city": "https://images.unsplash.com/photo-1518638150340-f706e86654de?auto=format&fit=crop&w=1200&q=85", // Historic center
  cancun: "https://images.unsplash.com/photo-1510097467424-192d713fd8b2?auto=format&fit=crop&w=1200&q=85", // Caribbean turquoise beach
  phuket: "https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=1200&q=85", // Phang Nga limestone islands

  // Indian Destinations & Scenic Treasures
  aurangabad: "https://images.unsplash.com/photo-1627894483216-2138af692e32?auto=format&fit=crop&w=1200&q=85", // Ajanta & Ellora caves UNESCO landmark
  "chhatrapati sambhajinagar": "https://images.unsplash.com/photo-1627894483216-2138af692e32?auto=format&fit=crop&w=1200&q=85",
  sambhajinagar: "https://images.unsplash.com/photo-1627894483216-2138af692e32?auto=format&fit=crop&w=1200&q=85",
  goa: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=85", // Tropical palm beach & waves
  jaipur: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=85", // Hawa Mahal pink palace
  mumbai: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=85", // Marine Drive & Gateway
  delhi: "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=85", // India Gate
  "new delhi": "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=85",
  udaipur: "https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?auto=format&fit=crop&w=1200&q=85", // Lake Pichola palace
  kerala: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=85", // Munnar tea hills & mist
  kochi: "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1200&q=85", // Chinese fishing nets at sunset
  kashmir: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1200&q=85", // Dal Lake & snow mountains
  srinagar: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1200&q=85",
  leh: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=85", // Pangong Tso azure lake
  ladakh: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=85",
  manali: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=85", // Himalayan pine valley
  shimla: "https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=1200&q=85", // Pine hills & colonial ridges
  varanasi: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1200&q=85", // Ganges ghats & sunrise boats
  agra: "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=85", // Taj Mahal reflection
  bengaluru: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1200&q=85", // Vidhana Soudha illuminated
  bangalore: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1200&q=85",
  hyderabad: "https://images.unsplash.com/photo-1605281317010-fe5ffe798166?auto=format&fit=crop&w=1200&q=85", // Charminar
  chennai: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=85", // Marina beach sunrise & temple
  kolkata: "https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=1200&q=85", // Howrah Bridge & Victoria Memorial
  rishikesh: "https://images.unsplash.com/photo-1600100397608-f010f443b7ec?auto=format&fit=crop&w=1200&q=85", // Laxman Jhula over Ganges
  amritsar: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?auto=format&fit=crop&w=1200&q=85", // Golden Temple reflection
  jodhpur: "https://images.unsplash.com/photo-1593181824359-bb8204ba59b1?auto=format&fit=crop&w=1200&q=85", // Mehrangarh Fort & blue city
}

// Fallback high-vibe aesthetic landscape photography
const AESTHETIC_TRAVEL_COLLECTION = [
  "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=85",
]

/**
 * Returns a guaranteed scenic, landmark, or landscape photo for a destination city.
 * Strictly NEVER returns hotel room interiors or obscure non-travel pictures.
 */
export function getCuratedScenicDestinationImage(cityName: string | undefined | null): string {
  if (!cityName) return AESTHETIC_TRAVEL_COLLECTION[0]
  const clean = cityName.trim().toLowerCase()

  // 1. Direct match
  if (SCENIC_DESTINATION_MAP[clean]) {
    return SCENIC_DESTINATION_MAP[clean]
  }

  // 2. Substring match (e.g. "paris, france" -> "paris")
  for (const [key, url] of Object.entries(SCENIC_DESTINATION_MAP)) {
    if (clean.includes(key) || key.includes(clean)) {
      return url
    }
  }

  // 3. Deterministic rotation based on city name characters
  let charSum = 0
  for (let i = 0; i < clean.length; i++) {
    charSum += clean.charCodeAt(i)
  }
  return AESTHETIC_TRAVEL_COLLECTION[charSum % AESTHETIC_TRAVEL_COLLECTION.length]
}

/**
 * Validates if an image URL is truly a scenic travel photograph,
 * rejecting hotel interiors, bedroom images, maps, coats of arms, and SVG icons.
 */
export function isScenicTravelImage(url: string | undefined | null): boolean {
  if (!url) return false
  const lower = url.toLowerCase()
  
  // Reject non-photographic or administrative media
  if (lower.endsWith(".svg") || lower.includes(".svg")) return false
  if (lower.includes("coat_of_arms") || lower.includes("flag_of") || lower.includes("locator")) return false
  if (lower.includes("map") && !lower.includes("google")) return false

  // Reject hotel rooms & bedrooms
  if (lower.includes("bedroom") || lower.includes("hotel_room") || lower.includes("bed_") || lower.includes("interior")) {
    return false
  }

  return true
}
