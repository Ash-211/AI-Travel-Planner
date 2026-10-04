"use client";

import React, { useRef, useEffect, useState } from 'react';
import { PlaneTakeoff, Hotel, Utensils, Wallet, ChevronLeft, ChevronRight } from 'lucide-react';
import { FlightCard } from './cards/FlightCard';
import { HotelCard } from './cards/HotelCard';
import { VenueCard } from './cards/VenueCard';
import { DayPlanTimeline } from './cards/DayPlanTimeline';
import { scoreFlights, scoreHotels } from '@/lib/pipeline/score-results';

interface RichItineraryCardsProps {
  data: any;
}

export function RichItineraryCards({ data }: RichItineraryCardsProps) {
  const { budget, flights, hotels, venues } = data;

  const targetCurrency = data.request?.totalBudget?.currency || 'USD';
  const currencyRates = data.currencyRates || {};

  const flightsRef = useRef<HTMLDivElement>(null);
  const hotelsRef = useRef<HTMLDivElement>(null);

  const scroll = (ref: React.RefObject<HTMLDivElement | null>, dir: 'left' | 'right') => {
    if (ref.current) {
      const child = ref.current.children[0] as HTMLElement;
      const scrollAmount = child ? child.offsetWidth + 12 : 320; // 12px for gap-3
      ref.current.scrollBy({ left: dir === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const container = e.currentTarget as HTMLDivElement;
      // Only override if mostly vertical scrolling
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const atLeft = container.scrollLeft <= 0;
        const atRight = Math.ceil(container.scrollLeft + container.clientWidth) >= container.scrollWidth;
        
        if ((e.deltaY > 0 && !atRight) || (e.deltaY < 0 && !atLeft)) {
          e.preventDefault();
          container.scrollBy({ left: e.deltaY * 1.5 }); // Multiply for a faster, smoother feel
        }
      }
    };

    const flights = flightsRef.current;
    const hotels = hotelsRef.current;

    flights?.addEventListener('wheel', handleWheel, { passive: false });
    hotels?.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      flights?.removeEventListener('wheel', handleWheel);
      hotels?.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const [flightFilter, setFlightFilter] = useState<'outbound' | 'return'>('outbound');

  // Score and sort data
  const scoredFlights = flights ? scoreFlights(flights) : [];
  const hasReturnFlights = scoredFlights.some(f => f.isReturn);
  const displayedFlights = scoredFlights.filter(f => 
    flightFilter === 'return' ? f.isReturn : !f.isReturn
  );
  const scoredHotels = hotels ? scoreHotels(hotels) : [];
  // Venues are just passed through (we can add scoring later if needed)
  const sortedVenues = venues || [];

  return (
    <div className="flex flex-col gap-6 text-sm w-full">
      <p className="font-semibold text-base mb-2 text-white">Here are my smart recommendations for {data.request.destination.city}:</p>
      
      {/* Budget Summary */}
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

      {/* Flights Section */}
      {scoredFlights.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold flex items-center gap-2 text-white text-base"><PlaneTakeoff size={18}/> Best Flight Itineraries</h4>
            {hasReturnFlights && (
              <select 
                value={flightFilter}
                onChange={(e) => setFlightFilter(e.target.value as 'outbound' | 'return')}
                className="bg-[#242424] text-white/90 text-xs font-semibold border border-white/10 hover:border-white/30 rounded-lg px-3 py-1.5 outline-none focus:border-secondary-container transition-colors cursor-pointer"
              >
                <option value="outbound">Outbound Flights</option>
                <option value="return">Return Flights</option>
              </select>
            )}
          </div>
          <div className="relative group">
            {displayedFlights.length > 2 && (
              <>
                <button onClick={() => scroll(flightsRef, 'left')} className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 bg-[#2a2a2a] hover:bg-secondary-container hover:text-black border border-white/10 text-white rounded-full p-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-all items-center justify-center">
                  <ChevronLeft size={20}/>
                </button>
                <button onClick={() => scroll(flightsRef, 'right')} className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 bg-[#2a2a2a] hover:bg-secondary-container hover:text-black border border-white/10 text-white rounded-full p-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-all items-center justify-center">
                  <ChevronRight size={20}/>
                </button>
              </>
            )}
            <div ref={flightsRef} className="flex gap-3 overflow-x-auto pb-2 snap-x snap-proximity scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {displayedFlights.length > 0 ? (
                displayedFlights.map((f, i) => (
                  <FlightCard key={i} flight={f} targetCurrency={targetCurrency} currencyRates={currencyRates} />
                ))
              ) : (
                <div className="text-white/50 text-sm py-4 italic">No {flightFilter} flights found.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hotels Section */}
      {scoredHotels.length > 0 && (
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold flex items-center gap-2 text-white text-base mt-2"><Hotel size={18}/> Top Hotels</h4>
          <div className="relative group">
            {scoredHotels.length > 2 && (
              <>
                <button onClick={() => scroll(hotelsRef, 'left')} className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 bg-[#2a2a2a] hover:bg-secondary-container hover:text-black border border-white/10 text-white rounded-full p-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-all items-center justify-center">
                  <ChevronLeft size={20}/>
                </button>
                <button onClick={() => scroll(hotelsRef, 'right')} className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 bg-[#2a2a2a] hover:bg-secondary-container hover:text-black border border-white/10 text-white rounded-full p-1.5 shadow-xl opacity-0 group-hover:opacity-100 transition-all items-center justify-center">
                  <ChevronRight size={20}/>
                </button>
              </>
            )}
            <div ref={hotelsRef} className="flex gap-3 overflow-x-auto pb-2 snap-x snap-proximity scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {scoredHotels.map((h, i) => (
                <HotelCard key={i} hotel={h} targetCurrency={targetCurrency} currencyRates={currencyRates} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Day-by-Day Timeline */}
      {data.dayPlan && data.dayPlan.length > 0 && (
        <DayPlanTimeline days={data.dayPlan} />
      )}

      {/* Venues Section */}
      {sortedVenues.length > 0 && (
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold flex items-center gap-2 text-white text-base mt-2"><Utensils size={18}/> Recommended Spots</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedVenues.map((v: any, i: number) => (
              <VenueCard key={i} venue={v} />
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
