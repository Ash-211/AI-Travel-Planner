"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, CircleDollarSign, Plus, Tag as TagIcon, PlaneTakeoff, Loader2, Trash2 } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';
import { getCuratedScenicDestinationImage } from '@/lib/utils/destination-images';

export function Dashboard() {
  const [dbSearches, setDbSearches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/searches')
      .then(res => res.json())
      .then(async data => {
        if (data.searches) {
          // Fetch authentic scenic landmark & landscape photography for each destination
          const searchesWithImages = await Promise.all(data.searches.map(async (search: any) => {
            const summary = search.resultSummary || {};
            const dest = summary.destination || search.prompt || 'UNKNOWN';
            
            // 1. Instant curated scenic landmark photo (Eiffel Tower, Colosseum, Christ the Redeemer, Ajanta caves, etc.)
            let img = getCuratedScenicDestinationImage(dest);

            // 2. Query dynamic destination image API if needed
            if (dest && dest !== 'UNKNOWN') {
              try {
                const res = await fetch(`/api/destination-image?city=${encodeURIComponent(dest)}`);
                if (res.ok) {
                  const imgData = await res.json();
                  if (imgData.imageUrl) {
                    img = imgData.imageUrl;
                  }
                }
              } catch (e) {
                // Keep the curated scenic image
              }
            }
            
            return { ...search, dynamicImage: img };
          }));
          
          setDbSearches(searchesWithImages);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load searches:", err);
        setLoading(false);
      });
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (!confirm("Are you sure you want to delete this trip?")) return;
    
    try {
      const res = await fetch(`/api/searches/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDbSearches(prev => prev.filter(s => s.id !== id));
      }
    } catch (error) {
      console.error("Failed to delete trip:", error);
    }
  };

  const mapSearchToCard = (search: any, index: number) => {
    const summary = search.resultSummary || {};
    const dest = summary.destination || 'UNKNOWN';
    const date = summary.startDate || new Date(search.createdAt).toLocaleDateString();
    const budgetObj = summary.budget?.totalBudget || summary.totalBudget;
    const budgetStr = budgetObj
      ? `${budgetObj.currency} ${Math.round(budgetObj.amount).toLocaleString()}`
      : 'N/A';
      
    const dynamicImage = search.dynamicImage || getCuratedScenicDestinationImage(dest);
    
    // Assign a rotation based on index
    const rotations = ['-rotate-2', 'rotate-2', '-rotate-1', 'rotate-3'];
    const zIndexes = ['z-10', 'z-20', 'z-30', 'z-40'];
    
    return {
      id: search.id,
      name: dest,
      subtitle: 'Planned Trip',
      image: dynamicImage,
      date,
      budget: budgetStr,
      tags: [`${summary.flightCount || 0} Flights`, `${summary.hotelCount || 0} Hotels`],
      rotation: rotations[index % rotations.length],
      zIndex: zIndexes[index % zIndexes.length]
    };
  };

  const trips = dbSearches.map(mapSearchToCard);

  return (
    <div className="min-h-screen bg-[#121212] flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <header className="px-8 py-6 flex justify-between items-center relative z-40 bg-[#121212]">
        <Link href="/" className="flex items-center gap-2 cursor-pointer group">
          <PlaneTakeoff className="text-secondary-container w-8 h-8 group-hover:scale-110 transition-transform" />
          <span className="text-xl md:text-2xl font-bold tracking-tighter text-white">Miles</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/chat" className="flex items-center gap-2 bg-secondary-container text-on-secondary-container px-6 py-2.5 rounded-full font-semibold shadow-lg hover:brightness-110 transition-all">
            <Plus size={20} />
            <span>New Trip</span>
          </Link>
          <UserButton 
            appearance={{
              elements: {
                userButtonAvatarBox: "w-10 h-10 border-2 border-white/10 hover:border-white/30 transition-all"
              }
            }}
          />
        </div>
      </header>

      {/* Sleek Background Area */}
      <div className="flex-1 relative flex items-center justify-center py-20 px-10 bg-gradient-to-b from-[#121212] to-[#1a1a1a]">
        
        {/* Ambient Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-secondary-container/5 rounded-full blur-[120px] pointer-events-none"></div>

        {/* Cards Grid */}
        <div className="relative z-10 w-full h-full max-w-6xl mx-auto flex justify-center items-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-4 text-secondary-container">
              <Loader2 className="w-10 h-10 animate-spin" />
              <p className="font-semibold">Loading your trips...</p>
            </div>
          ) : trips.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 text-white/50">
              <p className="text-xl font-serif italic">No trips planned yet.</p>
              <Link href="/chat" className="bg-white/10 hover:bg-white/20 px-6 py-2 rounded-full transition-colors text-white text-sm font-semibold">Start your first adventure</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-x-16 gap-y-20 w-fit">
              {trips.map((trip) => (
                <div key={trip.id} className={`relative flex flex-col items-center ${trip.rotation} ${trip.zIndex} hover:z-50 transition-all duration-300 hover:scale-105 group`}>
                  
                  {/* Polaroid Card */}
                  <Link href={`/chat?id=${trip.id}`} className="relative bg-[#fbefe3] p-4 pb-6 rounded shadow-2xl w-[360px] md:w-[420px] hover:shadow-[0_20px_40px_rgba(255,191,0,0.15)] transition-shadow">
                    
                    {/* Delete Button */}
                    <button 
                      onClick={(e) => handleDelete(e, trip.id)}
                      className="absolute top-6 right-6 z-20 bg-black/50 hover:bg-red-500/80 backdrop-blur text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                      title="Delete Trip"
                    >
                      <Trash2 size={16} />
                    </button>

                    <div className="w-full aspect-[4/3] rounded overflow-hidden mb-4 border border-[#e0cfbb] relative group-hover:shadow-inner transition-all">
                      <img 
                        src={trip.image} 
                        alt={trip.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = getCuratedScenicDestinationImage(trip.name);
                        }} 
                      />
                    </div>
                    
                    <div className="flex justify-between items-end mb-1">
                      <h3 className="font-serif text-4xl text-[#4a3b2b] uppercase tracking-wider">{trip.name}</h3>
                      <div className="flex gap-3 text-[#4a3b2b] opacity-80">
                        <div className="flex items-center gap-1.5 bg-[#f0e1cf] px-2 py-1 rounded">
                          <Calendar size={14} className="text-[#6d5b4a]" />
                          <span className="text-[11px] font-semibold tracking-wide text-[#6d5b4a]">{trip.date}</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-[#f0e1cf] px-2 py-1 rounded">
                          <CircleDollarSign size={14} className="text-[#6d5b4a]" />
                          <span className="text-[11px] font-semibold tracking-wide text-[#6d5b4a]">{trip.budget}</span>
                        </div>
                      </div>
                    </div>
                    <p className="font-serif italic text-lg text-[#6d5b4a] mb-6">{trip.subtitle}</p>
                    
                    <div className="absolute -bottom-10 left-0 right-0 flex gap-3 px-2 flex-wrap">
                      {trip.tags.map((tag, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 border border-white/10 bg-[#1a1a1a]/90 backdrop-blur text-white/90 px-3 py-1.5 rounded-full text-xs font-medium shadow-lg">
                          <TagIcon size={12} className="opacity-70" />
                          <span>{tag}</span>
                        </div>
                      ))}
                    </div>
                  </Link>

                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
