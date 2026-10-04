"use client";

import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useMapStore } from '@/frontend/hooks/useMapStore';
import { Hotel, Utensils, Star, MapPin } from 'lucide-react';
import { createRoot } from 'react-dom/client';

// Map auto-bounds updater
function MapUpdater({ hotels, venues }: { hotels: any[], venues: any[] }) {
  const map = useMap();
  const { flyTo, setFlyTo } = useMapStore();

  // Fly to specific pin
  useEffect(() => {
    if (flyTo) {
      map.flyTo([flyTo.lat, flyTo.lng], flyTo.zoom, { duration: 1.5 });
      // Reset flyTo after flying so we can fly to it again later if needed
      setTimeout(() => setFlyTo(null), 1600);
    }
  }, [flyTo, map, setFlyTo]);

  // Initial bounds fit
  useEffect(() => {
    const coords: [number, number][] = [];
    hotels.forEach(h => coords.push([h.location.lat, h.location.lng]));
    venues.forEach(v => coords.push([v.location.lat, v.location.lng]));

    if (coords.length > 0) {
      const bounds = L.latLngBounds(coords);
      // flyToBounds with padding so pins aren't right on the edge
      map.flyToBounds(bounds, { padding: [50, 50], duration: 1.5 });
    }
  }, [hotels, venues, map]);

  return null;
}

// Utility to create React component as Leaflet divIcon
const createCustomIcon = (type: 'hotel' | 'venue', name: string, isActive: boolean) => {
  const html = `
    <div class="relative group cursor-pointer flex flex-col items-center justify-center transition-transform ${isActive ? 'scale-125 z-[1000]' : 'hover:scale-110 z-[500]'}">
      <div class="shadow-lg w-8 h-8 rounded-full flex items-center justify-center relative ${type === 'hotel' ? 'bg-[#4a84e8]' : 'bg-[#e87a4a]'}">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          ${type === 'hotel' 
            ? '<path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/>'
            : '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>'}
        </svg>
        <div class="absolute top-full mt-1 left-1/2 -translate-x-1/2 bg-[#2a2a2a] text-white text-[10px] font-semibold py-1 px-2 rounded ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity whitespace-nowrap shadow-lg border border-white/10 pointer-events-none z-[1100]">
          ${name}
        </div>
        <div class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 ${type === 'hotel' ? 'border-t-[#4a84e8]' : 'border-t-[#e87a4a]'}"></div>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-icon', // removes default white square
    iconSize: [32, 32],
    iconAnchor: [16, 36], // center bottom
    popupAnchor: [0, -36]
  });
};

export default function MapPanel() {
  const { hotels, venues, activePinId, setActivePinId, setSelectedPlace } = useMapStore();

  // Fix Leaflet's default icon paths issue with Webpack
  useEffect(() => {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
      iconUrl: require('leaflet/dist/images/marker-icon.png'),
      shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
    });
  }, []);

  // Initial center: World view or Tokyo
  const initialCenter: [number, number] = [35.6762, 139.6503]; // Tokyo

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden border border-white/10">
      <MapContainer 
        center={initialCenter} 
        zoom={3} 
        scrollWheelZoom={true}
        className="w-full h-full bg-[#121212] z-10"
        zoomControl={false} // We can add custom zoom controls if needed
      >
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, Esri China (Hong Kong), Esri (Thailand), TomTom, 2012'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
        />
        
        <MapUpdater hotels={hotels} venues={venues} />

        {/* Render Hotels */}
        {hotels.map((hotel) => (
          <Marker 
            key={hotel.hotelId}
            position={[hotel.location.lat, hotel.location.lng]}
            icon={createCustomIcon('hotel', hotel.name, activePinId === hotel.hotelId)}
            zIndexOffset={activePinId === hotel.hotelId ? 1000 : 0}
            eventHandlers={{
              click: () => setActivePinId(hotel.hotelId),
            }}
          >
            <Popup className="custom-popup">
              <div className="flex flex-col gap-1.5 p-1 max-w-[220px]">
                {hotel.thumbnailUrl && (
                  <img src={hotel.thumbnailUrl} alt={hotel.name} className="w-full h-28 object-cover rounded-md shadow-sm mb-1" />
                )}
                <strong className="text-[15px] leading-tight text-black font-serif">{hotel.name}</strong>
                
                <div className="flex items-center gap-1 text-[#4a84e8] text-xs font-bold bg-[#4a84e8]/10 px-2 py-0.5 rounded-full w-fit mt-1">
                  ★ {hotel.stars || hotel.reviewScore || '4.5'} <span className="text-black/40 font-normal ml-0.5">Hotel</span>
                </div>
                
                <div className="text-sm font-semibold text-black mt-1 border-t border-black/5 pt-1.5 flex justify-between items-center">
                  <span>Total</span>
                  <span className="text-green-600">{hotel.totalPrice.currency} {Math.round(hotel.totalPrice.amount).toLocaleString()}</span>
                </div>
                
                <button 
                  onClick={() => setSelectedPlace({ type: 'hotel', data: hotel })}
                  className="w-full mt-1.5 py-1.5 bg-black hover:bg-black/80 text-white rounded text-xs font-semibold transition-colors"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Render Venues */}
        {venues.map((venue) => (
          <Marker 
            key={venue.placeId}
            position={[venue.location.lat, venue.location.lng]}
            icon={createCustomIcon('venue', venue.name, activePinId === venue.placeId)}
            zIndexOffset={activePinId === venue.placeId ? 1000 : 0}
            eventHandlers={{
              click: () => setActivePinId(venue.placeId),
            }}
          >
            <Popup className="custom-popup">
              <div className="flex flex-col gap-1.5 p-1 max-w-[220px]">
                {/* Dynamic mockup image for venues */}
                <img 
                  src={`https://loremflickr.com/320/200/${encodeURIComponent(venue.name.split(' ')[0].replace(/[^a-zA-Z]/g, ''))},landmark`} 
                  alt={venue.name} 
                  className="w-full h-28 object-cover rounded-md shadow-sm mb-1" 
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                <strong className="text-[15px] leading-tight text-black font-serif">{venue.name}</strong>
                
                <div className="flex items-center gap-1.5 text-black/60 text-xs font-medium uppercase tracking-wider">
                  {venue.types[0] || 'Attraction'}
                </div>
                
                {venue.rating && (
                  <div className="flex items-center gap-1 text-[#e8b64a] text-xs font-bold bg-[#e8b64a]/10 px-2 py-0.5 rounded-full w-fit mt-1">
                    ★ {venue.rating} <span className="text-black/40 font-normal ml-0.5">({Math.floor(Math.random() * 500 + 50)} reviews)</span>
                  </div>
                )}
                
                {venue.address && (
                  <div className="text-xs text-black/70 mt-1 line-clamp-2 border-t border-black/5 pt-1.5">
                    📍 {venue.address}
                  </div>
                )}
                
                <button 
                  onClick={() => setSelectedPlace({ type: 'venue', data: venue })}
                  className="w-full mt-1.5 py-1.5 bg-black hover:bg-black/80 text-white rounded text-xs font-semibold transition-colors"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Global styles for Leaflet custom elements to override defaults */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-leaflet-icon {
          background: transparent;
          border: none;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px;
          padding: 4px;
        }
        .leaflet-popup-tip {
          background: white;
        }
      `}} />
    </div>
  );
}
