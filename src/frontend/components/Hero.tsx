"use client";

import { useEffect } from 'react';
import { useTypewriter } from '../hooks/useTypewriter';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

const MAIN_PHRASE = ["Travel Planning just got a whole lot easier. Introducing Miles."];
const DESTINATION_PHRASES = [
  "Planning a trip to Japan? We got you covered.",
  "Planning a trip to Italy? We got you covered.",
  "Planning a trip to USA? We got you covered.",
  "Planning a trip to Indonesia? We got you covered.",
  "Planning a trip to France? We got you covered.",
  "Planning a trip to UK? We got you covered.",
  "Planning a trip to Australia? We got you covered."
];

export function Hero({ onDestinationChange }: { onDestinationChange: (idx: number) => void }) {
  const { text: mainText } = useTypewriter(MAIN_PHRASE, 40, 25, 2500, false);
  const { text: subText, phraseIndex } = useTypewriter(DESTINATION_PHRASES, 50, 25, 4000, true);

  useEffect(() => {
    onDestinationChange(phraseIndex);
  }, [phraseIndex, onDestinationChange]);

  return (
    <section className="relative z-20 text-center px-4 md:px-10 max-w-4xl mx-auto mb-16 mt-8 pt-20 md:pt-32 pb-8">
      <h1 className="text-4xl sm:text-5xl md:text-[72px] md:leading-[80px] font-bold text-[#F8F8F8] tracking-tight mb-6 min-h-[144px] md:min-h-[240px] flex items-center justify-center">
        <span className="typewriter-text inline-block text-balance">
          {mainText}
        </span>
      </h1>
      
      <p className="text-lg text-outline-variant max-w-2xl mx-auto mb-10">
        Discover curated itineraries, luxury stays, and hidden gems with our AI-powered travel assistant.
      </p>
      
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
        <Link href="/dashboard" className="bg-secondary-container text-primary text-sm font-semibold tracking-wider px-8 py-4 rounded-full hover:bg-secondary-fixed-dim transition-all duration-300 shadow-lg shadow-secondary-container/20 flex items-center gap-2 w-full sm:w-auto justify-center">
          Start Exploring <ArrowRight className="w-5 h-5" />
        </Link>
        <button className="bg-surface/10 text-on-primary border border-outline-variant/30 text-sm font-semibold tracking-wider px-8 py-4 rounded-full hover:bg-surface/20 transition-all duration-300 backdrop-blur-md w-full sm:w-auto justify-center">
          View Sample Itinerary
        </button>
      </div>

      <div className="h-8 flex justify-center items-center">
        <p className="text-md md:text-lg font-medium text-secondary-container">
          <span className="typewriter-text">{subText}</span>
        </p>
      </div>
    </section>
  );
}
