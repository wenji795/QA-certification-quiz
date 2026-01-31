import { create } from 'zustand';
import type { SessionState, ExamResult, PracticeSessionFilters } from '../engine/sessionEngine';
import {
  createPracticeSession,
  createExamSession,
  getCurrentQuestion,
  answerCurrentQuestion,
  nextQuestion,
  previousQuestion,
  jumpToQuestion,
  finishExam,
  updateTimer,
} from '../engine/sessionEngine';
import { SessionMode } from '../types/session';
import type { Question, UserAnswer } from '../types/question';
import type { UserProgress } from '../types/session';
import { safeGetJSON, safeSetJSON, safeRemoveItem } from '../storage/safeStorage';

/**
 * Storage keys for per-exam data
 */
const getStorageKeys = (examId: string) => ({
  progress: `progress:${examId}`,
  wrong: `wrong:${examId}`,
  lastSession: `lastSession:${examId}`,
});

/**
 * Wrong questions set (questionIds)
 */
interface WrongQuestions {
  questionIds: Set<string>;
  masteredIds: Set<string>;
}

/**
 * Load wrong questions from localStorage
 */
function loadWrongQuestions(examId: string): WrongQuestions {
  const stored = safeGetJSON<string[]>(getStorageKeys(examId).wrong);
  const progress = safeGetJSON<UserProgress>(getStorageKeys(examId).progress);
  const mastered = progress?.masteredQuestionIds || [];
  
  return {
    questionIds: new Set(stored || []),
    masteredIds: new Set(mastered || []),
  };
}

/**
 * Save wrong questions to localStorage
 */
function saveWrongQuestions(examId: string, wrong: WrongQuestions): void {
  safeSetJSON(getStorageKeys(examId).wrong, Array.from(wrong.questionIds));
}

/**
 * Add question to wrong set
 */
function addWrongQuestion(examId: string, questionId: string): void {
  const wrong = loadWrongQuestions(examId);
  if (!wrong.masteredIds.has(questionId)) {
    wrong.questionIds.add(questionId);
    saveWrongQuestions(examId, wrong);
  }
}

/**
 * Remove question from wrong set
 */
function removeWrongQuestion(examId: string, questionId: string): void {
  const wrong = loadWrongQuestions(examId);
  wrong.questionIds.delete(questionId);
  saveWrongQuestions(examId, wrong);
}

/**
 * Mark question as mastered
 */
function markQuestionAsMastered(examId: string, questionId: string): void {
  const wrong = loadWrongQuestions(examId);
  wrong.masteredIds.add(questionId);
  wrong.questionIds.delete(questionId);
  saveWrongQuestions(examId, wrong);
  
  // Also update progress
  const progress = safeGetJSON<any>(getStorageKeys(examId).progress);
  if (progress) {
    if (!progress.masteredQuestionIds) {
      progress.masteredQuestionIds = [];
    }
    if (!progress.masteredQuestionIds.includes(questionId)) {
      progress.masteredQuestionIds.push(questionId);
      safeSetJSON(getStorageKeys(examId).progress, progress);
    }
  }
}

/**
 * Unmark question as mastered
 */
function unmarkQuestionAsMastered(examId: string, questionId: string): void {
  const wrong = loadWrongQuestions(examId);
  wrong.masteredIds.delete(questionId);
  saveWrongQuestions(examId, wrong);
  
  // Also update progress
  const progress = safeGetJSON<any>(getStorageKeys(examId).progress);
  if (progress && progress.masteredQuestionIds) {
    progress.masteredQuestionIds = progress.masteredQuestionIds.filter((id: string) => id !== questionId);
    safeSetJSON(getStorageKeys(examId).progress, progress);
  }
}

/**
 * Convert SessionState answers Map to serializable format
 */
function serializeAnswers(answers: Map<string, UserAnswer>): Array<[string, UserAnswer]> {
  return Array.from(answers.entries());
}

/**
 * Deserialize answers array back to Map
 */
function deserializeAnswers(serialized: Array<[string, UserAnswer]>): Map<string, UserAnswer> {
  return new Map(serialized);
}

/**
 * Serialize SessionState for storage
 */
function serializeSessionState(state: SessionState): any {
  return {
    ...state,
    answers: serializeAnswers(state.answers),
  };
}

/**
 * Deserialize SessionState from storage
 */
function deserializeSessionState(data: any): SessionState | null {
  if (!data) return null;
  
  try {
    return {
      ...data,
      answers: deserializeAnswers(data.answers || []),
    } as SessionState;
  } catch (error) {
    console.error('Failed to deserialize session state:', error);
    return null;
  }
}

interface SessionStore {
  // Session state
  sessionState: SessionState | null;
  
  // Current question (computed)
  currentQuestion: Question | null;
  
  // Actions
  startPractice: (examId: string, filters: PracticeSessionFilters) => Promise<void>;
  startExam: (examId: string, seed?: number) => Promise<void>;
  answer: (selectedKeys: string[]) => boolean;
  next: () => void;
  prev: () => void;
  jumpTo: (index: number) => void;
  finish: (passThreshold: number) => ExamResult | null;
  reset: () => void;
  
  // Timer actions (for exam mode)
  updateTimer: (timeRemaining: number) => void;
  
