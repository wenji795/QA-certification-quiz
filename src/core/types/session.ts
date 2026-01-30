import { Question, UserAnswer } from './question';
import { Exam } from './exam';

/**
 * Session mode
 */
export enum SessionMode {
  PRACTICE = 'practice',
  EXAM = 'exam',
  REVIEW = 'review',
}

/**
 * Language display mode
 */
export enum LanguageMode {
  EN_ONLY = 'en-only',
  ZH_ONLY = 'zh-only',
  BOTH = 'both',
}

/**
 * Practice session state
 */
export interface PracticeSession {
  mode: SessionMode.PRACTICE;
  examId: string;
  syllabusNodeIds?: string[]; // Filter by syllabus nodes
  currentQuestionIndex: number;
  questions: Question[];
  answers: UserAnswer[];
  startedAt: number;
  languageMode: LanguageMode;
}

/**
 * Exam session state
 */
export interface ExamSession {
  mode: SessionMode.EXAM;
  examId: string;
  currentQuestionIndex: number;
  questions: Question[];
  answers: UserAnswer[];
  startedAt: number;
  duration: number; // in minutes
  languageMode: LanguageMode;
  completedAt?: number;
}

/**
 * Review session state
 */
export interface ReviewSession {
  mode: SessionMode.REVIEW;
  examId: string;
  questionIds: string[]; // Questions to review
  currentQuestionIndex: number;
  questions: Question[];
  answers: UserAnswer[];
  startedAt: number;
  languageMode: LanguageMode;
}

/**
 * Union type for all session types
 */
export type Session = PracticeSession | ExamSession | ReviewSession;

/**
 * User progress tracking
 */
export interface UserProgress {
  examId: string;
  wrongQuestionIds: string[]; // Questions answered incorrectly
  masteredQuestionIds: string[]; // Questions marked as mastered
  lastSession?: Session;
  stats: {
    totalAnswered: number;
    totalCorrect: number;
    totalIncorrect: number;
    bySyllabusNode: Record<string, {
      answered: number;
      correct: number;
      incorrect: number;
    }>;
  };
}
