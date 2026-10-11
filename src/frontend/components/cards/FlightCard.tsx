import React from 'react';
import { PlaneTakeoff, ArrowRight } from 'lucide-react';
import type { ScoredFlight } from '@/lib/pipeline/score-results';

interface FlightCardProps {
  flight: ScoredFlight;
  targetCurrency?: string;
  currencyRates?: Record<string, number>;
}

export function FlightCard({ flight, targetCurrency = 'USD', currencyRates = {} }: FlightCardProps) {
  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  const getConvertedPrice = () => {
    const amount = flight.price.amount;
    const baseCurrency = flight.price.currency;
    
    if (baseCurrency === targetCurrency || !currencyRates[baseCurrency] || !currencyRates[targetCurrency]) {
      return { amount: Math.round(amount), currency: baseCurrency };
    }
    
    // Convert base -> USD -> target
    const amountInUsd = amount / currencyRates[baseCurrency];
    const targetAmount = amountInUsd * currencyRates[targetCurrency];
    return { amount: Math.round(targetAmount), currency: targetCurrency };
  };

  const displayPrice = getConvertedPrice();
  const departureDate = flight.departureAt.split('T')[0];
  const fallbackLink = `https://www.google.com/travel/flights?q=Flights+from+${flight.origin.iata}+to+${flight.destination.iata}+on+${departureDate}`;
  const getProviderLabel = () => {
    const link = (flight.deepLink || '').toLowerCase();
    if (link.includes('google.com/travel/flights') || flight.provider === 'google_flights') return 'Google Flights';
    if (link.includes('skyscanner') || flight.provider === 'skyscanner') return 'Skyscanner';
    if (link.includes('kayak')) return 'Kayak';
    if (link.includes('travelpayouts') || flight.provider === 'travelpayouts') return 'Aviasales';
    return 'Verified Airline';
  };

  const getButtonLabel = () => {
    const link = (flight.deepLink || fallbackLink).toLowerCase();
    if (link.includes('google.com/travel/flights')) return 'Google Flights';
    if (link.includes('skyscanner')) return 'Skyscanner';
    if (link.includes('kayak')) return 'Kayak';
    return 'View Deals';
  };

  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-xl p-4 flex flex-col gap-3 hover:border-white/20 transition-colors min-w-[300px] max-w-[340px] shrink-0 snap-start">
      {/* Header: Tags */}
      <div className="flex flex-wrap gap-2">
        {flight.isReturn ? (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-secondary-container/20 text-secondary-container border border-secondary-container/30">
            Return Flight
          </span>
        ) : (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/70">
            Outbound
          </span>
        )}
        {flight.tags.map(tag => (
          <span 
            key={tag} 
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              tag === 'Best Value' ? 'bg-[#4a84e8]/20 text-[#4a84e8]' :
              tag === 'Nonstop' ? 'bg-[#e8b64a]/20 text-[#e8b64a]' :
              'bg-white/10 text-white/70'
            }`}
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Airline Info */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          {flight.airlineLogoUrl ? (
            <img src={flight.airlineLogoUrl} alt={flight.airline} className="w-6 h-6 object-contain rounded bg-white p-0.5" />
          ) : (
            <div className="w-6 h-6 bg-white/10 flex items-center justify-center rounded text-white/50"><PlaneTakeoff size={14}/></div>
          )}
          <span className="font-semibold text-white/90 text-sm">{flight.airline}</span>
        </div>
        <span className="text-xs text-white/40">{getProviderLabel()}</span>
      </div>

      {/* Route & Times */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex flex-col">
          <span className="text-xl font-bold text-white tracking-wider">{flight.origin.iata}</span>
          <span className="text-xs text-white/60">{formatTime(flight.departureAt)}</span>
        </div>

        <div className="flex flex-col items-center flex-1 px-4">
          <span className="text-[10px] text-white/40 mb-1 flex items-center gap-1">
            <PlaneTakeoff size={10} /> {formatDuration(flight.durationMinutes)}
          </span>
          <div className="w-full h-px bg-white/20 relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#1a1a1a] px-2 text-[10px] text-white/40">
              {flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}
            </div>
          </div>
        </div>

        <div className="flex flex-col text-right">
          <span className="text-xl font-bold text-white tracking-wider">{flight.destination.iata}</span>
          <span className="text-xs text-white/60">{formatTime(flight.arrivalAt)}</span>
        </div>
      </div>

      {/* Price & Action */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
        <span className="text-lg font-bold text-white">
          {displayPrice.currency} {displayPrice.amount.toLocaleString()}
        </span>
        <a 
          href={flight.deepLink || fallbackLink}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-white text-black text-xs font-semibold py-1.5 px-4 rounded-full flex items-center gap-1 hover:bg-white/90 transition-colors"
        >
          {getButtonLabel()} <ArrowRight size={14} />
        </a>
      </div>
    </div>
  );
}
