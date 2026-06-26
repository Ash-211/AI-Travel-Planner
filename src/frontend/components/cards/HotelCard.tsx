import React from 'react';
import { Star, MapPin, Building, ArrowRight } from 'lucide-react';
import type { ScoredHotel } from '@/lib/pipeline/score-results';
import { useMapStore } from '@/frontend/hooks/useMapStore';

interface HotelCardProps {
  hotel: ScoredHotel;
  targetCurrency?: string;
  currencyRates?: Record<string, number>;
}

export function HotelCard({ hotel, targetCurrency = 'USD', currencyRates = {} }: HotelCardProps) {
  const setActivePinId = useMapStore(state => state.setActivePinId);

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getConvertedPrice = (priceObj: {amount: number, currency: string}) => {
    const amount = priceObj.amount;
    const baseCurrency = priceObj.currency;
    
    if (baseCurrency === targetCurrency || !currencyRates[baseCurrency] || !currencyRates[targetCurrency]) {
      return { amount: Math.round(amount), currency: baseCurrency };
    }
    
    const amountInUsd = amount / currencyRates[baseCurrency];
    const targetAmount = amountInUsd * currencyRates[targetCurrency];
    return { amount: Math.round(targetAmount), currency: targetCurrency };
  };

  const displayPricePerNight = getConvertedPrice(hotel.pricePerNight);
  const displayTotalPrice = getConvertedPrice(hotel.totalPrice);

  return (
    <div 
      className="bg-[#1a1a1a] border border-white/10 rounded-xl p-3 flex gap-4 hover:border-white/20 transition-colors cursor-default min-w-[300px] max-w-[340px] shrink-0 snap-start"
      onMouseEnter={() => setActivePinId(hotel.hotelId)}
      onMouseLeave={() => setActivePinId(null)}
    >
      
      {/* Thumbnail */}
      <div className="w-24 h-24 shrink-0 rounded-lg overflow-hidden bg-white/5 flex items-center justify-center relative">
        {hotel.thumbnailUrl ? (
          <img src={hotel.thumbnailUrl} alt={hotel.name} className="w-full h-full object-cover" />
        ) : (
          <Building className="text-white/20" size={32} />
        )}
        {/* Badges overlay */}
        {hotel.tags.length > 0 && (
          <div className="absolute top-1 left-1 flex flex-col gap-1">
            {hotel.tags.map(tag => (
              <span key={tag} className="text-[8px] font-bold px-1.5 py-0.5 rounded-sm bg-black/70 backdrop-blur-sm text-white">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0 py-1">
        
        {/* Header: Name and Stars */}
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-bold text-white text-sm leading-tight truncate">{hotel.name}</h3>
          {hotel.reviewScore && (
            <div className="flex items-center gap-1 bg-[#4a84e8]/20 text-[#4a84e8] px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
              {hotel.reviewScore}
            </div>
          )}
        </div>

        {/* Stars */}
        {hotel.stars && (
          <div className="flex text-[#fbbc00] mt-1">
            {Array.from({ length: hotel.stars }).map((_, i) => (
              <Star key={i} size={10} fill="currentColor" />
            ))}
          </div>
        )}

        {/* Details: Address & Dates */}
        <div className="flex flex-col mt-2 gap-1">
          <div className="flex items-start gap-1 text-[10px] text-white/50">
            <MapPin size={12} className="shrink-0 mt-0.5" />
            <span className="truncate">{hotel.location.address || 'Location unknown'}</span>
          </div>
          <div className="text-[10px] text-white/50 pl-4">
            {formatDate(hotel.checkIn)} – {formatDate(hotel.checkOut)}
          </div>
        </div>

        {/* Footer: Price & Action */}
        <div className="mt-auto flex items-end justify-between pt-2">
          <div className="flex flex-col">
            <span className="text-xs text-white/50">
              {displayPricePerNight.currency} {displayPricePerNight.amount.toLocaleString()} / night
            </span>
            <span className="text-sm font-bold text-white">
              {displayTotalPrice.currency} {displayTotalPrice.amount.toLocaleString()} total
            </span>
          </div>
          
          {hotel.deepLink ? (
            <a 
              href={hotel.deepLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-black text-xs font-semibold py-1.5 px-4 rounded-full flex items-center gap-1 hover:bg-white/90 transition-colors"
            >
              Book <ArrowRight size={14} />
            </a>
          ) : (
            <button disabled className="bg-white/10 text-white/40 text-[10px] font-semibold py-1 px-3 rounded-full cursor-not-allowed">
              Select
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
