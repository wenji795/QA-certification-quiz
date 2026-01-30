/**
 * Question type enum
 */
export enum QuestionType {
  SINGLE_CHOICE = 'single-choice',
  MULTIPLE_CHOICE = 'multiple-choice', // Reserved for future
}

/**
 * Answer option
 */
export interface AnswerOption {
  id: string;
  text: {
    en: string;
    zh: string;
  };
}

/**
 * Question model
 */
export interface Question {
  id: string;
  type: QuestionType;
  question: {
    en: string;
    zh: string;
  };
  options: AnswerOption[];
  correctAnswers: string[]; // Array of option IDs (supports single or multiple)
  explanation?: {
    en: string;
    zh: string;
  };
  syllabusNodeIds?: string[]; // Which syllabus nodes this question belongs to
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
}

/**
 * User's answer to a question
 */
export interface UserAnswer {
  questionId: string;
  selectedAnswers: string[]; // Array of option IDs
  isCorrect: boolean;
  answeredAt: number; // timestamp
  timeSpent?: number; // in seconds
}
