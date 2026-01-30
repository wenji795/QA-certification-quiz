import { UserProgress } from '../types/session';
import { Session } from '../types/session';
import { LanguageMode } from '../types/session';
import { safeGetJSON, safeSetJSON, safeGetItem, safeSetItem, safeRemoveItem } from './safeStorage';

const STORAGE_KEYS = {
  PROGRESS: (examId: string) => `progress:${examId}`,
  WRONG: (examId: string) => `wrong:${examId}`,
  LAST_SESSION: (examId: string) => `lastSession:${examId}`,
  LANGUAGE_MODE: 'app_language_mode',
} as const;

/**
 * Save user progress for an exam
 */
export function saveProgress(examId: string, progress: UserProgress): void {
  safeSetJSON(STORAGE_KEYS.PROGRESS(examId), progress);
}

/**
 * Load user progress for an exam
 */
export function loadProgress(examId: string): UserProgress | null {
  return safeGetJSON<UserProgress>(STORAGE_KEYS.PROGRESS(examId));
}

/**
 * Initialize progress for an exam if it doesn't exist
 */
export function initializeProgress(examId: string): UserProgress {
  const existing = loadProgress(examId);
  if (existing) return existing;
  
  const newProgress: UserProgress = {
    examId,
    wrongQuestionIds: [],
    masteredQuestionIds: [],
    stats: {
      totalAnswered: 0,
      totalCorrect: 0,
      totalIncorrect: 0,
      bySyllabusNode: {},
    },
  };
  
  saveProgress(examId, newProgress);
  return newProgress;
}

/**
 * Save last session
 */
export function saveLastSession(examId: string, session: Session): void {
  safeSetJSON(STORAGE_KEYS.LAST_SESSION(examId), session);
}

/**
 * Load last session
 */
export function loadLastSession(examId: string): Session | null {
  return safeGetJSON<Session>(STORAGE_KEYS.LAST_SESSION(examId));
}

/**
 * Save language mode preference
 */
export function saveLanguageMode(mode: LanguageMode): void {
  safeSetItem(STORAGE_KEYS.LANGUAGE_MODE, mode);
}

/**
 * Load language mode preference
 */
export function loadLanguageMode(): LanguageMode {
  const mode = safeGetItem(STORAGE_KEYS.LANGUAGE_MODE);
  if (mode && Object.values(LanguageMode).includes(mode as LanguageMode)) {
    return mode as LanguageMode;
  }
  return LanguageMode.BOTH; // Default
}

/**
 * Update progress with a new answer
 */
export function updateProgressWithAnswer(
  examId: string,
  questionId: string,
  isCorrect: boolean,
  syllabusNodeIds?: string[]
): void {
  const progress = loadProgress(examId) || initializeProgress(examId);
  
  // Update stats
  progress.stats.totalAnswered++;
  if (isCorrect) {
    progress.stats.totalCorrect++;
  } else {
    progress.stats.totalIncorrect++;
    // Add to wrong questions if not already there and not mastered
    if (!progress.wrongQuestionIds.includes(questionId) && 
        !progress.masteredQuestionIds.includes(questionId)) {
      progress.wrongQuestionIds.push(questionId);
    }
  }
  
  // Update by syllabus node
  if (syllabusNodeIds) {
    syllabusNodeIds.forEach(nodeId => {
      if (!progress.stats.bySyllabusNode[nodeId]) {
        progress.stats.bySyllabusNode[nodeId] = {
          answered: 0,
          correct: 0,
          incorrect: 0,
        };
      }
      const nodeStats = progress.stats.bySyllabusNode[nodeId];
      nodeStats.answered++;
      if (isCorrect) {
        nodeStats.correct++;
      } else {
        nodeStats.incorrect++;
      }
    });
  }
  
  saveProgress(examId, progress);
  
  // Also update wrong questions set
  if (!isCorrect) {
    const wrong = safeGetJSON<string[]>(STORAGE_KEYS.WRONG(examId)) || [];
    if (!wrong.includes(questionId)) {
      safeSetJSON(STORAGE_KEYS.WRONG(examId), [...wrong, questionId]);
    }
  }
}

/**
 * Mark question as mastered
 */
export function markQuestionAsMastered(examId: string, questionId: string): void {
  const progress = loadProgress(examId);
  if (!progress) {
    // Initialize progress if it doesn't exist
    initializeProgress(examId);
    const newProgress = loadProgress(examId)!;
    newProgress.masteredQuestionIds.push(questionId);
    saveProgress(examId, newProgress);
  } else {
    if (!progress.masteredQuestionIds.includes(questionId)) {
      progress.masteredQuestionIds.push(questionId);
      // Remove from wrong questions if present
      progress.wrongQuestionIds = progress.wrongQuestionIds.filter(id => id !== questionId);
      saveProgress(examId, progress);
    }
  }
  
  // Also update wrong questions set
  const wrong = safeGetJSON<string[]>(STORAGE_KEYS.WRONG(examId)) || [];
  const updatedWrong = wrong.filter(id => id !== questionId);
  safeSetJSON(STORAGE_KEYS.WRONG(examId), updatedWrong);
}

/**
 * Remove question from mastered list
 */
export function unmarkQuestionAsMastered(examId: string, questionId: string): void {
  const progress = loadProgress(examId);
  if (!progress) return;
  
  progress.masteredQuestionIds = progress.masteredQuestionIds.filter(id => id !== questionId);
  saveProgress(examId, progress);
}

/**
 * Get wrong questions for an exam
 */
export function getWrongQuestions(examId: string): string[] {
  return safeGetJSON<string[]>(STORAGE_KEYS.WRONG(examId)) || [];
}

/**
 * Remove wrong question
 */
export function removeWrongQuestion(examId: string, questionId: string): void {
  const wrong = getWrongQuestions(examId);
  const updated = wrong.filter(id => id !== questionId);
  safeSetJSON(STORAGE_KEYS.WRONG(examId), updated);
  
  // Also update progress
  const progress = loadProgress(examId);
  if (progress) {
    progress.wrongQuestionIds = progress.wrongQuestionIds.filter(id => id !== questionId);
    saveProgress(examId, progress);
  }
}
