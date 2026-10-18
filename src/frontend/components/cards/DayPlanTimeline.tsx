import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Coffee, Car, Bed, Activity, ExternalLink, ChevronsDown, ChevronsUp } from 'lucide-react';
import { useMapStore } from '@/frontend/hooks/useMapStore';

interface TimeSlot {
  time: string;
  activity: string;
  category: "transport" | "sightseeing" | "food" | "hotel" | "free";
  notes?: string;
  venueName?: string;
}

interface DayPlan {
  day: number;
  date: string;
  title: string;
  slots: TimeSlot[];
}

export function DayPlanTimeline({ days }: { days: DayPlan[] }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!days || days.length === 0) return null;

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'transport': return <Car size={16} />;
      case 'food': return <Coffee size={16} />;
      case 'hotel': return <Bed size={16} />;
      case 'sightseeing': return <MapPin size={16} />;
      default: return <Activity size={16} />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'transport': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'food': return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
      case 'hotel': return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
      case 'sightseeing': return 'text-secondary-container bg-secondary-container/10 border-secondary-container/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const { venues, hotels, setActivePinId, setFlyTo } = useMapStore();

  const handleVenueClick = (venueName: string) => {
    // Try to find the exact venue or hotel by name
    const venue = venues.find(v => v.name === venueName);
    if (venue) {
      setActivePinId(venue.placeId);
      setFlyTo({ lat: venue.location.lat, lng: venue.location.lng, zoom: 16 });
      return;
    }
    const hotel = hotels.find(h => h.name === venueName);
    if (hotel) {
      setActivePinId(hotel.hotelId);
      setFlyTo({ lat: hotel.location.lat, lng: hotel.location.lng, zoom: 16 });
    }
  };

  const hasMoreThan4Days = days.length > 4;
  const displayedDays = hasMoreThan4Days && !isExpanded ? days.slice(0, 4) : days;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between mt-2">
        <h4 className="font-semibold flex items-center gap-2 text-white text-base">
          <Calendar size={18} /> Day-by-Day Itinerary
        </h4>
        {hasMoreThan4Days && (
          <span className="text-[11px] text-white/50 font-mono bg-white/5 px-2.5 py-0.5 rounded-full border border-white/5">
            {isExpanded ? `All ${days.length} Days` : `4 of ${days.length} Days`}
          </span>
        )}
      </div>
      
      <div className="flex flex-col gap-6">
        {displayedDays.map((dayPlan, i) => (
          <div 
            key={i} 
            className={`bg-white/5 border border-white/10 rounded-2xl p-5 shadow-lg ${
              i >= 4 ? 'animate-in fade-in slide-in-from-top-3 duration-300' : ''
            }`}
          >
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/10">
              <div className="bg-secondary-container text-black font-bold text-lg w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(var(--secondary-container-rgb),0.4)]">
                D{dayPlan.day}
              </div>
              <div>
                <h5 className="font-bold text-white text-lg">{dayPlan.title}</h5>
                <p className="text-white/50 text-xs font-mono">{dayPlan.date}</p>
              </div>
            </div>

            <div className="flex flex-col gap-0 relative">
              {/* Vertical timeline line */}
              <div className="absolute left-3.5 top-2 bottom-6 w-0.5 bg-white/10 z-0" />
              
              {dayPlan.slots.map((slot, j) => (
                <div key={j} className="flex gap-4 relative z-10 mb-6 last:mb-0 group">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border mt-1 shadow-sm transition-transform group-hover:scale-110 ${getCategoryColor(slot.category)}`}>
                    {getCategoryIcon(slot.category)}
                  </div>
                  
                  <div className="flex flex-col gap-1.5 pt-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-white/90 font-semibold text-sm">{slot.activity}</span>
                      <div className="flex items-center gap-1 text-white/40 text-xs bg-black/40 px-2 py-0.5 rounded-md font-mono">
                        <Clock size={10} />
                        {slot.time}
                      </div>
                    </div>
                    
                    {(slot.notes || slot.venueName) && (
                      <div className="text-white/60 text-xs mt-1 bg-white/5 p-2.5 rounded-lg border border-white/5 inline-block">
                        {slot.venueName && (
                          <p 
                            className="font-medium text-secondary-container hover:text-white mb-0.5 cursor-pointer flex items-center gap-1 transition-colors"
                            onClick={() => handleVenueClick(slot.venueName!)}
                            title="Show on Map"
                          >
                            <MapPin size={12} /> {slot.venueName} <ExternalLink size={10} className="opacity-50" />
                          </p>
                        )}
                        {slot.notes && <p className="italic">{slot.notes}</p>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Small, clean centered button with double downward chevron animation below Day 4 */}
        {hasMoreThan4Days && (
          <div className="flex justify-center -mt-1 pt-1 pb-2">
            {!isExpanded ? (
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium text-white/90 bg-white/10 hover:bg-secondary-container hover:text-black border border-white/15 hover:border-transparent transition-all duration-300 shadow-md hover:shadow-lg cursor-pointer group active:scale-95"
              >
                <span>View remaining days ({days.length - 4} more)</span>
                <ChevronsDown 
                  size={15} 
                  className="text-secondary-container group-hover:text-black transition-colors animate-bounce" 
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-300 cursor-pointer group active:scale-95"
              >
                <span>Show less</span>
                <ChevronsUp size={13} className="text-white/50 group-hover:text-white transition-colors" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
