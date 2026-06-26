import { Compass, CalendarDays, User } from 'lucide-react';
import Link from 'next/link';

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 w-full z-50 bg-[#121212]/90 backdrop-blur-lg rounded-t-xl shadow-[0px_-4px_16px_rgba(18,18,18,0.4)] md:hidden">
      <div className="flex justify-around items-center px-4 py-3">
        <Link href="/" className="flex flex-col items-center justify-center text-secondary-container transition-all">
          <Compass className="w-6 h-6 mb-1" />
          <span className="text-xs font-semibold tracking-wider">Explore</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-outline-variant hover:bg-surface-container-low/10 rounded-full p-2 transition-all">
          <CalendarDays className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-semibold tracking-wider">Itinerary</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-outline-variant hover:bg-surface-container-low/10 rounded-full p-2 transition-all">
          <User className="w-5 h-5 mb-1" />
          <span className="text-[10px] font-semibold tracking-wider">My Trips</span>
        </Link>
      </div>
    </nav>
  );
}
