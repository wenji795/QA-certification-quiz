/**
 * Import I18nText from exam types to avoid duplication
 */
import type { I18nText } from './exam';

/**
 * Question type: single choice or multiple choice
 */
export type QuestionType = 'single' | 'multi';

/**
 * Answer option key (A, B, C, D, E)
 */
export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

/**
 * Answer option with key and i18n text
 */
export interface AnswerOption {
  key: OptionKey;
  text: I18nText;
}

/**
 * Answer structure with correct keys
 */
export interface Answer {
  correctKeys: string[]; // Array of OptionKey strings (e.g., ["A"] for single, ["A", "C"] for multi)
}

/**
 * Question model with global unique ID
 */
export interface Question {
  questionId: string; // Global unique identifier
  examId: string; // Which exam this question belongs to
  type: QuestionType; // "single" | "multi"
  syllabusNodeId?: string; // Primary syllabus node ID (or use tags[])
  tags?: string[]; // Alternative to syllabusNodeId for categorization
  stem: I18nText; // Question stem/text
  options: AnswerOption[]; // Array of options with keys A-E
  answer: Answer; // Correct answer with correctKeys
  explanation: I18nText; // Explanation for the answer
  keywords?: string[]; // Optional keywords for search/tagging
  difficulty?: 1 | 2 | 3 | 4 | 5; // Difficulty level (1=easiest, 5=hardest)
}

/**
 * Question index for fast lookup
 * Maps questionId to Question for O(1) access
 */
export interface QuestionIndex {
  [questionId: string]: Question;
}

/**
 * User's answer to a question
 */
export interface UserAnswer {
  questionId: string;
  selectedAnswers: string[]; // Array of option keys (e.g., ["A"] or ["A", "C"])
  isCorrect: boolean;
  answeredAt: number; // timestamp
  timeSpent?: number; // in seconds
}

/**
 * Legacy types for backward compatibility
 * @deprecated Use new Question structure instead
 */
export enum QuestionTypeEnum {
  SINGLE_CHOICE = 'single-choice',
  MULTIPLE_CHOICE = 'multiple-choice',
}

/**
 * Legacy AnswerOption for backward compatibility
 * @deprecated Use new AnswerOption with key instead
 */
export interface LegacyAnswerOption {
  id: string;
  text: {
    en: string;
    zh: string;
  };
}
