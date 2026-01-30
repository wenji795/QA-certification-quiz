/**
 * Demo script showing how to use the session engine
 * This can be run in Node.js or browser console for testing
 */

import {
  createPracticeSession,
  createExamSession,
  getCurrentQuestion,
  answerCurrentQuestion,
  nextQuestion,
  finishExam,
} from './sessionEngine';
import { scoreQuestion } from './scoring';
import { SessionStore } from './sessionStore';

/**
 * Example: Practice session workflow
 */
export async function demoPracticeSession(examId: string) {
  console.log('=== Practice Session Demo ===');
  
  // Create practice session
  const session = await createPracticeSession(examId, {
    syllabusNodeId: 'ch1',
    languageMode: 'both',
  });
  
  console.log(`Created practice session with ${session.questions.length} questions`);
  
  // Get first question
  let currentQuestion = getCurrentQuestion(session);
  if (currentQuestion) {
    console.log(`Question: ${currentQuestion.stem.en}`);
    console.log(`Options:`, currentQuestion.options.map(opt => `${opt.key}. ${opt.text.en}`));
  }
  
  // Answer the question
  const result = answerCurrentQuestion(session, ['C']);
  console.log(`Answer correct: ${result.isCorrect}`);
  
  // Move to next question
  let nextSession = nextQuestion(result.updatedState);
  currentQuestion = getCurrentQuestion(nextSession);
  if (currentQuestion) {
    console.log(`Next question: ${currentQuestion.stem.en}`);
  }
  
  return session;
}

/**
 * Example: Exam session workflow
 */
export async function demoExamSession(examId: string, passThreshold: number = 65) {
  console.log('=== Exam Session Demo ===');
  
  // Create exam session with seed for reproducibility
  const session = await createExamSession(examId, 12345);
  
  console.log(`Created exam session with ${session.questions.length} questions`);
  console.log(`Duration: ${session.duration} minutes`);
  
  // Simulate answering all questions
  let currentSession = session;
  const totalQuestions = session.questions.length;
  
  for (let i = 0; i < totalQuestions; i++) {
    const question = getCurrentQuestion(currentSession);
    if (!question) break;
    
    // Simulate random answer (for demo purposes)
    const randomKey = question.options[Math.floor(Math.random() * question.options.length)].key;
    const result = answerCurrentQuestion(currentSession, [randomKey]);
    
    if (i < totalQuestions - 1) {
      currentSession = nextQuestion(result.updatedState);
    } else {
      currentSession = result.updatedState;
    }
  }
  
  // Finish exam
  const examResult = finishExam(currentSession, passThreshold);
  
  console.log('=== Exam Results ===');
  console.log(`Total: ${examResult.total}`);
  console.log(`Correct: ${examResult.correct}`);
  console.log(`Incorrect: ${examResult.incorrect}`);
  console.log(`Percentage: ${examResult.percentage}%`);
  console.log(`Passed: ${examResult.passed}`);
  console.log(`Time spent: ${examResult.timeSpent} seconds`);
  
  return examResult;
}

/**
 * Example: Using SessionStore wrapper
 */
export async function demoSessionStore(examId: string) {
  console.log('=== SessionStore Demo ===');
  
  const store = new SessionStore(examId);
  
  // Create practice session
  await store.createPractice({
    syllabusNodeId: 'ch1',
    languageMode: 'both',
  });
  
  console.log('Practice session created and saved to localStorage');
  
  // Get current question
  const question = store.getCurrentQuestion();
  if (question) {
    console.log(`Current question: ${question.stem.en}`);
  }
  
  // Answer question
  const isCorrect = store.answerQuestion(['A']);
  console.log(`Answer correct: ${isCorrect}`);
  
  // Navigate
  store.next();
  console.log('Moved to next question');
  
  // Get updated question
  const nextQuestion = store.getCurrentQuestion();
  if (nextQuestion) {
    console.log(`Next question: ${nextQuestion.stem.en}`);
  }
  
  return store;
}

/**
 * Example: Scoring function
 */
export function demoScoring() {
  console.log('=== Scoring Demo ===');
  
  // Example question
  const question = {
    questionId: 'test-q1',
    examId: 'test-exam',
    type: 'single' as const,
    stem: {
      en: 'What is 2 + 2?',
      zh: '2 + 2 等于多少？',
    },
    options: [
      { key: 'A' as const, text: { en: '3', zh: '3' } },
      { key: 'B' as const, text: { en: '4', zh: '4' } },
      { key: 'C' as const, text: { en: '5', zh: '5' } },
    ],
    answer: {
      correctKeys: ['B'],
    },
    explanation: {
      en: '2 + 2 = 4',
      zh: '2 + 2 = 4',
    },
  };
  
  // Test correct answer
  const correct = scoreQuestion(question, ['B']);
  console.log(`Answer ['B'] is correct: ${correct}`);
  
  // Test incorrect answer
  const incorrect = scoreQuestion(question, ['A']);
  console.log(`Answer ['A'] is correct: ${incorrect}`);
  
  // Test multiple choice (should fail for single choice)
  const multiAnswer = scoreQuestion(question, ['A', 'B']);
  console.log(`Answer ['A', 'B'] is correct: ${multiAnswer}`);
}

/**
 * Run all demos (for testing)
 */
export async function runAllDemos(examId: string = 'istqb-ctfl-v4') {
  console.log('Running all demos...\n');
  
  try {
    await demoScoring();
    console.log('\n');
    
    await demoPracticeSession(examId);
    console.log('\n');
    
    await demoSessionStore(examId);
    console.log('\n');
    
    await demoExamSession(examId);
    console.log('\n');
    
    console.log('All demos completed!');
  } catch (error) {
    console.error('Demo error:', error);
  }
}
