/**
 * Safe localStorage access for Next.js
 * Handles SSR/hydration issues by checking if we're in browser environment
 */

/**
 * Check if we're in browser environment
 */
export function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Safe localStorage.getItem with error handling
 */
export function safeGetItem(key: string): string | null {
  if (!isBrowser()) {
    return null;
  }
  
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`Failed to get item ${key} from localStorage:`, error);
    return null;
  }
}

/**
 * Safe localStorage.setItem with error handling
 */
export function safeSetItem(key: string, value: string): boolean {
  if (!isBrowser()) {
    return false;
  }
  
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Failed to set item ${key} to localStorage:`, error);
    return false;
  }
}

/**
 * Safe localStorage.removeItem with error handling
 */
export function safeRemoveItem(key: string): boolean {
  if (!isBrowser()) {
    return false;
  }
  
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Failed to remove item ${key} from localStorage:`, error);
    return false;
  }
}

/**
 * Safe JSON parse from localStorage
 */
export function safeGetJSON<T>(key: string): T | null {
  const item = safeGetItem(key);
  if (!item) {
    return null;
  }
  
  try {
    return JSON.parse(item) as T;
  } catch (error) {
    console.error(`Failed to parse JSON for key ${key}:`, error);
    return null;
  }
}

/**
 * Safe JSON stringify to localStorage
 */
export function safeSetJSON<T>(key: string, value: T): boolean {
  try {
    const json = JSON.stringify(value);
    return safeSetItem(key, json);
  } catch (error) {
    console.error(`Failed to stringify JSON for key ${key}:`, error);
    return false;
  }
}
