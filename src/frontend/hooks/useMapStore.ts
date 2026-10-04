import { create } from 'zustand';
import type { ScoredHotel } from '@/lib/pipeline/score-results';
import type { NormalizedVenue } from '@/lib/schemas/venue';

interface MapState {
  hotels: ScoredHotel[];
  venues: NormalizedVenue[];
  activePinId: string | null;
  flyTo: { lat: number; lng: number; zoom: number } | null;
  selectedPlace: { type: 'hotel', data: ScoredHotel } | { type: 'venue', data: NormalizedVenue } | null;
  setMapData: (hotels: ScoredHotel[], venues: NormalizedVenue[]) => void;
  setActivePinId: (id: string | null) => void;
  setFlyTo: (loc: { lat: number; lng: number; zoom: number } | null) => void;
  setSelectedPlace: (place: MapState['selectedPlace']) => void;
}

export const useMapStore = create<MapState>((set) => ({
  hotels: [],
  venues: [],
  activePinId: null,
  flyTo: null,
  selectedPlace: null,
  setMapData: (hotels, venues) => set({ hotels, venues }),
  setActivePinId: (id) => set({ activePinId: id }),
  setFlyTo: (loc) => set({ flyTo: loc }),
  setSelectedPlace: (place) => set({ selectedPlace: place }),
}));
