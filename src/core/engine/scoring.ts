import type { Question, QuestionType } from '../types/question';

/**
 * Score a single question answer
 * Supports both single-choice and multiple-choice questions
 * 
 * @param question - The question being answered
 * @param selectedKeys - Array of option keys selected by user (e.g., ["A"] or ["A", "C"])
 * @returns true if answer is correct, false otherwise
 */
export function scoreQuestion(
  question: Question,
  selectedKeys: string[]
): boolean {
  const correctKeys = question.answer.correctKeys;
  
  // Normalize keys to uppercase for comparison
  const normalizedSelected = selectedKeys.map(k => k.toUpperCase()).sort();
  const normalizedCorrect = correctKeys.map(k => k.toUpperCase()).sort();
  
  // For single-choice questions, ensure only one answer
  if (question.type === 'single') {
    if (normalizedSelected.length !== 1) {
      return false;
    }
    return normalizedSelected[0] === normalizedCorrect[0];
  }
  
  // For multiple-choice questions, check if arrays match exactly
  if (question.type === 'multi') {
    if (normalizedSelected.length !== normalizedCorrect.length) {
      return false;
    }
    // Compare sorted arrays
    return normalizedSelected.every((key, index) => key === normalizedCorrect[index]);
  }
  
  // Unknown question type
  return false;
}

/**
 * Calculate exam score and percentage
 * 
 * @param questions - Array of questions in the exam
 * @param answers - Map of questionId to selectedKeys
 * @returns Object with score details
 */
export function calculateExamScore(
  questions: Question[],
  answers: Map<string, string[]>
): {
  total: number;
  correct: number;
  incorrect: number;
  percentage: number;
  passed: boolean;
  passThreshold: number;
} {
  let correct = 0;
  let incorrect = 0;
  
  for (const question of questions) {
    const selectedKeys = answers.get(question.questionId) || [];
    if (scoreQuestion(question, selectedKeys)) {
      correct++;
    } else {
      incorrect++;
    }
  }
  
  const total = questions.length;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  
  return {
    total,
    correct,
    incorrect,
    percentage,
    passed: false, // Will be set by caller based on passThreshold
    passThreshold: 0, // Will be set by caller
  };
}

/**
 * Calculate score with pass threshold
 * 
 * @param questions - Array of questions
 * @param answers - Map of questionId to selectedKeys
 * @param passThreshold - Passing percentage (0-100)
 * @returns Score result with pass/fail status
 */
export function calculateScoreWithThreshold(
  questions: Question[],
  answers: Map<string, string[]>,
  passThreshold: number
): {
  total: number;
  correct: number;
  incorrect: number;
  percentage: number;
  passed: boolean;
  passThreshold: number;
} {
  const score = calculateExamScore(questions, answers);
  return {
    ...score,
    passed: score.percentage >= passThreshold,
    passThreshold,
  };
}

/**
 * Validate selected keys against question options
 * Ensures selected keys are valid option keys for the question
 * 
 * @param question - The question
 * @param selectedKeys - Selected option keys
 * @returns true if all selected keys are valid, false otherwise
 */
export function validateSelectedKeys(
  question: Question,
  selectedKeys: string[]
): boolean {
  const validKeys = question.options.map(opt => opt.key);
  return selectedKeys.every(key => validKeys.includes(key as any));
}
