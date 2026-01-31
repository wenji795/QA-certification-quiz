/**
 * Question format adapter
 * Converts old format to new format for backward compatibility
 */

import type { Question } from '../types/question';

/**
 * Legacy question format (old schema)
 */
interface LegacyQuestion {
  id: string;
  type: 'single-choice' | 'multiple-choice';
  question: {
    en: string;
    zh: string;
  };
  options: Array<{
    id: string;
    text: {
      en: string;
      zh: string;
    };
  }>;
  correctAnswers: string[]; // Array of option IDs
  explanation?: {
    en: string;
    zh: string;
  };
  syllabusNodeIds?: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
}

/**
 * Convert legacy question format to new format
 */
export function adaptLegacyQuestion(
  legacy: LegacyQuestion,
  examId: string
): Question {
  // Map option IDs to keys (A, B, C, D, E)
  const optionKeyMap = new Map<string, string>();
  const optionKeys: string[] = ['A', 'B', 'C', 'D', 'E'];
  
  legacy.options.forEach((opt, index) => {
    if (index < optionKeys.length) {
      optionKeyMap.set(opt.id, optionKeys[index]);
    }
  });

  // Convert correctAnswers (option IDs) to correctKeys (A-D)
  const correctKeys = legacy.correctAnswers
    .map(id => optionKeyMap.get(id))
    .filter((key): key is string => key !== undefined);

  // Convert type
  const type = legacy.type === 'single-choice' ? 'single' : 'multi';

  // Convert difficulty (1-5 scale)
  const difficultyMap: Record<string, 1 | 2 | 3 | 4 | 5> = {
    easy: 1,
    medium: 3,
    hard: 5,
  };
  const difficulty = legacy.difficulty
    ? difficultyMap[legacy.difficulty] || 3
    : undefined;

  return {
    questionId: `${examId}-${legacy.id}`,
    examId,
    type,
    syllabusNodeId: legacy.syllabusNodeIds?.[0],
    tags: legacy.tags,
    stem: legacy.question,
    options: legacy.options.map((opt, index) => ({
      key: optionKeys[index] as 'A' | 'B' | 'C' | 'D' | 'E',
      text: opt.text,
    })),
    answer: {
      correctKeys,
    },
    explanation: legacy.explanation || {
      en: '',
      zh: '',
    },
    keywords: legacy.tags,
    difficulty,
  };
}

/**
 * Check if a question is in legacy format
 */
export function isLegacyFormat(question: any): question is LegacyQuestion {
  return (
    question &&
    typeof question === 'object' &&
    'id' in question &&
    !('questionId' in question) &&
    'question' in question &&
    'correctAnswers' in question
  );
}

/**
 * Adapt questions array (handles both formats)
 */
export function adaptQuestions(
  questions: any[],
  examId: string
): Question[] {
  return questions.map(q => {
    if (isLegacyFormat(q)) {
      return adaptLegacyQuestion(q, examId);
    }
    // Already in new format
    return q as Question;
  });
}
