import React from 'react';
import { Map, X } from 'lucide-react';

interface MapToggleButtonProps {
  showMap: boolean;
  onClick: () => void;
}

export function MapToggleButton({ showMap, onClick }: MapToggleButtonProps) {
  return (
    <button 
      onClick={onClick}
      className={`fixed bottom-[80px] right-6 z-[100] transition-transform duration-300 hover:scale-105 active:scale-95 flex items-center justify-center ${showMap ? 'rotate-180' : ''}`}
      style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'transparent', padding: 0, border: 'none' }}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="100%" height="100%" fill="none" className="drop-shadow-2xl">
        <defs>
          <filter id="brightWhiteGlow" x="-50%" y="-50%" width="200%" height="200%" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="0" stdDeviation="16" floodColor="#ffffff" floodOpacity="0.9"/>
            <feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#ffffff" floodOpacity="1"/>
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#ffffff" floodOpacity="1"/>
            <feDropShadow dx="0" dy="6" stdDeviation="12" floodColor="#000000" floodOpacity="0.8"/>
          </filter>
          <radialGradient id="translucentBrightGlass" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="80%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.04" />
          </radialGradient>
          <linearGradient id="brightWhiteRim" x1="40" y1="30" x2="200" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="tightOutlineGleam" x1="50" y1="40" x2="190" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.7" />
          </linearGradient>
          <radialGradient id="brightWhiteCorona" cx="50%" cy="50%" r="50%">
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="75%" stopColor="#ffffff" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
          </radialGradient>
        </defs>

        <circle cx="120" cy="120" r="92" fill="url(#brightWhiteCorona)" />

        <g filter="url(#brightWhiteGlow)">
          <circle cx="120" cy="120" r="62" fill="#1e222b" fillOpacity="0.6"/>
          <circle cx="120" cy="120" r="62" fill="url(#translucentBrightGlass)"/>
          <path d="M 68 100 Q 120 72 172 100 A 62 62 0 0 0 68 100 Z" fill="#ffffff" fillOpacity="0.28"/>
          <circle cx="120" cy="120" r="62" fill="none" stroke="url(#brightWhiteRim)" strokeWidth="1.25"/>
          <circle cx="120" cy="120" r="63.25" fill="none" stroke="url(#tightOutlineGleam)" strokeWidth="0.85" strokeOpacity="0.95"/>
        </g>
        <circle cx="120" cy="120" r="1.5" fill="#ffffff" fillOpacity="0.85"/>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none drop-shadow-md">
        {showMap ? <X size={24} className="text-white" /> : <Map size={24} className="text-white" />}
      </div>
    </button>
  );
}
