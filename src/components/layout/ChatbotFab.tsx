'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Bot } from 'lucide-react';

/** Pages with their own fixed bottom button need the chatbot button lifted above it. */
const RAISED_PATH_PREFIXES = ['/facilities'];

function bottomOffset(pathname: string): string {
  if (pathname.startsWith('/report')) return '1rem'; // no bottom nav on the report form
  if (RAISED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return 'calc(var(--bottom-nav-height) + 5rem)';
  }
  return 'calc(var(--bottom-nav-height) + 1rem)';
}

/** Floating chatbot entry point, fixed on screen on every page except the chatbot itself. */
export const ChatbotFab: React.FC = () => {
  const pathname = usePathname();
  if (pathname.startsWith('/chatbot')) return null;

  return (
    <div
      className="fixed inset-x-0 z-40 pointer-events-none"
      style={{ bottom: bottomOffset(pathname) }}
    >
      <div className="w-full max-w-md mx-auto flex justify-end px-4">
        <a
          href="/chatbot"
          aria-label="Tanya AI, buka asisten"
          className="pointer-events-auto flex flex-col items-center gap-1 active:scale-95 transition-transform"
        >
          <span className="w-14 h-14 rounded-full bg-[#011638] text-white shadow-xl border-2 border-white flex items-center justify-center">
            <span className="w-10 h-10 rounded-full bg-[#FFD233] text-[#011638] flex items-center justify-center">
              <Bot size={24} className="chat-robot" aria-hidden="true" />
            </span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white text-[#011638] text-[11px] font-bold shadow-md border border-slate-200 whitespace-nowrap">
            Tanya AI
          </span>
        </a>
      </div>
    </div>
  );
};
