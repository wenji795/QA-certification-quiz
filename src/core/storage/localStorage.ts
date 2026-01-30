import { UserProgress } from '../types/session';
import { Session } from '../types/session';
import { LanguageMode } from '../types/session';

const STORAGE_KEYS = {
  PROGRESS: (examId: string) => `exam_progress_${examId}`,
  LAST_SESSION: (examId: string) => `exam_last_session_${examId}`,
  LANGUAGE_MODE: 'app_language_mode',
} as const;

/**
 * Save user progress for an exam
 */
export function saveProgress(examId: string, progress: UserProgress): void {
  try {
    const key = STORAGE_KEYS.PROGRESS(examId);
    localStorage.setItem(key, JSON.stringify(progress));
  } catch (error) {
    console.error(`Failed to save progress for ${examId}:`, error);
  }
}

/**
 * Load user progress for an exam
 */
export function loadProgress(examId: string): UserProgress | null {
  try {
    const key = STORAGE_KEYS.PROGRESS(examId);
    const data = localStorage.getItem(key);
    if (!data) return null;
    return JSON.parse(data) as UserProgress;
  } catch (error) {
    console.error(`Failed to load progress for ${examId}:`, error);
    return null;
  }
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
  try {
    const key = STORAGE_KEYS.LAST_SESSION(examId);
    localStorage.setItem(key, JSON.stringify(session));
  } catch (error) {
    console.error(`Failed to save last session for ${examId}:`, error);
  }
}

/**
 * Load last session
 */
export function loadLastSession(examId: string): Session | null {
  try {
    const key = STORAGE_KEYS.LAST_SESSION(examId);
    const data = localStorage.getItem(key);
    if (!data) return null;
    return JSON.parse(data) as Session;
  } catch (error) {
    console.error(`Failed to load last session for ${examId}:`, error);
    return null;
  }
}

/**
 * Save language mode preference
 */
export function saveLanguageMode(mode: LanguageMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LANGUAGE_MODE, mode);
  } catch (error) {
    console.error('Failed to save language mode:', error);
  }
}

/**
 * Load language mode preference
 */
export function loadLanguageMode(): LanguageMode {
  try {
    const mode = localStorage.getItem(STORAGE_KEYS.LANGUAGE_MODE);
    if (mode && Object.values(LanguageMode).includes(mode as LanguageMode)) {
      return mode as LanguageMode;
    }
  } catch (error) {
    console.error('Failed to load language mode:', error);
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
    // Add to wrong questions if not already there
    if (!progress.wrongQuestionIds.includes(questionId)) {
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
}

/**
 * Mark question as mastered
 */
export function markQuestionAsMastered(examId: string, questionId: string): void {
  const progress = loadProgress(examId);
  if (!progress) return;
  
  if (!progress.masteredQuestionIds.includes(questionId)) {
    progress.masteredQuestionIds.push(questionId);
    // Remove from wrong questions if present
    progress.wrongQuestionIds = progress.wrongQuestionIds.filter(id => id !== questionId);
    saveProgress(examId, progress);
  }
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
