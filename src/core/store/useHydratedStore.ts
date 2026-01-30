import { useEffect, useState } from 'react';

/**
 * Hook to ensure store is hydrated on client side
 * Prevents hydration mismatches in Next.js
 */
export function useHydratedStore<T>(store: () => T): T | null {
  const [hydrated, setHydrated] = useState(false);
  
  useEffect(() => {
    setHydrated(true);
  }, []);
  
  if (!hydrated) {
    return null;
  }
  
  return store();
}

/**
 * Hook to safely access store with default value during SSR
 */
export function useSafeStore<T>(store: () => T, defaultValue: T): T {
  const [hydrated, setHydrated] = useState(false);
  const [value, setValue] = useState<T>(defaultValue);
  
  useEffect(() => {
    setHydrated(true);
    setValue(store());
  }, [store]);
  
  useEffect(() => {
    if (hydrated) {
      // Subscribe to store changes
      const unsubscribe = (store as any).subscribe?.((state: T) => {
        setValue(state);
      });
      
      return () => {
        if (unsubscribe) unsubscribe();
      };
    }
  }, [hydrated, store]);
  
  return value;
}
