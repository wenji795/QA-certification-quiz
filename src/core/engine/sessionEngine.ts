import type { Question, UserAnswer } from '../types/question';
import type { ExamConfig, SyllabusNode } from '../types/exam';
import { SessionMode, LanguageMode } from '../types/session';
import { scoreQuestion, validateSelectedKeys } from './scoring';
import { loadQuestions, loadSyllabus } from '../content/loader';
import type { ExamRegistryEntry } from '../types/exam';

/**
 * Language filter type for session creation
 */
export type LanguageFilter = 'en' | 'zh' | 'both';

/**
 * Practice session filters
 */
export interface PracticeSessionFilters {
  syllabusNodeId?: string;
  languageMode: LanguageFilter;
}

/**
 * Session state interface
 */
export interface SessionState {
  mode: SessionMode;
  examId: string;
  currentQuestionIndex: number;
  questions: Question[];
  answers: Map<string, UserAnswer>; // questionId -> UserAnswer
  startedAt: number;
  languageMode: LanguageMode;
  // Exam-specific fields
  duration?: number; // in minutes
  timeRemaining?: number; // in seconds
  completedAt?: number;
  // Practice-specific fields
  syllabusNodeIds?: string[];
}

/**
 * Exam result after finishing
 */
export interface ExamResult {
  total: number;
  correct: number;
  incorrect: number;
  percentage: number;
  passed: boolean;
  passThreshold: number;
  timeSpent: number; // in seconds
  completedAt: number;
}

/**
 * Pure function to create a practice session
 */
export async function createPracticeSession(
  examId: string,
  filters: PracticeSessionFilters
): Promise<SessionState> {
  // Load questions based on language mode
  const questionsEn = await loadQuestions(examId, 'en');
  const questionsZh = await loadQuestions(examId, 'zh');
  
  // Debug: Log loaded question counts
  console.log(`[SessionEngine] Loaded ${questionsEn.length} EN questions, ${questionsZh.length} ZH questions`);
  
  // Merge questions: combine EN and ZH content by questionId
  const questionMap = new Map<string, Question>();
  
  // First, add all English questions
  questionsEn.forEach(q => questionMap.set(q.questionId, { ...q }));
  
  // Then, merge Chinese content into existing questions
  questionsZh.forEach(qZh => {
    const qEn = questionMap.get(qZh.questionId);
    if (qEn) {
      // Check for parsing errors
      const hasEmptyEnStem = !qEn.stem.en || qEn.stem.en.trim() === '';
      const hasEmptyEnOptions = qEn.options.some(opt => !opt.text.en || opt.text.en.trim() === '');
      const hasZhContent = qZh.stem.zh && qZh.stem.zh.trim() !== '';
      
      if (hasEmptyEnStem || hasEmptyEnOptions) {
        console.warn(`[SessionEngine] Question ${qEn.questionId} has parsing issues:`, {
          emptyStem: hasEmptyEnStem,
          emptyOptions: hasEmptyEnOptions,
          hasZhContent,
        });
      }
      
      // Merge bilingual content
      questionMap.set(qZh.questionId, {
        ...qEn,
        stem: {
          en: qEn.stem.en || qZh.stem.en || '',
          zh: qZh.stem.zh || qEn.stem.zh || '',
        },
        options: qEn.options.map((optEn, idx) => {
          const optZh = qZh.options[idx];
          return {
            ...optEn,
            text: {
              en: optEn.text.en || (optZh?.text.en || ''),
              zh: optZh?.text.zh || optEn.text.zh || '',
            },
          };
        }),
        explanation: {
          en: qEn.explanation.en || qZh.explanation.en || '',
          zh: qZh.explanation.zh || qEn.explanation.zh || '',
        },
      });
    } else {
      // If EN question doesn't exist, add ZH question
      questionMap.set(qZh.questionId, { ...qZh });
    }
  });
  
  let questions: Question[] = Array.from(questionMap.values());
  
  console.log(`[SessionEngine] After merge: ${questions.length} questions`);
  
  // Filter by syllabus node if specified
  if (filters.syllabusNodeId) {
    const syllabus = await loadSyllabus(examId);
    const beforeFilter = questions.length;
    questions = filterQuestionsBySyllabusNode(questions, filters.syllabusNodeId, syllabus);
    console.log(`[SessionEngine] After syllabus filter (${filters.syllabusNodeId}): ${beforeFilter} -> ${questions.length} questions`);
  }
  
  // Shuffle questions for practice
  questions = shuffleArray(questions);
  
  console.log(`[SessionEngine] Final practice session: ${questions.length} questions`);
  
  const languageMode = convertLanguageFilterToMode(filters.languageMode);
  
  return {
    mode: SessionMode.PRACTICE,
    examId,
    currentQuestionIndex: 0,
    questions,
    answers: new Map(),
    startedAt: Date.now(),
    languageMode,
    syllabusNodeIds: filters.syllabusNodeId ? [filters.syllabusNodeId] : undefined,
  };
}

