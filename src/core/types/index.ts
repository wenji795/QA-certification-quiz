/**
 * Central export file for all types
 */

// Exam types
export type {
  ExamConfig,
  SyllabusNode,
  ExamRegistryEntry,
  Exam,
  I18nText,
} from './exam';

// Question types
export type {
  Question,
  QuestionType,
  OptionKey,
  AnswerOption,
  Answer,
  QuestionIndex,
  UserAnswer,
} from './question';

// Session types
export type {
  SessionMode,
  LanguageMode,
  PracticeSession,
  ExamSession,
  ReviewSession,
  Session,
  UserProgress,
} from './session';

// Import types for helper functions
import type { Question, QuestionIndex } from './question';

/**
 * Helper function to create a QuestionIndex from an array of questions
 * @param questions Array of questions
 * @returns QuestionIndex object for fast O(1) lookup
 */
export function createQuestionIndex(questions: Question[]): QuestionIndex {
  const index: QuestionIndex = {};
  for (const question of questions) {
    index[question.questionId] = question;
  }
  return index;
}

/**
 * Helper function to get a question by ID from the index
 * @param index QuestionIndex
 * @param questionId Question ID to lookup
 * @returns Question or undefined if not found
 */
export function getQuestionById(
  index: QuestionIndex,
  questionId: string
): Question | undefined {
  return index[questionId];
}