  // Wrong book actions
  removeWrongQuestion: (questionId: string) => void;
  markMastered: (questionId: string) => void;
  unmarkMastered: (questionId: string) => void;
  getWrongQuestions: () => string[];
  getMasteredQuestions: () => string[];
}

/**
 * Create session store for a specific exam
 */
export function createSessionStore(examId: string) {
  const storageKeys = getStorageKeys(examId);
  
  // Load initial session state
  const loadInitialState = (): SessionState | null => {
    if (typeof window === 'undefined') {
      return null;
    }
    const saved = safeGetJSON(storageKeys.lastSession);
    if (!saved) {
      return null;
    }
    
    const state = deserializeSessionState(saved);
    
    // Validate: if session has too few questions (likely old cached data), ignore it
    if (state && state.questions && state.questions.length < 10) {
      console.warn(`[SessionStore] Ignoring old session with only ${state.questions.length} questions. Expected 389.`);
      safeRemoveItem(storageKeys.lastSession);
      return null;
    }
    
    return state;
  };
  
  const initialState = loadInitialState();
  
  return create<SessionStore>((set, get) => ({
    sessionState: initialState,
    currentQuestion: initialState ? getCurrentQuestion(initialState) : null,
    
    startPractice: async (examIdParam, filters) => {
      console.log(`[SessionStore] Starting practice for ${examIdParam} with filters:`, filters);
      const state = await createPracticeSession(examIdParam, filters);
      console.log(`[SessionStore] Practice session created with ${state.questions.length} questions`);
      set({ sessionState: state, currentQuestion: getCurrentQuestion(state) });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(state));
    },
    
    startExam: async (examIdParam, seed) => {
      console.log(`[SessionStore] Starting exam for ${examIdParam}`);
      const state = await createExamSession(examIdParam, seed);
      console.log(`[SessionStore] Exam session created with ${state.questions.length} questions`);
      set({ sessionState: state, currentQuestion: getCurrentQuestion(state) });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(state));
    },
    
    answer: (selectedKeys) => {
      const state = get().sessionState;
      if (!state) {
        throw new Error('No active session');
      }
      
      const result = answerCurrentQuestion(state, selectedKeys);
      const updatedState = result.updatedState;
      
      // Update wrong questions if answered incorrectly
      if (!result.isCorrect) {
        const question = getCurrentQuestion(state);
        if (question) {
          addWrongQuestion(examId, question.questionId);
        }
      }
      
      set({
        sessionState: updatedState,
        currentQuestion: getCurrentQuestion(updatedState),
      });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(updatedState));
      
      return result.isCorrect;
    },
    
    next: () => {
      const state = get().sessionState;
      if (!state) return;
      
      const nextState = nextQuestion(state);
      set({
        sessionState: nextState,
        currentQuestion: getCurrentQuestion(nextState),
      });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(nextState));
    },
    
    prev: () => {
      const state = get().sessionState;
      if (!state) return;
      
      const prevState = previousQuestion(state);
      set({
        sessionState: prevState,
        currentQuestion: getCurrentQuestion(prevState),
      });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(prevState));
    },
    
    jumpTo: (index) => {
      const state = get().sessionState;
      if (!state) return;
      
      const jumpedState = jumpToQuestion(state, index);
      set({
        sessionState: jumpedState,
        currentQuestion: getCurrentQuestion(jumpedState),
      });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(jumpedState));
    },
    
    finish: (passThreshold) => {
      const state = get().sessionState;
      if (!state || state.mode !== SessionMode.EXAM) {
        return null;
      }
      
      const result = finishExam(state, passThreshold);
      
      // Clear session
      set({ sessionState: null, currentQuestion: null });
      
      // Clear lastSession from storage (exam is complete)
      safeRemoveItem(storageKeys.lastSession);
      
      return result;
    },
    
    reset: () => {
      set({ sessionState: null, currentQuestion: null });
      safeRemoveItem(storageKeys.lastSession);
    },
    
    updateTimer: (timeRemaining) => {
      const state = get().sessionState;
      if (!state) return;
      
      const updatedState = updateTimer(state, timeRemaining);
      set({ sessionState: updatedState });
      
      // Save to localStorage
      safeSetJSON(storageKeys.lastSession, serializeSessionState(updatedState));
    },
    
    removeWrongQuestion: (questionId) => {
      removeWrongQuestion(examId, questionId);
    },
    
    markMastered: (questionId) => {
      markQuestionAsMastered(examId, questionId);
    },
    
    unmarkMastered: (questionId) => {
      unmarkQuestionAsMastered(examId, questionId);
    },
    
    getWrongQuestions: () => {
      const wrong = loadWrongQuestions(examId);
      return Array.from(wrong.questionIds);
    },
    
    getMasteredQuestions: () => {
      const wrong = loadWrongQuestions(examId);
      return Array.from(wrong.masteredIds);
    },
  }));
}

/**
 * Hook to get session store for an exam
 * Creates store instance per examId
 */
const storeCache = new Map<string, ReturnType<typeof createSessionStore>>();

export function useSessionStore(examId: string) {
  if (!storeCache.has(examId)) {
    storeCache.set(examId, createSessionStore(examId));
  }
  return storeCache.get(examId)!();
}
