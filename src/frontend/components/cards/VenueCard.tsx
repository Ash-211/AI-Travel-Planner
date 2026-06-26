import React from 'react';
import { MapPin, ArrowRight, Star, Leaf, Navigation } from 'lucide-react';
import type { NormalizedVenue } from '@/lib/schemas/venue';
import { useMapStore } from '@/frontend/hooks/useMapStore';

interface VenueCardProps {
  venue: NormalizedVenue;
}

export function VenueCard({ venue }: VenueCardProps) {
  const setActivePinId = useMapStore(state => state.setActivePinId);
  
  // Determine category icon and tag
  let icon = '📍';
  let categoryStr = 'Point of Interest';
  
  const typeStr = venue.types.join(' ').toLowerCase();
  
  if (typeStr.includes('restaurant') || typeStr.includes('cafe') || typeStr.includes('food')) {
    icon = '🍽️';
    categoryStr = 'Food & Drink';
  } else if (typeStr.includes('museum') || typeStr.includes('gallery') || typeStr.includes('history')) {
    icon = '🏛️';
    categoryStr = 'Culture & Arts';
  } else if (typeStr.includes('park') || typeStr.includes('nature') || typeStr.includes('forest')) {
    icon = '🌳';
    categoryStr = 'Nature';
  } else if (typeStr.includes('shopping') || typeStr.includes('mall') || typeStr.includes('market')) {
    icon = '🛍️';
    categoryStr = 'Shopping';
  } else if (typeStr.includes('entertainment') || typeStr.includes('theatre') || typeStr.includes('amusement')) {
    icon = '🎭';
    categoryStr = 'Entertainment';
  }

  // Dietary tags
  const dietaryTags: string[] = [];
  if (venue.dietary.vegan) dietaryTags.push("Vegan");
  else if (venue.dietary.vegetarian) dietaryTags.push("Vegetarian");
  if (venue.dietary.halal) dietaryTags.push("Halal");

  return (
    <div 
      className="bg-[#1a1a1a] border border-white/10 rounded-xl p-4 flex flex-col hover:border-white/20 transition-colors cursor-default"
      onMouseEnter={() => setActivePinId(venue.placeId)}
      onMouseLeave={() => setActivePinId(null)}
    >
      
      {/* Header: Tags */}
      <div className="flex flex-wrap gap-2 mb-3">
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/70">
          {categoryStr}
        </span>
        {dietaryTags.map(tag => (
          <span key={tag} className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#1e4620]/40 text-[#4ade80] border border-[#4ade80]/20">
            <Leaf size={10} /> {tag}
          </span>
        ))}
      </div>

      <div className="flex items-start gap-3">
        {/* Emoji Icon */}
        <div className="w-10 h-10 shrink-0 bg-white/5 rounded-lg flex items-center justify-center text-2xl shadow-inner border border-white/5">
          {icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-white text-sm truncate">{venue.name}</h3>
          
          <div className="flex items-center gap-3 mt-1 text-xs">
            {/* Rating */}
            {venue.rating !== null && (
              <div className="flex items-center gap-1 text-[#fbbc00] font-semibold">
                <Star size={12} fill="currentColor" />
                <span>{venue.rating}</span>
              </div>
            )}
            
            {/* Price Level */}
            {venue.priceLevel !== null && venue.priceLevel > 0 && (
              <div className="text-[#4ade80] font-medium tracking-widest">
                {'$'.repeat(venue.priceLevel)}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 mt-2">
            <div className="flex items-start gap-1.5 text-[10px] text-white/50">
              <MapPin size={12} className="shrink-0 mt-0.5" />
              <span className="truncate">{venue.address || 'Address not available'}</span>
            </div>
            
            {venue.openingHours && venue.openingHours.length > 0 && (
              <div className="text-[10px] text-white/50 pl-4 truncate">
                Open: {venue.openingHours[0]}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action */}
      <div className="mt-3 pt-3 border-t border-white/10 flex justify-end">
        {venue.deepLink ? (
          <a 
            href={venue.deepLink}
            target="_blank"
            rel="noopener noreferrer"
            className="text-secondary-container hover:text-white text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            Explore <ArrowRight size={14} />
          </a>
        ) : (
          <a 
            href={`https://www.google.com/maps/search/?api=1&query=${venue.location.lat},${venue.location.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/60 hover:text-white text-[10px] font-semibold flex items-center gap-1 transition-colors bg-white/5 px-3 py-1.5 rounded-full"
          >
            <Navigation size={12} /> Google Maps
          </a>
        )}
      </div>

    </div>
  );
}
