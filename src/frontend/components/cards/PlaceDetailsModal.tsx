import React, { useEffect, useState } from 'react';
import { useMapStore } from '@/frontend/hooks/useMapStore';
import { X, MapPin, Star, ExternalLink, Clock, Info, Loader2 } from 'lucide-react';

export function PlaceDetailsModal() {
  const { selectedPlace, setSelectedPlace } = useMapStore();
  const [details, setDetails] = useState<{ description: string, images: string[] } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedPlace) {
      setDetails(null);
      return;
    }

    setLoading(true);
    const data = selectedPlace.data as any;
    
    fetch('/api/place-details', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        type: selectedPlace.type,
        location: data.address || '',
      })
    })
    .then(res => res.json())
    .then(resData => {
      setDetails(resData);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [selectedPlace]);

  if (!selectedPlace) return null;

  const isHotel = selectedPlace.type === 'hotel';
  const data = selectedPlace.data as any;

  // Dynamic gallery — the API now returns hotel-specific images for hotels, scenic images for venues
  const fallbackAestheticLandmark = 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80';
  const fallbackAestheticHotel = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';

  let gallery = details?.images && details.images.length >= 4 
    ? details.images.slice(0, 6)
    : [
        data.thumbnailUrl || (isHotel ? fallbackAestheticHotel : fallbackAestheticLandmark),
        isHotel ? 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80' : 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80',
        isHotel ? 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80' : 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        isHotel ? 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80' : 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80',
      ];
      
  // Dynamic description
  const description = details?.description || (isHotel 
    ? `Experience world-class service at ${data.name}. Located in the heart of the city, this property offers stunning views, premium amenities, and unparalleled comfort.`
    : `${data.name} is one of the most highly-rated spots in the area. Popular among locals and tourists alike, it offers a unique atmosphere and an unforgettable experience.`);

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={() => setSelectedPlace(null)}
      />
      
      {/* Modal Container */}
      <div className="relative bg-[#1a1a1a] w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200 border border-white/10">
        
        {/* Close Button */}
        <button 
          onClick={() => setSelectedPlace(null)}
          className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black text-white p-2 rounded-full backdrop-blur transition-all"
        >
          <X size={20} />
        </button>

        {/* Scrollable Content */}
        <div className="overflow-y-auto w-full h-full custom-scrollbar">
          
          {/* Hero Image Grid (Airbnb style) */}
          <div className="grid grid-cols-4 grid-rows-2 gap-2 p-4 h-[350px]">
            {loading && !details ? (
               <div className="col-span-4 row-span-2 rounded-2xl bg-white/5 animate-pulse flex items-center justify-center">
                 <Loader2 className="animate-spin text-white/40 w-10 h-10" />
               </div>
            ) : (
              <>
                <div className="col-span-2 row-span-2 rounded-2xl overflow-hidden bg-black">
                  <img src={gallery[0]} alt={data.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" onError={(e) => (e.target as HTMLImageElement).src = isHotel ? fallbackAestheticHotel : fallbackAestheticLandmark} />
                </div>
                <div className="col-span-1 row-span-1 rounded-2xl overflow-hidden bg-black">
                  <img src={gallery[1]} alt={data.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" onError={(e) => (e.target as HTMLImageElement).src = isHotel ? fallbackAestheticHotel : 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80'} />
                </div>
                <div className="col-span-1 row-span-1 rounded-2xl overflow-hidden bg-black">
                  <img src={gallery[2]} alt={data.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" onError={(e) => (e.target as HTMLImageElement).src = isHotel ? fallbackAestheticHotel : 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80'} />
                </div>
                <div className="col-span-2 row-span-1 rounded-2xl overflow-hidden relative bg-black">
                  <img src={gallery[3]} alt={data.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" onError={(e) => (e.target as HTMLImageElement).src = isHotel ? fallbackAestheticHotel : 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80'} />
                  <div className="absolute inset-0 bg-black/20 hover:bg-transparent transition-colors cursor-pointer flex items-center justify-center">
                    <span className="bg-white/90 text-black px-4 py-2 rounded-lg font-semibold text-sm">View all photos</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Details Section */}
          <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
            
            {/* Main Info */}
            <div className="flex-1">
              <h2 className="text-3xl font-serif text-white mb-2">{data.name}</h2>
              
              <div className="flex flex-wrap items-center gap-4 text-white/70 text-sm mb-6 pb-6 border-b border-white/10">
                <div className="flex items-center gap-1">
                  <Star size={16} className="text-[#e8b64a] fill-[#e8b64a]" />
                  <span className="font-semibold text-white">{data.stars || data.reviewScore || data.rating || 'New'}</span>
                  <span>({Math.floor(Math.random() * 500 + 50)} reviews)</span>
                </div>
                {data.address && (
                  <div className="flex items-center gap-1">
                    <MapPin size={16} />
                    <span>{data.address}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Info size={16} />
                  <span>{isHotel ? 'Hotel & Stay' : (data.types?.[0] || 'Attraction')}</span>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-xl font-semibold text-white mb-3">About this place</h3>
                {loading && !details ? (
                  <div className="animate-pulse space-y-2">
                    <div className="h-4 bg-white/10 rounded w-full"></div>
                    <div className="h-4 bg-white/10 rounded w-5/6"></div>
                    <div className="h-4 bg-white/10 rounded w-4/6"></div>
                  </div>
                ) : (
                  <p className="text-white/70 leading-relaxed whitespace-pre-line">
                    {description}
                  </p>
                )}
              </div>
              
              {/* Amenities / Features Mock */}
              <div className="mb-6 pb-6 border-b border-white/10">
                <h3 className="text-lg font-semibold text-white mb-4">What this place offers</h3>
                <div className="grid grid-cols-2 gap-y-3 text-white/70 text-sm">
                  {isHotel ? (
                    <>
                      <div className="flex items-center gap-2"><span>📶</span> Fast WiFi</div>
                      <div className="flex items-center gap-2"><span>🏊</span> Swimming Pool</div>
                      <div className="flex items-center gap-2"><span>🏋️</span> Fitness Center</div>
                      <div className="flex items-center gap-2"><span>🍽️</span> Room Service</div>
                      <div className="flex items-center gap-2"><span>❄️</span> Air Conditioning</div>
                      <div className="flex items-center gap-2"><span>🚗</span> Free Parking</div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2"><span>📸</span> Scenic Views</div>
                      <div className="flex items-center gap-2"><span>♿</span> Wheelchair Accessible</div>
                      <div className="flex items-center gap-2"><span>🚻</span> Public Restrooms</div>
                      <div className="flex items-center gap-2"><span>🚶</span> Guided Tours</div>
                    </>
                  )}
                </div>
              </div>

            </div>

            {/* Sticky Sidebar / Call to Action */}
            <div className="w-full md:w-80 shrink-0">
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl sticky top-8">
                {isHotel ? (
                  <>
                    <div className="mb-4">
                      <span className="text-2xl font-bold text-white">{data.totalPrice?.currency} {Math.round(data.totalPrice?.amount || 0).toLocaleString()}</span>
                      <span className="text-white/60 text-sm ml-1">total</span>
                    </div>
                    
                    <div className="border border-white/20 rounded-lg overflow-hidden mb-4">
                      <div className="flex border-b border-white/20">
                        <div className="p-3 w-1/2 border-r border-white/20">
                          <div className="text-[10px] font-bold uppercase text-white/50">Check-in</div>
                          <div className="text-sm text-white">{data.checkIn || 'Any'}</div>
                        </div>
                        <div className="p-3 w-1/2">
                          <div className="text-[10px] font-bold uppercase text-white/50">Checkout</div>
                          <div className="text-sm text-white">{data.checkOut || 'Any'}</div>
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="text-[10px] font-bold uppercase text-white/50">Guests</div>
                        <div className="text-sm text-white">2 Adults</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mb-4">
                      <span className="text-2xl font-bold text-white">Free</span>
                      <span className="text-white/60 text-sm ml-1">public entry</span>
                    </div>
                    {data.openingHours && (
                      <div className="bg-white/5 p-3 rounded-lg mb-4 text-sm text-white/80">
                        <div className="font-semibold text-white flex items-center gap-1.5 mb-2"><Clock size={14} /> Hours</div>
                        {Array.isArray(data.openingHours) 
                          ? data.openingHours.map((h: string, i: number) => <div key={i} className="mb-1 last:mb-0">{h}</div>)
                          : <div className="mb-1">{String(data.openingHours)}</div>
                        }
                      </div>
                    )}
                  </>
                )}

                <a 
                  href={data.deepLink || '#'} 
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 bg-secondary-container hover:bg-secondary-container/90 text-black font-bold rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  {isHotel ? 'Book on Provider' : 'View More Details'} <ExternalLink size={16} />
                </a>

                <p className="text-center text-white/40 text-[11px] mt-4">
                  Prices and availability may vary. Booking is handled securely via our partners.
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
