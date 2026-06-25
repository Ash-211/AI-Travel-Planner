"use client";

import { useEffect, useRef, useState } from 'react';
import GlobeGL from 'react-globe.gl';

const ORIGINS = [
  { lat: 28.7041, lng: 77.1025, alt: 0.15 }, // New Delhi
  { lat: 19.0760, lng: 72.8777, alt: 0.25 }, // Mumbai
  { lat: 12.9716, lng: 77.5946, alt: 0.35 }, // Bangalore
  { lat: 22.5726, lng: 88.3639, alt: 0.45 }  // Kolkata
];

const LOCATIONS = [
  {
    country: 'Japan',
    lat: 35.6762,
    lng: 139.6503,
    label: 'Tokyo',
    mapImage: 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Shibuya Crossing', top: '40%', left: '30%' },
      { label: 'Senso-ji', top: '20%', left: '70%' },
      { label: 'Tokyo Tower', top: '60%', left: '50%' }
    ]
  },
  {
    country: 'Italy',
    lat: 41.9028,
    lng: 12.4964,
    label: 'Rome',
    mapImage: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Colosseum', top: '50%', left: '50%' },
      { label: 'Pantheon', top: '30%', left: '40%' },
      { label: 'Trevi Fountain', top: '40%', left: '60%' }
    ]
  },
  {
    country: 'USA',
    lat: 40.7128,
    lng: -74.0060,
    label: 'New York',
    mapImage: 'https://images.unsplash.com/photo-1501179691627-eeaa65ea017c?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Central Park', top: '20%', left: '40%' },
      { label: 'Times Square', top: '40%', left: '50%' },
      { label: 'Statue of Liberty', top: '80%', left: '30%' }
    ]
  },
  {
    country: 'Indonesia',
    lat: -8.4095,
    lng: 115.1889,
    label: 'Bali',
    mapImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Ubud', top: '40%', left: '50%' },
      { label: 'Uluwatu', top: '80%', left: '40%' },
      { label: 'Seminyak', top: '60%', left: '30%' }
    ]
  },
  {
    country: 'France',
    lat: 48.8566,
    lng: 2.3522,
    label: 'Paris',
    mapImage: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Eiffel Tower', top: '40%', left: '30%' },
      { label: 'Louvre', top: '50%', left: '50%' },
      { label: 'Montmartre', top: '20%', left: '60%' }
    ]
  },
  {
    country: 'UK',
    lat: 51.5074,
    lng: -0.1278,
    label: 'London',
    mapImage: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Big Ben', top: '60%', left: '50%' },
      { label: 'London Eye', top: '50%', left: '60%' },
      { label: 'Tower Bridge', top: '40%', left: '70%' }
    ]
  },
  {
    country: 'Australia',
    lat: -33.8688,
    lng: 151.2093,
    label: 'Sydney',
    mapImage: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1000&q=80',
    points: [
      { label: 'Opera House', top: '40%', left: '60%' },
      { label: 'Bondi Beach', top: '60%', left: '80%' },
      { label: 'Harbour Bridge', top: '30%', left: '50%' }
    ]
  }
];

export function Globe({ destinationIdx }: { destinationIdx: number }) {
  const globeEl = useRef<any>(null);
  const [dimensions, setDimensions] = useState({ 
    width: typeof window !== 'undefined' ? Math.min(window.innerWidth - 32, 1000) : 800, 
    height: typeof window !== 'undefined' && window.innerWidth < 768 ? 400 : 500 
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        const { width } = entries[0].contentRect;
        setDimensions({
          width,
          height: width < 768 ? 400 : 500
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (globeEl.current) {
      globeEl.current.controls().autoRotate = true;
      globeEl.current.controls().autoRotateSpeed = 0.8;
      globeEl.current.controls().enableZoom = false;
      
      const target = LOCATIONS[destinationIdx % LOCATIONS.length];
      if (target) {
        globeEl.current.pointOfView({ lat: target.lat, lng: target.lng, altitude: 1.8 }, 1500);
      }
    }
  }, [destinationIdx]);

  const targetLocation = LOCATIONS[destinationIdx % LOCATIONS.length];

  const arcsData = ORIGINS.map(orig => ({
    startLat: orig.lat,
    startLng: orig.lng,
    endLat: targetLocation.lat,
    endLng: targetLocation.lng,
    altitude: orig.alt,
    color: ['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 1)']
  }));

  const htmlElementsData = [targetLocation];

  return (
    <div ref={containerRef} className="relative w-full max-w-5xl mx-auto h-[400px] md:h-[500px] z-10 flex items-center justify-center mt-8 perspective-[1000px]">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-surface-container-low/5 to-primary/40 blur-3xl opacity-50 pointer-events-none"></div>
      
      <GlobeGL
        ref={globeEl}
        width={dimensions.width}
        height={dimensions.height}
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        atmosphereColor="#2a1a5e"
        atmosphereAltitude={0.15}
        backgroundColor="rgba(0,0,0,0)"
        arcsData={arcsData}
        arcColor={(d: any) => d.color}
        arcAltitude={(d: any) => d.altitude}
        arcDashLength={0.4}
        arcDashGap={0.2}
        arcDashInitialGap={() => Math.random()}
        arcDashAnimateTime={2000}
        arcStroke={1.5}
        htmlElementsData={htmlElementsData}
        htmlElement={(d: any) => {
          const el = document.createElement('div');
          el.innerHTML = `
            <div class="glass-pin rounded-full p-2 flex items-center gap-2 z-30 transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer shadow-xl">
              <div class="w-8 h-8 rounded-full bg-[#121212] flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffbf00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
              </div>
              <span class="text-sm font-semibold tracking-wider text-[#121212] pr-3 whitespace-nowrap">${d.label}</span>
            </div>
          `;
          return el;
        }}
      />
    </div>
  );
}
