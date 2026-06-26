"use client";

import React, { useState } from 'react';
import { PlaneTakeoff, Hotel, Utensils, Wallet, ChevronDown, ChevronUp } from 'lucide-react';
import { FlightCard } from './cards/FlightCard';
import { HotelCard } from './cards/HotelCard';
import { VenueCard } from './cards/VenueCard';
import { scoreFlights, scoreHotels } from '@/lib/pipeline/score-results';

interface RichItineraryCardsProps {
  data: any;
}

export function RichItineraryCards({ data }: RichItineraryCardsProps) {
  const { budget, flights, hotels, venues } = data;
  
  const [flightsExpanded, setFlightsExpanded] = useState(false);
  const [hotelsExpanded, setHotelsExpanded] = useState(false);
  const [venuesExpanded, setVenuesExpanded] = useState(false);

  // Score and sort data
  const scoredFlights = flights ? scoreFlights(flights) : [];
  const scoredHotels = hotels ? scoreHotels(hotels) : [];
  // Venues are just passed through (we can add scoring later if needed)
  const sortedVenues = venues || [];

  return (
    <div className="flex flex-col gap-6 text-sm w-full max-w-2xl">
      <p className="font-semibold text-base mb-2 text-white">Here are my smart recommendations for {data.request?.destination?.city || data.destination || 'your destination'}:</p>
      
      {/* Budget Summary */}
      {budget && budget.totalBudget ? (
        <div className="bg-white/5 p-4 rounded-xl border border-white/10 shadow-lg">
          <h4 className="font-semibold text-secondary-container flex items-center gap-2 mb-3 text-base"><Wallet size={18}/> Budget Summary</h4>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-white/60">Total Estimated Cost</span>
              <strong className="text-white text-lg">{budget.totalBudget.currency} {Math.round((budget.flightsCheapest?.amount || 0) + (budget.hotelsCheapestTotal?.amount || 0)).toLocaleString()}</strong>
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="text-white/60">Remaining Budget</span>
              <strong className="text-[#4ade80] text-lg">{budget.remaining?.currency} {Math.round(budget.remaining?.amount || 0).toLocaleString()}</strong>
            </div>
          </div>
          {budget.warnings && budget.warnings.length > 0 && (
            <div className="mt-3 p-3 bg-[#93000a]/20 border border-[#93000a]/50 rounded-lg text-[#ffdad6] text-xs flex flex-col gap-1">
              {budget.warnings.map((w: string, i: number) => <p key={i}>⚠️ {w}</p>)}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white/5 p-4 rounded-xl border border-white/10 shadow-lg">
          <h4 className="font-semibold text-secondary-container flex items-center gap-2 mb-3 text-base"><Wallet size={18}/> Budget Summary</h4>
          <p className="text-white/60">Total Budget: {data.totalBudget ? `${data.totalBudget.currency || ''} ${Math.round(data.totalBudget.amount || 0).toLocaleString()}` : 'N/A'}</p>
        </div>
      )}

      {/* Flights Section */}
      {scoredFlights.length > 0 && (
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold flex items-center gap-2 text-white text-base"><PlaneTakeoff size={18}/> Best Flight Itineraries</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {scoredFlights.slice(0, flightsExpanded ? scoredFlights.length : 4).map((f, i) => (
              <FlightCard key={i} flight={f} />
            ))}
          </div>
          {scoredFlights.length > 4 && (
            <button 
              onClick={() => setFlightsExpanded(!flightsExpanded)}
              className="flex items-center justify-center gap-1 text-xs font-semibold text-white/50 hover:text-white transition-colors py-2 bg-white/5 hover:bg-white/10 rounded-lg mt-1"
            >
              {flightsExpanded ? <><ChevronUp size={14}/> Show Less</> : <><ChevronDown size={14}/> View all {scoredFlights.length} flights</>}
            </button>
          )}
        </div>
      )}

      {/* Hotels Section */}
      {scoredHotels.length > 0 && (
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold flex items-center gap-2 text-white text-base mt-2"><Hotel size={18}/> Top Hotels</h4>
          <div className="flex flex-col gap-3">
            {scoredHotels.slice(0, hotelsExpanded ? scoredHotels.length : 5).map((h, i) => (
              <HotelCard key={i} hotel={h} />
            ))}
          </div>
          {scoredHotels.length > 5 && (
            <button 
              onClick={() => setHotelsExpanded(!hotelsExpanded)}
              className="flex items-center justify-center gap-1 text-xs font-semibold text-white/50 hover:text-white transition-colors py-2 bg-white/5 hover:bg-white/10 rounded-lg mt-1"
            >
              {hotelsExpanded ? <><ChevronUp size={14}/> Show Less</> : <><ChevronDown size={14}/> View all {scoredHotels.length} hotels</>}
            </button>
          )}
        </div>
      )}

      {/* Venues Section */}
      {sortedVenues.length > 0 && (
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold flex items-center gap-2 text-white text-base mt-2"><Utensils size={18}/> Recommended Spots</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedVenues.slice(0, venuesExpanded ? sortedVenues.length : 6).map((v: any, i: number) => (
              <VenueCard key={i} venue={v} />
            ))}
          </div>
          {sortedVenues.length > 6 && (
            <button 
              onClick={() => setVenuesExpanded(!venuesExpanded)}
              className="flex items-center justify-center gap-1 text-xs font-semibold text-white/50 hover:text-white transition-colors py-2 bg-white/5 hover:bg-white/10 rounded-lg mt-1"
            >
              {venuesExpanded ? <><ChevronUp size={14}/> Show Less</> : <><ChevronDown size={14}/> View all {sortedVenues.length} spots</>}
            </button>
          )}
        </div>
      )}

    </div>
  );
}
