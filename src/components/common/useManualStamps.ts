'use client';

import { useEffect, useState } from 'react';

const keyFor = (userId: string) => `findtofill.stamps.${userId}`;

function read(userId: string): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(keyFor(userId)) ?? '[]');
    return Array.isArray(stored) ? stored.filter((n): n is string => typeof n === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Stations the user marked by hand, by name. Kept in this browser only: there is no API for it.
 */
export function useManualStamps(userId: string | undefined) {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    setNames(userId ? read(userId) : []);
  }, [userId]);

  const toggle = (name: string) => {
    if (!userId) return;
    const next = names.includes(name) ? names.filter((n) => n !== name) : [...names, name];
    setNames(next);
    try {
      window.localStorage.setItem(keyFor(userId), JSON.stringify(next));
    } catch {
      // Storage blocked (private mode): the mark lasts until the page is closed.
    }
  };

  return { manualNames: names, toggle };
}
