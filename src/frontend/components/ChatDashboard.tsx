"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { Send, Map as MapIcon, PersonStanding, Hotel, Utensils, Navigation, PlaneTakeoff, Search, Bell, ArrowLeft, Bot, User as UserIcon, Wallet, Plus, Minus } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';
import { RichItineraryCards } from './RichItineraryCards';
import { useMapStore } from '@/frontend/hooks/useMapStore';
import { PlaceDetailsModal } from './cards/PlaceDetailsModal';

const MapPanel = dynamic(() => import('./MapPanel'), { ssr: false, loading: () => <div className="w-full h-full bg-[#121212] animate-pulse rounded-2xl"></div> });

export function ChatDashboard() {
  const [agentUpdates, setAgentUpdates] = useState<{agent: string, status: string, message: string, timestamp: number}[]>([]);
  const [messages, setMessages] = useState<any[]>([
    {
      id: 1,
      role: 'assistant',
      content: 'Hi there! I can help you plan your itinerary. Where would you like to explore today?',
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [isSeparateBudget, setIsSeparateBudget] = useState(false);
  const [overallBudget, setOverallBudget] = useState(5000);
  const [hotelBudget, setHotelBudget] = useState(2500);
  const [travelBudget, setTravelBudget] = useState(2500);
  const [isBudgetExpanded, setIsBudgetExpanded] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(true);
  const [tripTitle, setTripTitle] = useState('New Adventure');
  const [originCity, setOriginCity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [adults, setAdults] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const setMapData = useMapStore(state => state.setMapData);

  const searchParams = useSearchParams();
  const searchId = searchParams.get('id');

  React.useEffect(() => {
    if (searchId) {
      setIsLoading(true);
      fetch(`/api/searches/${searchId}`)
        .then(res => res.json())
        .then(data => {
          if (data.search && data.search.resultSummary) {
            const { resultSummary, rawPrompt } = data.search;
            
            let savedTitle = resultSummary.destination || 'Saved Trip';
            let savedContent = resultSummary.chatResponse || `# TITLE: ${savedTitle} Adventure\n\nHere is your saved trip data!`;
            
            const titleMatch = savedContent.match(/# TITLE:\s*(.+)/);
            if (titleMatch) {
              savedTitle = titleMatch[1].trim();
              savedContent = savedContent.replace(/# TITLE:\s*(.+)\n*/, '').trimStart();
            }

            setTripTitle(savedTitle);
            setShowSetupModal(false);

            setMessages([
              {
                id: 1,
                role: 'assistant',
                content: 'Hi there! I can help you plan your itinerary. Where would you like to explore today?',
              },
              {
                id: 2,
                role: 'user',
                content: resultSummary.userMessage || rawPrompt
              },
              {
                id: 3,
                role: 'assistant',
                content: (
                  <div className="flex flex-col gap-4">
                    <p className="whitespace-pre-wrap leading-relaxed">{savedContent}</p>
                    <RichItineraryCards data={resultSummary} />
                  </div>
                ),
                data: resultSummary
              }
            ]);
            
            // Re-plot map points if available
            if (resultSummary.hotels || resultSummary.venues) {
              setMapData(resultSummary.hotels || [], resultSummary.venues || []);
            }
          }
        })
        .catch(err => console.error("Failed to load past search:", err))
        .finally(() => setIsLoading(false));
    }
  }, [searchId, setMapData]);

  const getIncrement = () => currency === 'INR' ? 10000 : 1000;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue;
    const newMessages = [...messages, { id: Date.now(), role: 'user', content: userText }];
    setMessages(newMessages);
    setInputValue('');
    setIsLoading(true);
    setAgentUpdates([]);

    let assistantMsgId = Date.now() + 1;

    try {
      // Append budget to the prompt so the LLM extracts it correctly
      const budgetPrompt = isSeparateBudget 
        ? ` My budget is ${currencySymbol}${hotelBudget} ${currency} for hotels and ${currencySymbol}${travelBudget} ${currency} for flights.`
        : ` My total budget is ${currencySymbol}${overallBudget} ${currency}.`;
      
      const setupPrompt = originCity 
        ? ` I am flying from ${originCity}. The trip is from ${startDate || 'today'} to ${endDate || 'next week'}. There are ${adults} adults and ${childrenCount} children.`
        : ` The trip is from ${startDate || 'today'} to ${endDate || 'next week'}. There are ${adults} adults and ${childrenCount} children.`;

      const fullPrompt = userText + setupPrompt + budgetPrompt;

      const lastDataMessage = messages.slice().reverse().find(m => m.role === 'assistant' && m.data);
      const previousContext = lastDataMessage?.data?.request || null;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: fullPrompt, userMessage: userText, previousContext }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to process request');
      }

      // Stream the response
      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let fullText = '';
      let hasStartedStreaming = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (!hasStartedStreaming) {
          hasStartedStreaming = true;
          setIsLoading(false); // remove the 3 dots
          setMessages(prev => [
            ...prev,
            { id: assistantMsgId, role: 'assistant', content: '', streamingText: '' }
          ]);
        }

        const chunk = decoder.decode(value, { stream: true });
        fullText += chunk;

        // --- Extract and remove Agent Updates ---
        const updateRegex = /__AGENT_UPDATE__([\s\S]*?)__AGENT_UPDATE__/g;
        let match;
        while ((match = updateRegex.exec(fullText)) !== null) {
          try {
            const update = JSON.parse(match[1]);
            setAgentUpdates(prev => {
              // Replace existing update for the same agent if it's there
              const filtered = prev.filter(u => u.agent !== update.agent);
              return [...filtered, update].sort((a, b) => a.timestamp - b.timestamp);
            });
          } catch(e) {}
        }
        fullText = fullText.replace(/__AGENT_UPDATE__[\s\S]*?__AGENT_UPDATE__\n?/g, '');
        // ----------------------------------------

        // Extract title if present
        let displayFullText = fullText;
        const titleMatch = fullText.match(/# TITLE:\s*(.+)/);
        if (titleMatch) {
          setTripTitle(titleMatch[1].trim());
          displayFullText = fullText.replace(/# TITLE:\s*(.+)\n*/, '').trimStart();
        }

        // Check if we've received the data delimiter
        const dataMatch = fullText.match(/__DATA__([\s\S]+)__DATA__/);
        if (dataMatch) {
          // Extract the text portion (before __DATA__)
          const textPart = fullText.split('__DATA__')[0].trim();
          const jsonPart = dataMatch[1];

          try {
            const data = JSON.parse(jsonPart);

            // Update map store
            setMapData(data.hotels || [], data.venues || []);

            // Finalize the message with both text and rich cards
            setMessages(prev =>
              prev.map(m =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: (
                        <div className="flex flex-col gap-4">
                          <p className="whitespace-pre-wrap leading-relaxed">{displayFullText.split('__DATA__')[0].trim()}</p>
                          <RichItineraryCards data={data} />
                        </div>
                      ),
                      streamingText: undefined,
                    }
                  : m
              )
            );
          } catch (parseError) {
            console.error('[chat] Failed to parse data chunk:', parseError);
          }
          break;
        } else {
          // Still streaming text — update the placeholder
          setMessages(prev =>
            prev.map(m =>
              m.id === assistantMsgId
                ? { ...m, streamingText: displayFullText }
                : m
            )
          );
        }
      }
    } catch (error: any) {
      setMessages(prev => [
        ...prev.filter(m => m.id !== assistantMsgId),
        {
          id: Date.now(),
          role: 'assistant',
          content: `Oops! An error occurred: ${error.message}. Please try again.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[#121212] text-white min-h-screen overflow-hidden flex flex-col font-sans antialiased">
      {/* Trip Setup Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in flex flex-col gap-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <PlaneTakeoff className="text-secondary-container" /> New Trip Setup
            </h2>
            
            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-white/70">Origin City</label>
                <input 
                  type="text" 
                  value={originCity}
                  onChange={e => setOriginCity(e.target.value)}
                  placeholder="e.g. New York, London, Delhi"
                  className="w-full bg-[#242424] text-white placeholder:text-white/30 rounded-lg px-4 py-2.5 border border-white/10 focus:border-secondary-container focus:outline-none transition-colors"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-sm font-semibold text-white/70">Start Date</label>
                  <input 
                    type="date" 
                    value={startDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full bg-[#242424] text-white rounded-lg px-4 py-2.5 border border-white/10 focus:border-secondary-container focus:outline-none transition-colors [color-scheme:dark]"
                  />
                </div>
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-sm font-semibold text-white/70">End Date</label>
                  <input 
                    type="date" 
                    value={endDate}
                    min={startDate || new Date().toISOString().split('T')[0]}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full bg-[#242424] text-white rounded-lg px-4 py-2.5 border border-white/10 focus:border-secondary-container focus:outline-none transition-colors [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-sm font-semibold text-white/70">Adults</label>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setAdults(Math.max(1, adults - 1))} className="bg-white/5 hover:bg-white/10 text-white p-2 rounded transition-colors"><Minus size={16} /></button>
                    <input type="number" value={adults} onChange={e => setAdults(Number(e.target.value))} className="w-full bg-[#242424] text-white rounded py-2 outline-none border border-transparent focus:border-white/20 text-center" min="1" />
                    <button onClick={() => setAdults(adults + 1)} className="bg-white/5 hover:bg-white/10 text-white p-2 rounded transition-colors"><Plus size={16} /></button>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-sm font-semibold text-white/70">Children</label>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))} className="bg-white/5 hover:bg-white/10 text-white p-2 rounded transition-colors"><Minus size={16} /></button>
                    <input type="number" value={childrenCount} onChange={e => setChildrenCount(Number(e.target.value))} className="w-full bg-[#242424] text-white rounded py-2 outline-none border border-transparent focus:border-white/20 text-center" min="0" />
                    <button onClick={() => setChildrenCount(childrenCount + 1)} className="bg-white/5 hover:bg-white/10 text-white p-2 rounded transition-colors"><Plus size={16} /></button>
                  </div>
                </div>
              </div>

              {/* Bring the budget controls in here for simplicity */}
              <div className="pt-2 border-t border-white/10 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-white/70">Trip Budget</span>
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

                <div className="flex items-center gap-2 mb-2">
                  <input 
                    type="checkbox" 
                    id="modalSeparateBudget" 
                    checked={isSeparateBudget} 
                    onChange={(e) => setIsSeparateBudget(e.target.checked)}
                    className="rounded border-white/20 bg-transparent text-secondary-container focus:ring-1 focus:ring-secondary-container/50 w-3.5 h-3.5" 
                  />
                  <label htmlFor="modalSeparateBudget" className="text-xs text-white/70 cursor-pointer hover:text-white transition-colors">
                    Separate Hotel and Travel budget
                  </label>
                </div>

                {!isSeparateBudget ? (
                  <div className="flex items-center gap-2">
                    <button onClick={() => setOverallBudget(Math.max(0, overallBudget - getIncrement()))} className="bg-white/5 hover:bg-white/10 text-white p-2 rounded transition-colors"><Minus size={16} /></button>
                    <div className="flex-1 relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50">{currencySymbol}</span>
                      <input type="number" value={overallBudget} onChange={(e) => setOverallBudget(Number(e.target.value))} className="w-full bg-[#242424] text-white rounded py-2 pl-8 pr-3 outline-none border border-transparent focus:border-white/20 text-center" />
                    </div>
                    <button onClick={() => setOverallBudget(overallBudget + getIncrement())} className="bg-white/5 hover:bg-white/10 text-white p-2 rounded transition-colors"><Plus size={16} /></button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white/50 w-12">Hotel</span>
                      <button onClick={() => setHotelBudget(Math.max(0, hotelBudget - getIncrement()))} className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"><Minus size={14} /></button>
                      <div className="flex-1 relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-white/50 text-xs">{currencySymbol}</span>
                        <input type="number" value={hotelBudget} onChange={(e) => setHotelBudget(Number(e.target.value))} className="w-full bg-[#242424] text-white text-sm rounded py-1.5 pl-6 pr-2 outline-none border border-transparent focus:border-white/20 text-center" />
                      </div>
                      <button onClick={() => setHotelBudget(hotelBudget + getIncrement())} className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"><Plus size={14} /></button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white/50 w-12">Flight</span>
                      <button onClick={() => setTravelBudget(Math.max(0, travelBudget - getIncrement()))} className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"><Minus size={14} /></button>
                      <div className="flex-1 relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-white/50 text-xs">{currencySymbol}</span>
                        <input type="number" value={travelBudget} onChange={(e) => setTravelBudget(Number(e.target.value))} className="w-full bg-[#242424] text-white text-sm rounded py-1.5 pl-6 pr-2 outline-none border border-transparent focus:border-white/20 text-center" />
                      </div>
                      <button onClick={() => setTravelBudget(travelBudget + getIncrement())} className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded transition-colors"><Plus size={14} /></button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button 
              onClick={() => setShowSetupModal(false)}
              disabled={!originCity.trim()}
              className="w-full bg-secondary-container hover:bg-secondary-container/90 text-black font-bold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start Planning
            </button>
          </div>
        </div>
      )}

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
            <Link href="/dashboard" className="text-sm font-semibold tracking-wider text-secondary-container border-b-2 border-secondary-container pb-1 transition-colors duration-200">Itinerary</Link>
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
      <main className="flex-1 flex flex-col md:flex-row h-full pt-[80px] md:pt-[80px] pb-[80px] md:pb-0 px-4 md:px-6 gap-4 w-full">
        
        {/* Left Pane: Chat Window */}
        <section className="w-full md:w-[45%] lg:w-[40%] h-[calc(100vh-100px)] bg-[#1a1a1a] rounded-2xl border border-white/10 flex flex-col relative z-10 overflow-hidden mt-4">
          <div className="p-3 md:px-5 md:py-3 border-b border-white/10 bg-[#1a1a1a] z-10 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Link href="/dashboard" className="text-white/60 hover:text-white transition-colors">
                  <ArrowLeft size={16} />
                </Link>
                <div>
                  <h1 className="text-lg md:text-xl font-bold text-white leading-tight">{tripTitle}</h1>
                  <p className="text-white/50 text-[11px] leading-tight mt-0.5">
                    {startDate && endDate ? `${new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${new Date(endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'Plan your next trip'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsBudgetExpanded(!isBudgetExpanded)}
                className={`p-1.5 rounded-lg transition-colors ${isBudgetExpanded ? 'bg-secondary-container/20 text-secondary-container' : 'bg-white/5 hover:bg-white/10 text-white/70'}`}
                title="Budget Settings"
              >
                <Wallet size={16} />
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
              <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div 
                  className={`rounded-2xl p-4 shadow-sm flex flex-col gap-3 ${
                    msg.role === 'user' 
                      ? 'bg-white/10 text-white rounded-tr-sm max-w-[90%]' 
                      : 'bg-transparent text-white/90 border border-white/5 rounded-tl-sm w-full'
                  }`}
                >
                  <div className={`flex items-center gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-white/20' : 'bg-secondary-container/20 text-secondary-container'}`}>
                      {msg.role === 'user' ? <UserIcon size={12} /> : <Bot size={12} />}
                    </div>
                    <span className="text-xs font-semibold text-white/50">{msg.role === 'user' ? 'You' : 'Miles'}</span>
                  </div>
                  <div className="text-sm leading-relaxed">
                    {msg.streamingText !== undefined ? (
                      <p className="whitespace-pre-wrap">{msg.streamingText}<span className="inline-block w-1.5 h-4 bg-secondary-container animate-pulse ml-0.5 align-middle" /></p>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {/* Progress Tracker (shows while loading OR if updates exist and streaming) */}
            {(isLoading || (agentUpdates.length > 0 && messages[messages.length - 1]?.streamingText !== undefined)) && (
              <div className="flex w-full justify-start animate-fade-in-up">
                <div className="w-full rounded-2xl p-4 shadow-sm bg-transparent text-white/90 border border-white/5 rounded-tl-sm flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-secondary-container/20 text-secondary-container">
                      <Bot size={12} />
                    </div>
                    <span className="text-xs font-semibold text-white/50 flex items-center gap-2">
                      Miles <span className="text-secondary-container/70 font-mono tracking-wider text-[10px]">PLANNING...</span>
                    </span>
                  </div>
                  
                  <div className="space-y-3 pl-8">
                    {agentUpdates.map((update, idx) => (
                      <div key={idx} className="flex items-center gap-3 text-sm">
                        {update.status === 'started' ? (
                          <div className="w-3 h-3 border-2 border-secondary-container border-t-transparent rounded-full animate-spin shrink-0" />
                        ) : update.status === 'done' ? (
                          <div className="text-green-400 shrink-0 text-xs">✓</div>
                        ) : (
                          <div className="text-red-400 shrink-0 text-xs">✗</div>
                        )}
                        <span className={update.status === 'started' ? 'text-white/80' : 'text-white/40'}>
                          {update.message}
                        </span>
                      </div>
                    ))}
                    
                    {isLoading && agentUpdates.length === 0 && (
                      <div className="flex items-center gap-1.5 h-5">
                        <div className="w-1.5 h-1.5 bg-secondary-container rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-secondary-container rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-1.5 h-1.5 bg-secondary-container rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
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
        <section className="hidden md:block w-[55%] lg:w-[60%] h-[calc(100vh-100px)] relative bg-[#121212] rounded-2xl mt-4">
          <MapPanel />
        </section>
      </main>

      {/* BottomNavBar (Mobile) */}
      <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 py-3 md:hidden bg-[#121212]/90 backdrop-blur-lg shadow-[0px_-4px_16px_rgba(0,0,0,0.5)] border-t border-white/10 z-50">
        <Link href="/" className="flex flex-col items-center justify-center text-white/50 hover:bg-white/5 rounded-full p-2 transition-all">
          <PlaneTakeoff size={24} />
          <span className="font-semibold text-[10px] mt-1">Explore</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-secondary-container scale-90 transition-all p-2">
          <MapIcon size={24} className="fill-secondary-container opacity-20" />
          <span className="font-semibold text-[10px] mt-1">Itinerary</span>
        </Link>
        <Link href="/dashboard" className="flex flex-col items-center justify-center text-white/50 hover:bg-white/5 rounded-full p-2 transition-all">
          <UserIcon size={24} />
          <span className="font-semibold text-[10px] mt-1">My Trips</span>
        </Link>
      </nav>
      
      <PlaceDetailsModal />
    </div>
  );
}
