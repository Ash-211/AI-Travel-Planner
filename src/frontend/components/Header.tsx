"use client";

import { useState, useEffect } from 'react';
import { PlaneTakeoff, Search, Bell } from 'lucide-react';
import Link from 'next/link';
import { Show, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`fixed top-0 w-full z-50 bg-[#121212]/80 backdrop-blur-xl border-b border-outline-variant/20 transition-all duration-300 ${isScrolled ? 'shadow-md' : 'shadow-sm'}`}>
      <div className="flex items-center px-4 md:px-10 h-20 w-full">
        <div className="flex flex-1 justify-start">
          <Link href="/" className="flex items-center gap-2 cursor-pointer">
            <PlaneTakeoff className="text-secondary-container w-8 h-8" />
            <span className="text-xl md:text-2xl font-bold tracking-tighter text-on-primary">Miles</span>
          </Link>
        </div>
        
        <nav className="hidden md:flex items-center gap-6 justify-center">
          <Link href="/" className="text-sm font-semibold tracking-wider text-secondary-container border-b-2 border-secondary-container pb-1 transition-colors duration-200">Explore</Link>
          <Link href="/dashboard" className="text-sm font-semibold tracking-wider text-outline-variant hover:text-secondary-container transition-colors duration-200">Itinerary</Link>
          <Link href="/dashboard" className="text-sm font-semibold tracking-wider text-outline-variant hover:text-secondary-container transition-colors duration-200">My Trips</Link>
        </nav>

        <div className="flex flex-1 items-center gap-3 justify-end">
          <button className="p-2 rounded-full hover:bg-surface-container-low/20 transition-colors text-on-primary">
            <Search className="w-5 h-5" />
          </button>
          <button className="p-2 rounded-full hover:bg-surface-container-low/20 transition-colors text-on-primary">
            <Bell className="w-5 h-5" />
          </button>
          <div className="hidden md:flex items-center gap-4 ml-2">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button className="text-sm font-semibold tracking-wider text-on-primary hover:text-secondary-container transition-colors py-2 px-4 rounded-full">
                  Sign In
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="text-sm font-semibold tracking-wider bg-on-primary text-[#121212] py-2 px-4 rounded-full hover:bg-secondary-container transition-colors">
                  Sign Up
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <UserButton 
                appearance={{
                  elements: {
                    userButtonAvatarBox: "w-9 h-9"
                  }
                }}
              />
            </Show>
          </div>
        </div>
      </div>
    </header>
  );
}
