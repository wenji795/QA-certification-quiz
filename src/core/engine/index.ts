/**
 * Central export file for session engine
 */

// Core engine functions
export {
  createPracticeSession,
  createExamSession,
  getCurrentQuestion,
  answerCurrentQuestion,
  nextQuestion,
  previousQuestion,
  jumpToQuestion,
  finishExam,
  updateTimer,
  isExamTimeExpired,
  type SessionState,
  type PracticeSessionFilters,
  type LanguageFilter,
  type ExamResult,
} from './sessionEngine';

// Scoring functions
export {
  scoreQuestion,
  calculateExamScore,
  calculateScoreWithThreshold,
  validateSelectedKeys,
} from './scoring';

// Store wrapper
export { SessionStore } from './sessionStore';

// Timer utilities
export {
  createTimer,
  getRemainingTime,
  isTimerExpired,
  pauseTimer,
  resumeTimer,
  saveTimerToStorage,
  loadTimerFromStorage,
  clearTimerFromStorage,
  formatTime,
  type TimerState,
} from './timer';