/**
 * Pure function to create an exam session
 */
export async function createExamSession(
  examId: string,
  seed?: number
): Promise<SessionState> {
  // Load exam config to get question count
  // For now, we'll use a default - in real implementation, load ExamConfig
  const questionsEn = await loadQuestions(examId, 'en');
  const questionsZh = await loadQuestions(examId, 'zh');
  
  console.log(`[SessionEngine] Loaded ${questionsEn.length} EN questions, ${questionsZh.length} ZH questions for exam`);
  
  // Merge questions: combine EN and ZH content by questionId
  const questionMap = new Map<string, Question>();
  
  // First, add all English questions
  questionsEn.forEach(q => questionMap.set(q.questionId, { ...q }));
  
  // Then, merge Chinese content into existing questions
  questionsZh.forEach(qZh => {
    const qEn = questionMap.get(qZh.questionId);
    if (qEn) {
      // Check for parsing errors
      const hasEmptyEnStem = !qEn.stem.en || qEn.stem.en.trim() === '';
      const hasEmptyEnOptions = qEn.options.some(opt => !opt.text.en || opt.text.en.trim() === '');
      const hasZhContent = qZh.stem.zh && qZh.stem.zh.trim() !== '';
      
      if (hasEmptyEnStem || hasEmptyEnOptions) {
        console.warn(`[SessionEngine] Question ${qEn.questionId} has parsing issues:`, {
          emptyStem: hasEmptyEnStem,
          emptyOptions: hasEmptyEnOptions,
          hasZhContent,
        });
      }
      
      // Merge bilingual content
      questionMap.set(qZh.questionId, {
        ...qEn,
        stem: {
          en: qEn.stem.en || qZh.stem.en || '',
          zh: qZh.stem.zh || qEn.stem.zh || '',
        },
        options: qEn.options.map((optEn, idx) => {
          const optZh = qZh.options[idx];
          return {
            ...optEn,
            text: {
              en: optEn.text.en || (optZh?.text.en || ''),
              zh: optZh?.text.zh || optEn.text.zh || '',
            },
          };
        }),
        explanation: {
          en: qEn.explanation.en || qZh.explanation.en || '',
          zh: qZh.explanation.zh || qEn.explanation.zh || '',
        },
      });
    } else {
      // If EN question doesn't exist, add ZH question
      questionMap.set(qZh.questionId, { ...qZh });
    }
  });
  
  const allQuestions = Array.from(questionMap.values());
  
  // Use seed for reproducible randomization
  const rng = seed !== undefined ? seededRandom(seed) : Math.random;
  
  // Shuffle and select exam questions (default to 40, should come from config)
  const shuffled = shuffleArrayWithRNG(allQuestions, rng);
  const examQuestionCount = 40; // TODO: Load from ExamConfig
  const questions = shuffled.slice(0, examQuestionCount);
  
  console.log(`[SessionEngine] Exam session: ${questions.length} questions selected from ${allQuestions.length} total`);
  
  // Load exam config for duration (default to 60 minutes)
  const duration = 60; // TODO: Load from ExamConfig
  
  return {
    mode: SessionMode.EXAM,
    examId,
    currentQuestionIndex: 0,
    questions,
    answers: new Map(),
    startedAt: Date.now(),
    languageMode: LanguageMode.BOTH, // Default for exam
    duration,
    timeRemaining: duration * 60, // Convert to seconds
  };
}

/**
 * Get current question from session state
 */
export function getCurrentQuestion(state: SessionState): Question | null {
  if (state.currentQuestionIndex < 0 || state.currentQuestionIndex >= state.questions.length) {
    return null;
  }
  return state.questions[state.currentQuestionIndex];
}

/**
 * Answer the current question
 * Returns correctness and updates the session state
 */
export function answerCurrentQuestion(
  state: SessionState,
  selectedKeys: string[]
): {
  isCorrect: boolean;
  updatedState: SessionState;
} {
  const currentQuestion = getCurrentQuestion(state);
  if (!currentQuestion) {
    throw new Error('No current question available');
  }
  
  // Validate selected keys
  if (!validateSelectedKeys(currentQuestion, selectedKeys)) {
    throw new Error('Invalid option keys selected');
  }
  
  // Score the answer
  const isCorrect = scoreQuestion(currentQuestion, selectedKeys);
  
  // Create user answer record
  const userAnswer: UserAnswer = {
    questionId: currentQuestion.questionId,
    selectedAnswers: selectedKeys,
    isCorrect,
    answeredAt: Date.now(),
  };
  
  // Update state
  const updatedAnswers = new Map(state.answers);
  updatedAnswers.set(currentQuestion.questionId, userAnswer);
  
  const updatedState: SessionState = {
    ...state,
    answers: updatedAnswers,
  };
  
  return {
    isCorrect,
    updatedState,
  };
}

