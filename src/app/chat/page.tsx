"use client";

import { Suspense } from 'react';
import { ChatDashboard } from '@/frontend/components/ChatDashboard';

export default function PlanPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-[#121212] flex items-center justify-center text-white">Loading...</div>}>
      <ChatDashboard />
    </Suspense>
  );
}
