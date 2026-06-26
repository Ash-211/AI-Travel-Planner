import { create } from 'zustand';
import type { ScoredHotel } from '@/lib/pipeline/score-results';
import type { NormalizedVenue } from '@/lib/schemas/venue';

interface MapState {
  hotels: ScoredHotel[];
  venues: NormalizedVenue[];
  activePinId: string | null;
  setMapData: (hotels: ScoredHotel[], venues: NormalizedVenue[]) => void;
  setActivePinId: (id: string | null) => void;
}

export const useMapStore = create<MapState>((set) => ({
  hotels: [],
  venues: [],
  activePinId: null,
  setMapData: (hotels, venues) => set({ hotels, venues }),
  setActivePinId: (id) => set({ activePinId: id }),
}));
