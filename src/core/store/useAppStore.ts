import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LanguageMode } from '../types/session';
import { safeGetJSON, safeSetJSON, safeGetItem, safeSetItem, safeRemoveItem } from '../storage/safeStorage';

/**
 * Language filter type (simplified for app store)
 */
export type AppLanguageMode = 'en' | 'zh' | 'both';

/**
 * Convert AppLanguageMode to LanguageMode enum
 */
function toLanguageMode(mode: AppLanguageMode): LanguageMode {
  switch (mode) {
    case 'en':
      return LanguageMode.EN_ONLY;
    case 'zh':
      return LanguageMode.ZH_ONLY;
    case 'both':
      return LanguageMode.BOTH;
  }
}

/**
 * Convert LanguageMode enum to AppLanguageMode
 */
function fromLanguageMode(mode: LanguageMode): AppLanguageMode {
  switch (mode) {
    case LanguageMode.EN_ONLY:
      return 'en';
    case LanguageMode.ZH_ONLY:
      return 'zh';
    case LanguageMode.BOTH:
      return 'both';
  }
}

interface AppStore {
  // Selected exam ID
  selectedExamId: string | null;
  
  // Language mode
  languageMode: AppLanguageMode;
  
  // Actions
  setSelectedExamId: (examId: string | null) => void;
  setLanguageMode: (mode: AppLanguageMode) => void;
  
  // Helper to get LanguageMode enum
  getLanguageModeEnum: () => LanguageMode;
}

const STORAGE_KEY = 'app_store';

/**
 * Load initial state from localStorage (for hydration)
 */
function loadInitialState(): Partial<AppStore> {
  if (typeof window === 'undefined') {
    return {
      selectedExamId: null,
      languageMode: 'both',
    };
  }
  
  const stored = safeGetJSON<Partial<AppStore>>(STORAGE_KEY);
  return stored || {
    selectedExamId: null,
    languageMode: 'both',
  };
}

const initialState = loadInitialState();

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      selectedExamId: initialState.selectedExamId ?? null,
      languageMode: (initialState.languageMode as AppLanguageMode) ?? 'both',
      
      setSelectedExamId: (examId) => {
        set({ selectedExamId: examId });
        // Manually save to localStorage
        const current = get();
        safeSetJSON(STORAGE_KEY, {
          selectedExamId: current.selectedExamId,
          languageMode: current.languageMode,
        });
      },
      
      setLanguageMode: (mode) => {
        set({ languageMode: mode });
        // Manually save to localStorage
        const current = get();
        safeSetJSON(STORAGE_KEY, {
          selectedExamId: current.selectedExamId,
          languageMode: current.languageMode,
        });
      },
      
      getLanguageModeEnum: () => {
        return toLanguageMode(get().languageMode);
      },
    }),
    {
      name: STORAGE_KEY,
      // Custom storage that handles SSR
      storage: {
        getItem: (name: string) => {
          const item = safeGetItem(name);
          return item ? JSON.parse(item) : null;
        },
        setItem: (name: string, value: any) => {
          safeSetItem(name, JSON.stringify(value));
        },
        removeItem: (name: string) => {
          safeRemoveItem(name);
        },
      },
      // Only persist these fields
      partialize: (state) => ({
        selectedExamId: state.selectedExamId,
        languageMode: state.languageMode,
      }),
    }
  )
);
