"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Send, Map as MapIcon, PersonStanding, Hotel, Utensils, Navigation, PlaneTakeoff, Search, Bell, ArrowLeft, Bot, User as UserIcon, Wallet, Plus, Minus } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';

export function ChatDashboard() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Hi there! I can help you plan your itinerary. Where would you like to explore today?',
    },
    {
      id: 2,
      role: 'user',
      content: 'I want to go to Tokyo for 7 days!',
    },
    {
      id: 3,
      role: 'assistant',
      content: 'Tokyo is an amazing choice. I\'ve marked a few key areas on the map. Let\'s start with finding a place to stay. Do you prefer something central like Shinjuku, or more traditional like Asakusa?',
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [isSeparateBudget, setIsSeparateBudget] = useState(false);
  const [overallBudget, setOverallBudget] = useState(5000);
  const [hotelBudget, setHotelBudget] = useState(2500);
  const [travelBudget, setTravelBudget] = useState(2500);
  const [isBudgetExpanded, setIsBudgetExpanded] = useState(false);

  const getIncrement = () => currency === 'INR' ? 10000 : 1000;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    setMessages([...messages, { id: Date.now(), role: 'user', content: inputValue }]);
    setInputValue('');
  };

  return (
    <div className="bg-[#121212] text-white min-h-screen overflow-hidden flex flex-col font-sans antialiased">
      {/* TopAppBar (Web) */}
      <header className="hidden md:block fixed top-0 w-full z-50 bg-[#121212]/80 backdrop-blur-xl border-b border-white/10">
        <div className="flex items-center px-4 md:px-10 h-20 w-full">
          <div className="flex flex-1 justify-start">
            <Link href="/" className="flex items-center gap-2 cursor-pointer">
              <PlaneTakeoff className="text-secondary-container w-8 h-8" />
              <span className="text-xl md:text-2xl font-bold tracking-tighter text-white">Miles</span>
            </Link>
          </div>
          
          <nav className="hidden md:flex items-center gap-6 justify-center">
            <Link href="/" className="text-sm font-semibold tracking-wider text-white/50 hover:text-secondary-container transition-colors duration-200">Explore</Link>
            <Link href="/chat" className="text-sm font-semibold tracking-wider text-secondary-container border-b-2 border-secondary-container pb-1 transition-colors duration-200">Itinerary</Link>
            <Link href="/dashboard" className="text-sm font-semibold tracking-wider text-white/50 hover:text-secondary-container transition-colors duration-200">My Trips</Link>
          </nav>

          <div className="flex flex-1 items-center gap-3 justify-end">
            <button className="p-2 rounded-full hover:bg-white/10 transition-colors text-white">
              <Search className="w-5 h-5" />
            </button>
            <button className="p-2 rounded-full hover:bg-white/10 transition-colors text-white">
              <Bell className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2 ml-2">
              <UserButton 
                appearance={{
                  elements: {
                    userButtonAvatarBox: "w-8 h-8 border border-white/20"
                  }
                }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:flex-row h-full pt-[80px] md:pt-[80px] pb-[80px] md:pb-0 px-4 md:px-6 gap-4 max-w-[1600px] mx-auto w-full">
        
        {/* Left Pane: Chat Window */}
        <section className="w-full md:w-[45%] lg:w-[40%] h-[calc(100vh-100px)] bg-[#1a1a1a] rounded-2xl border border-white/10 flex flex-col relative z-10 overflow-hidden mt-4">
          <div className="p-4 md:p-6 pb-4 border-b border-white/10 bg-[#1a1a1a] z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Link href="/dashboard" className="text-white/60 hover:text-white transition-colors">
                  <ArrowLeft size={20} />
                </Link>
                <div>
                  <h1 className="text-xl md:text-2xl font-bold text-white mb-0.5">Tokyo Immersive</h1>
                  <p className="text-white/50 text-xs">Date: Oct 12, 2026 to Oct 18, 2026</p>
                </div>
              </div>
              <button 
                onClick={() => setIsBudgetExpanded(!isBudgetExpanded)}
                className={`p-2 rounded-lg transition-colors ${isBudgetExpanded ? 'bg-secondary-container/20 text-secondary-container' : 'bg-white/5 hover:bg-white/10 text-white/70'}`}
                title="Budget Settings"
              >
                <Wallet size={18} />
              </button>
            </div>
            
            {isBudgetExpanded && (
              <div className="mt-4 pt-4 border-t border-white/10 animate-fade-in space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-white">Trip Budget</span>
                  <select 
                    className="bg-[#242424] text-white text-xs border border-white/10 rounded px-2 py-1 outline-none focus:border-white/30"
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      if (e.target.value === 'USD') setCurrencySymbol('$');
                      if (e.target.value === 'EUR') setCurrencySymbol('€');
                      if (e.target.value === 'INR') setCurrencySymbol('₹');
                    }}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 mb-4">
                  <input 
                    type="checkbox" 
                    id="separateBudget" 
                    checked={isSeparateBudget} 
                    onChange={(e) => setIsSeparateBudget(e.target.checked)}
                    className="rounded border-white/20 bg-transparent text-secondary-container focus:ring-1 focus:ring-secondary-container/50 w-3.5 h-3.5" 
                  />
                  <label htmlFor="separateBudget" className="text-xs text-white/70 cursor-pointer hover:text-white transition-colors">
                    Separate Hotel and Travel budget
                  </label>
                </div>

                {!isSeparateBudget ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-white/50 mb-1">
                      <span>Overall Budget</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setOverallBudget(Math.max(0, overallBudget - getIncrement()))}
                        className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <div className="flex-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">{currencySymbol}</span>
                        <input 
                          type="number" 
                          value={overallBudget}
                          onChange={(e) => setOverallBudget(Number(e.target.value))}
                          className="w-full bg-[#242424] text-white text-sm rounded py-1.5 pl-8 pr-3 outline-none border border-transparent focus:border-white/20 text-center"
                        />
                      </div>
                      <button 
                        onClick={() => setOverallBudget(overallBudget + getIncrement())}
                        className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-white/50 mb-1">
                        <span>Hotel Budget</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setHotelBudget(Math.max(0, hotelBudget - getIncrement()))}
                          className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <div className="flex-1 relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">{currencySymbol}</span>
                          <input 
                            type="number" 
                            value={hotelBudget}
                            onChange={(e) => setHotelBudget(Number(e.target.value))}
                            className="w-full bg-[#242424] text-white text-sm rounded py-1.5 pl-8 pr-3 outline-none border border-transparent focus:border-white/20 text-center"
                          />
                        </div>
                        <button 
                          onClick={() => setHotelBudget(hotelBudget + getIncrement())}
                          className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-white/50 mb-1">
                        <span>Travel Budget</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setTravelBudget(Math.max(0, travelBudget - getIncrement()))}
                          className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <div className="flex-1 relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">{currencySymbol}</span>
                          <input 
                            type="number" 
                            value={travelBudget}
                            onChange={(e) => setTravelBudget(Number(e.target.value))}
                            className="w-full bg-[#242424] text-white text-sm rounded py-1.5 pl-8 pr-3 outline-none border border-transparent focus:border-white/20 text-center"
                          />
                        </div>
                        <button 
                          onClick={() => setTravelBudget(travelBudget + getIncrement())}
                          className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-white/10' : 'bg-secondary-container/20 text-secondary-container'}`}>
                  {msg.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}
                </div>
                <div 
                  className={`max-w-[75%] rounded-2xl p-4 shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-white/10 text-white rounded-tr-sm' 
                      : 'bg-transparent text-white/90 border border-white/5 rounded-tl-sm'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-[#1a1a1a] border-t border-white/10 z-10">
            <form onSubmit={handleSend} className="relative">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your message..."
                className="w-full bg-[#242424] text-white placeholder:text-white/40 rounded-full py-3.5 pl-5 pr-14 focus:outline-none focus:ring-1 focus:ring-white/20 border border-transparent transition-all text-sm"
              />
              <button 
                type="submit"
                disabled={!inputValue.trim()}
                className="absolute right-2 top-2 bottom-2 aspect-square bg-transparent text-white/40 hover:text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </section>

        {/* Right Pane: Interactive Map */}
        <section className="hidden md:block w-[55%] lg:w-[60%] h-[calc(100vh-100px)] relative bg-[#121212] rounded-2xl border border-white/10 overflow-hidden mt-4">
          <div 
            className="absolute inset-0 w-full h-full bg-cover bg-center grayscale opacity-60 mix-blend-screen"
            style={{ backgroundImage: "url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=2600&dark')" }}
          >
            <div className="absolute inset-0 bg-[#121212]/60"></div>
          </div>
          
          {/* Map Overlay Controls */}
          <div className="absolute top-6 right-6 flex flex-col gap-2 z-20">
            <button className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-lg shadow-sm flex items-center justify-center text-white hover:bg-white/20 border border-white/10 transition-colors">
              <span className="text-xl leading-none">+</span>
            </button>
            <button className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-lg shadow-sm flex items-center justify-center text-white hover:bg-white/20 border border-white/10 transition-colors">
              <span className="text-xl leading-none">-</span>
            </button>
          </div>

          {/* Map Pins */}
          <div className="absolute left-[35%] top-[40%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer z-20">
            <div className="bg-[#4a84e8] shadow-lg w-8 h-8 rounded-full flex items-center gap-1 justify-center relative hover:scale-110 transition-transform cursor-pointer">
              <Hotel className="text-white w-4 h-4" />
              <div className="absolute top-full mt-1 left-1/2 -translate-x-1/2 bg-[#2a2a2a] text-white text-[10px] font-semibold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">Aman Tokyo</div>
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-[#4a84e8]"></div>
            </div>
          </div>

          <div className="absolute left-[65%] top-[55%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer z-20">
            <div className="bg-[#e87a4a] shadow-sm w-8 h-8 rounded-full flex items-center gap-1 justify-center relative hover:scale-110 transition-transform cursor-pointer">
              <Utensils className="text-white w-4 h-4" />
              <div className="absolute top-full mt-1 left-1/2 -translate-x-1/2 bg-[#2a2a2a] text-white text-[10px] font-semibold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">Kyubey Ginza</div>
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-[#e87a4a]"></div>
            </div>
          </div>

          <div className="absolute left-[50%] top-[30%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer z-20">
            <div className="bg-[#4a84e8] shadow-sm w-8 h-8 rounded-full flex items-center gap-1 justify-center relative hover:scale-110 transition-transform cursor-pointer">
              <Hotel className="text-white w-4 h-4" />
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-[#4a84e8]"></div>
            </div>
          </div>

          <div className="absolute left-[45%] top-[65%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer z-20">
            <div className="bg-[#e87a4a] shadow-sm w-8 h-8 rounded-full flex items-center gap-1 justify-center relative hover:scale-110 transition-transform cursor-pointer">
              <Utensils className="text-white w-4 h-4" />
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-[#e87a4a]"></div>
            </div>
          </div>
        </section>
      </main>

      {/* BottomNavBar (Mobile) */}
      <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 py-3 md:hidden bg-[#121212]/90 backdrop-blur-lg shadow-[0px_-4px_16px_rgba(0,0,0,0.5)] border-t border-white/10 z-50">
        <Link href="/" className="flex flex-col items-center justify-center text-white/50 hover:bg-white/5 rounded-full p-2 transition-all">
          <PlaneTakeoff size={24} />
          <span className="font-semibold text-[10px] mt-1">Explore</span>
        </Link>
        <Link href="/chat" className="flex flex-col items-center justify-center text-secondary-container scale-90 transition-all p-2">
          <MapIcon size={24} className="fill-secondary-container opacity-20" />
          <span className="font-semibold text-[10px] mt-1">Itinerary</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-white/50 hover:bg-white/5 rounded-full p-2 transition-all">
          <UserIcon size={24} />
          <span className="font-semibold text-[10px] mt-1">My Trips</span>
        </Link>
      </nav>
    </div>
  );
}