/**
 * Move to next question
 */
export function nextQuestion(state: SessionState): SessionState {
  if (state.currentQuestionIndex >= state.questions.length - 1) {
    return state; // Already at last question
  }
  
  return {
    ...state,
    currentQuestionIndex: state.currentQuestionIndex + 1,
  };
}

/**
 * Move to previous question
 */
export function previousQuestion(state: SessionState): SessionState {
  if (state.currentQuestionIndex <= 0) {
    return state; // Already at first question
  }
  
  return {
    ...state,
    currentQuestionIndex: state.currentQuestionIndex - 1,
  };
}

/**
 * Jump to a specific question index
 */
export function jumpToQuestion(state: SessionState, index: number): SessionState {
  if (index < 0 || index >= state.questions.length) {
    return state; // Invalid index
  }
  
  return {
    ...state,
    currentQuestionIndex: index,
  };
}

/**
 * Finish exam and calculate results
 */
export function finishExam(
  state: SessionState,
  passThreshold: number
): ExamResult {
  if (state.mode !== SessionMode.EXAM) {
    throw new Error('finishExam can only be called for exam sessions');
  }
  
  const completedAt = Date.now();
  const timeSpent = Math.floor((completedAt - state.startedAt) / 1000); // in seconds
  
  // Convert answers map to format expected by scoring
  const answersMap = new Map<string, string[]>();
  state.answers.forEach((answer, questionId) => {
    answersMap.set(questionId, answer.selectedAnswers);
  });
  
  // Calculate score
  let correct = 0;
  let incorrect = 0;
  
  for (const question of state.questions) {
    const selectedKeys = answersMap.get(question.questionId) || [];
    if (scoreQuestion(question, selectedKeys)) {
      correct++;
    } else {
      incorrect++;
    }
  }
  
  const total = state.questions.length;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  const passed = percentage >= passThreshold;
  
  return {
    total,
    correct,
    incorrect,
    percentage,
    passed,
    passThreshold,
    timeSpent,
    completedAt,
  };
}

/**
 * Update timer for exam session
 */
export function updateTimer(state: SessionState, timeRemaining: number): SessionState {
  if (state.mode !== SessionMode.EXAM) {
    return state;
  }
  
  return {
    ...state,
    timeRemaining,
  };
}

/**
 * Check if exam time has expired
 */
export function isExamTimeExpired(state: SessionState): boolean {
  if (state.mode !== SessionMode.EXAM || state.timeRemaining === undefined) {
    return false;
  }
  return state.timeRemaining <= 0;
}

// ========== Helper Functions ==========

/**
 * Filter questions by syllabus node ID
 * Questions are filtered by matching their syllabusNodeId field
 */
function filterQuestionsBySyllabusNode(
  questions: Question[],
  syllabusNodeId: string,
  syllabus: SyllabusNode
): Question[] {
  // Collect all node IDs from the specified node and its children (for hierarchical matching)
  const nodeIds = collectNodeIdsFromNode(syllabusNodeId, syllabus);
  
  // Filter questions that belong to any of these nodes
  return questions.filter(q => 
    q.syllabusNodeId && nodeIds.includes(q.syllabusNodeId)
  );
}

/**
 * Recursively collect node IDs from a syllabus node and its children
 */
function collectNodeIdsFromNode(
  nodeId: string,
  syllabus: SyllabusNode
): string[] {
  const ids: string[] = [];
  
  function traverse(node: SyllabusNode) {
    if (node.id === nodeId) {
      // Include this node and all its children
      ids.push(node.id);
      if (node.children) {
        node.children.forEach(child => {
          ids.push(child.id);
          if (child.children) {
            traverse(child);
          }
        });
      }
    } else if (node.children) {
      // Continue searching
      node.children.forEach(traverse);
    }
  }
  
  traverse(syllabus);
  return ids;
}

/**
 * Shuffle array using Fisher-Yates algorithm
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Shuffle array with seeded random number generator
 */
function shuffleArrayWithRNG<T>(array: T[], rng: () => number): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Seeded random number generator
 */
function seededRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

/**
 * Convert LanguageFilter to LanguageMode enum
 */
function convertLanguageFilterToMode(filter: LanguageFilter): LanguageMode {
  switch (filter) {
    case 'en':
      return LanguageMode.EN_ONLY;
    case 'zh':
      return LanguageMode.ZH_ONLY;
    case 'both':
      return LanguageMode.BOTH;
    default:
      return LanguageMode.BOTH;
  }
}

