"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { Send, Map as MapIcon, PersonStanding, Hotel, Utensils, Navigation, PlaneTakeoff, Search, Bell, ArrowLeft, User as UserIcon, Wallet, Plus, Minus, ChevronDown, ChevronUp, X } from 'lucide-react';
import { UserButton } from '@clerk/nextjs';
import { RichItineraryCards } from './RichItineraryCards';
import { useMapStore } from '@/frontend/hooks/useMapStore';
import { PlaceDetailsModal } from './cards/PlaceDetailsModal';
import { MapToggleButton } from './ui/MapToggleButton';

const MapPanel = dynamic(() => import('./MapPanel'), { ssr: false, loading: () => <div className="w-full h-full bg-[#121212] animate-pulse rounded-2xl"></div> });

function renderInlineMarkdown(text: string): React.ReactNode {
  // Regex matches:
  // 1-3: ****bold**** or **bold** (2 to 4 asterisks)
  // 4-6: *italic* or _italic_
  // 7-8: [text](url)
  const regex = /(\*{2,4})([^*]+)(\*{2,4})|(\*|_)([^*_]+)(\*|_)|\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[1] && match[2] && match[3]) {
      // Bold (translates ****bold**** or **bold** to bold)
      parts.push(
        <strong key={match.index} className="font-bold text-white tracking-wide">
          {match[2]}
        </strong>
      );
    } else if (match[4] && match[5]) {
      // Italic
      parts.push(
        <em key={match.index} className="italic text-white/90">
          {match[5]}
        </em>
      );
    } else if (match[7] && match[8]) {
      // Link
      parts.push(
        <a
          key={match.index}
          href={match[8]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-secondary-container underline underline-offset-2 hover:text-white transition-colors"
        >
          {match[7]}
        </a>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

function FormattedMessageContent({ text }: { text: string }) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className="space-y-2 text-sm leading-relaxed text-white/90">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-base font-bold text-white mt-3 mb-1">
              {renderInlineMarkdown(trimmed.replace(/^###\s*/, ''))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={idx} className="text-lg font-bold text-white mt-4 mb-1">
              {renderInlineMarkdown(trimmed.replace(/^##\s*/, ''))}
            </h3>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={idx} className="text-xl font-bold text-white mt-4 mb-2">
              {renderInlineMarkdown(trimmed.replace(/^#\s*/, ''))}
            </h2>
          );
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-container mt-2 shrink-0 opacity-80" />
              <span>{renderInlineMarkdown(trimmed.replace(/^[-*]\s*/, ''))}</span>
            </div>
          );
        }

        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-xs font-mono text-secondary-container font-semibold mt-0.5 shrink-0">
                {numMatch[1]}.
              </span>
              <span>{renderInlineMarkdown(numMatch[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

function AgentWorkflowSteps({ updates, isStreaming }: { updates: {agent: string, status: string, message: string, timestamp: number}[], isStreaming?: boolean }) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (!updates || updates.length === 0) {
    if (!isStreaming) return null;
    return (
      <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 mb-3 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-container opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary-container"></span>
          </div>
          <span className="text-xs text-white/70 animate-pulse font-medium">
            Analyzing your travel route & preferences...
          </span>
        </div>
      </div>
    );
  }

  const allDone = updates.length > 0 && updates.every(u => u.status === 'done');

  return (
    <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl overflow-hidden mb-3 backdrop-blur-sm transition-all duration-200">
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-3 py-2 flex items-center justify-between cursor-pointer hover:bg-white/[0.02] border-b border-white/[0.06] select-none"
      >
        <div className="flex items-center gap-2">
          {allDone ? (
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-[9px] shrink-0">
              ✓
            </div>
          ) : (
            <div className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-container opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary-container"></span>
            </div>
          )}
          <span className="text-[11px] font-semibold tracking-wider text-white/60 uppercase">
            Trip Sourcing Workflow ({updates.length} step{updates.length > 1 ? 's' : ''})
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-white/40 hover:text-white/70">
          <span className="text-[10px]">{isExpanded ? 'Hide' : 'Details'}</span>
          {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </div>
      </div>

      {isExpanded && (
        <div className="p-3 space-y-2.5 animate-fade-in">
          {updates.map((update, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs">
              {update.status === 'started' ? (
                <div className="relative flex h-3 w-3 shrink-0 items-center justify-center mt-0.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-container opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary-container"></span>
                </div>
              ) : update.status === 'done' ? (
                <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <svg className="w-2.5 h-2.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              ) : (
                <div className="w-3.5 h-3.5 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-amber-400 text-[10px] font-bold">!</span>
                </div>
              )}
              <span className={update.status === 'started' ? 'text-white/90 font-medium' : update.status === 'done' ? 'text-white/50' : 'text-amber-300/70'}>
                {update.message}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
  const [showMobileMap, setShowMobileMap] = useState(false);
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSetupModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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

            // SYNC STATE VARS SO FOLLOW UPS DON'T RESET BUDGET TO 5000
            const req = resultSummary.request;
            if (req) {
              if (req.totalBudget) {
                setOverallBudget(req.totalBudget.amount);
                setCurrency(req.totalBudget.currency);
                setCurrencySymbol(req.totalBudget.currency === 'USD' ? '$' : req.totalBudget.currency === 'EUR' ? '€' : '₹');
              }
              if (req.subBudgets && (req.subBudgets.hotels || req.subBudgets.flights)) {
                setIsSeparateBudget(true);
                if (req.subBudgets.hotels) setHotelBudget(req.subBudgets.hotels);
                if (req.subBudgets.flights) setTravelBudget(req.subBudgets.flights);
              }
              if (req.departureDate) setStartDate(req.departureDate);
              if (req.returnDate) setEndDate(req.returnDate);
              if (req.origin?.city) setOriginCity(req.origin.city);
              if (req.roomConfig) {
                setAdults(req.roomConfig.adults || 1);
                setChildrenCount(req.roomConfig.children || 0);
              }
            }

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
                    <FormattedMessageContent text={savedContent} />
                    <RichItineraryCards data={resultSummary} />
                  </div>
                ),
                rawText: savedContent,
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
    const userMsgId = Date.now();
    const assistantMsgId = userMsgId + 1;

    // Immediately push BOTH user message AND assistant message so there is strictly ONE bubble for Miles
    setMessages(prev => [
      ...prev,
      { id: userMsgId, role: 'user', content: userText },
      { 
        id: assistantMsgId, 
        role: 'assistant', 
        content: '', 
        streamingText: '', 
        agentUpdates: [], 
        isStreaming: true 
      }
    ]);
    setInputValue('');
    setIsLoading(true);
    setAgentUpdates([]);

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
      // Send the full data object so the backend can distill hotels, venues, dayPlan, and request details
      const previousContext = lastDataMessage?.data || null;

      // Extract sliding window of last 6 text messages for conversational continuity
      const recentChatHistory = messages
        .filter(m => (m.role === 'user' || m.role === 'assistant') && m.id !== assistantMsgId && m.id !== userMsgId)
        .slice(-6)
        .map(m => {
          let text = '';
          if (typeof m.content === 'string') {
            text = m.content;
          } else if (m.rawText) {
            text = m.rawText;
          }
          return { role: m.role, content: text };
        })
        .filter(m => m.content && m.content.trim().length > 0);

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: fullPrompt, 
          userMessage: userText, 
          previousContext,
          chatHistory: recentChatHistory 
        }),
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

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        fullText += chunk;

        // --- Extract and remove Agent Updates ---
        const updateRegex = /__AGENT_UPDATE__([\s\S]*?)__AGENT_UPDATE__/g;
        let match;
        while ((match = updateRegex.exec(fullText)) !== null) {
          try {
            const update = JSON.parse(match[1]);
            setAgentUpdates(prev => {
              const filtered = prev.filter(u => u.agent !== update.agent);
              return [...filtered, update].sort((a, b) => a.timestamp - b.timestamp);
            });
            setMessages(prev =>
              prev.map(m =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      agentUpdates: [
                        ...(m.agentUpdates || []).filter((u: any) => u.agent !== update.agent),
                        update
                      ].sort((a: any, b: any) => a.timestamp - b.timestamp)
                    }
                  : m
              )
            );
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
          const jsonPart = dataMatch[1];

          try {
            const data = JSON.parse(jsonPart);

            // Update map store
            setMapData(data.hotels || [], data.venues || []);
            
            // If the backend created a new search DB record, update URL
            if (data.searchId) {
              const currentUrl = new URL(window.location.href);
              if (!currentUrl.searchParams.has('id')) {
                currentUrl.searchParams.set('id', data.searchId);
                window.history.pushState({}, '', currentUrl.toString());
              }
            }

            const finalSummaryText = displayFullText.split('__DATA__')[0].trim();

            // Finalize the message with both formatted text and rich cards
            setMessages(prev =>
              prev.map(m =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: (
                        <div className="flex flex-col gap-4">
                          <FormattedMessageContent text={finalSummaryText} />
                          <RichItineraryCards data={data} />
                        </div>
                      ),
                      rawText: finalSummaryText,
                      data: data, // attach data so follow-ups can read previousContext
                      streamingText: undefined,
                      isStreaming: false,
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
                ? { ...m, streamingText: displayFullText, isStreaming: true }
                : m
            )
          );
        }
      }

      // If the stream finished and we never found __DATA__, it was a follow-up!
      if (!fullText.includes('__DATA__')) {
        const finalText = fullText.trim();
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: <FormattedMessageContent text={finalText || "Sorry, I'm having trouble answering right now. Could you try again?"} />,
                  rawText: finalText,
                  streamingText: undefined,
                  isStreaming: false,
                }
              : m
          )
        );
      }
    } catch (error: any) {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: <FormattedMessageContent text={`Oops! An error occurred: ${error.message}. Please try again.`} />,
                streamingText: undefined,
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[#121212] text-white min-h-screen overflow-hidden flex flex-col font-sans antialiased">
      {/* Trip Setup Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop (clicking outside closes the modal) */}
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity cursor-pointer"
            onClick={() => setShowSetupModal(false)}
          />

          {/* Modal Container */}
          <div className="relative z-10 bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in flex flex-col gap-6">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <PlaneTakeoff className="text-secondary-container" /> New Trip Setup
              </h2>
              <button
                type="button"
                onClick={() => setShowSetupModal(false)}
                className="text-white/40 hover:text-white hover:bg-white/10 p-2 rounded-full transition-colors cursor-pointer"
                title="Close"
                aria-label="Close setup modal"
              >
                <X size={20} />
              </button>
            </div>
            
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

            <div className="flex gap-3">
              <button 
                type="button"
                onClick={() => setShowSetupModal(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white font-medium py-3 rounded-xl transition-all border border-white/10 cursor-pointer"
              >
                Close
              </button>
              <button 
                type="button"
                onClick={() => setShowSetupModal(false)}
                disabled={!originCity.trim()}
                className="flex-[2] bg-secondary-container hover:bg-secondary-container/90 text-black font-bold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Start Planning
              </button>
            </div>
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
              <div className="flex items-center gap-1.5">
                <button 
                  onClick={() => setShowSetupModal(true)}
                  className="p-1.5 rounded-lg transition-colors bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
                  title="Trip Setup"
                >
                  <PlaneTakeoff size={16} />
                </button>
                <button 
                  onClick={() => setIsBudgetExpanded(!isBudgetExpanded)}
                  className={`p-1.5 rounded-lg transition-colors ${isBudgetExpanded ? 'bg-secondary-container/20 text-secondary-container' : 'bg-white/5 hover:bg-white/10 text-white/70'}`}
                  title="Budget Settings"
                >
                  <Wallet size={16} />
                </button>
              </div>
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
                  <div className={`flex items-center gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-white/10 ${msg.role === 'user' ? 'bg-white/20' : 'bg-[#e2a871]/20 shadow-sm'}`}>
                      {msg.role === 'user' 
                        ? <UserIcon size={14} className="text-white" />
                        : <Image src="/mascot.png" alt="Miles" width={32} height={32} unoptimized priority className="w-full h-full object-cover" />
                      }
                    </div>
                    <span className="text-xs font-semibold text-white/50">{msg.role === 'user' ? 'You' : 'Miles'}</span>
                  </div>

                  <div className="text-sm leading-relaxed">
                    {msg.role === 'assistant' && (
                      <AgentWorkflowSteps updates={msg.agentUpdates || []} isStreaming={msg.isStreaming} />
                    )}

                    {msg.streamingText ? (
                      <div>
                        <FormattedMessageContent text={msg.streamingText} />
                        <span className="inline-block w-1.5 h-4 bg-secondary-container animate-pulse ml-0.5 align-middle" />
                      </div>
                    ) : (
                      msg.content ? (
                        <div>
                          {typeof msg.content === 'string' ? (
                            <FormattedMessageContent text={msg.content} />
                          ) : (
                            msg.content
                          )}
                        </div>
                      ) : null
                    )}
                  </div>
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
        <section 
          className={`
            fixed inset-0 z-40 bg-[#121212] transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]
            md:static md:block md:w-[55%] lg:w-[60%] md:h-[calc(100vh-100px)] md:mt-4 md:rounded-2xl md:pointer-events-auto
            ${showMobileMap ? 'max-md:clip-path-spill-open max-md:pointer-events-auto' : 'max-md:clip-path-spill-closed max-md:pointer-events-none'}
          `}
        >
          <MapPanel />
        </section>
      </main>

      {/* Mobile Map Toggle Button */}
      <div className="md:hidden">
        <MapToggleButton showMap={showMobileMap} onClick={() => setShowMobileMap(!showMobileMap)} />
      </div>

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
