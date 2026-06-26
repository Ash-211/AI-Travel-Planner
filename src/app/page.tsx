"use client";

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Header } from '@/frontend/components/Header';
import { Hero } from '@/frontend/components/Hero';
import { BottomNav } from '@/frontend/components/BottomNav';

const Globe = dynamic(() => import('@/frontend/components/Globe').then(mod => mod.Globe), { 
  ssr: false,
  loading: () => <div className="h-[400px] md:h-[500px] w-full max-w-5xl mx-auto flex items-center justify-center text-white/50 animate-pulse">Loading Globe...</div>
});

export default function Home() {
  const [destinationIdx, setDestinationIdx] = useState(0);

  return (
    <div className="bg-[#121212] text-on-primary min-h-screen overflow-x-hidden antialiased selection:bg-secondary-container selection:text-on-secondary-container pb-20 md:pb-0">
      <Header />
      <main className="relative min-h-[90vh] flex flex-col items-center justify-center overflow-hidden">
        <Hero onDestinationChange={setDestinationIdx} />
        <Globe destinationIdx={destinationIdx} />
      </main>
      <BottomNav />
    </div>
  );
}
