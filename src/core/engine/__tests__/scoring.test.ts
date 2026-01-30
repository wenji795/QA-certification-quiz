/**
 * Unit tests for scoring functions
 * These are simple tests that can be run manually or with a test runner
 */

import { scoreQuestion, validateSelectedKeys } from '../scoring';
import type { Question } from '../../types/question';

/**
 * Create a test question
 */
function createTestQuestion(
  type: 'single' | 'multi',
  correctKeys: string[]
): Question {
  return {
    questionId: 'test-q1',
    examId: 'test-exam',
    type,
    stem: {
      en: 'Test question',
      zh: '测试问题',
    },
    options: [
      { key: 'A', text: { en: 'Option A', zh: '选项A' } },
      { key: 'B', text: { en: 'Option B', zh: '选项B' } },
      { key: 'C', text: { en: 'Option C', zh: '选项C' } },
      { key: 'D', text: { en: 'Option D', zh: '选项D' } },
    ],
    answer: {
      correctKeys,
    },
    explanation: {
      en: 'Explanation',
      zh: '解释',
    },
  };
}

/**
 * Test single-choice scoring
 */
export function testSingleChoiceScoring(): boolean {
  console.log('Testing single-choice scoring...');
  
  const question = createTestQuestion('single', ['B']);
  
  // Test correct answer
  const correct1 = scoreQuestion(question, ['B']);
  if (!correct1) {
    console.error('FAIL: Correct answer should return true');
    return false;
  }
  
  // Test incorrect answer
  const incorrect1 = scoreQuestion(question, ['A']);
  if (incorrect1) {
    console.error('FAIL: Incorrect answer should return false');
    return false;
  }
  
  // Test multiple answers (should fail for single choice)
  const incorrect2 = scoreQuestion(question, ['A', 'B']);
  if (incorrect2) {
    console.error('FAIL: Multiple answers should fail for single choice');
    return false;
  }
  
  // Test case insensitivity
  const correct2 = scoreQuestion(question, ['b']);
  if (!correct2) {
    console.error('FAIL: Should be case-insensitive');
    return false;
  }
  
  console.log('✓ Single-choice scoring tests passed');
  return true;
}

/**
 * Test multiple-choice scoring
 */
export function testMultipleChoiceScoring(): boolean {
  console.log('Testing multiple-choice scoring...');
  
  const question = createTestQuestion('multi', ['A', 'C']);
  
  // Test correct answer (same order)
  const correct1 = scoreQuestion(question, ['A', 'C']);
  if (!correct1) {
    console.error('FAIL: Correct answer should return true');
    return false;
  }
  
  // Test correct answer (different order - should still work)
  const correct2 = scoreQuestion(question, ['C', 'A']);
  if (!correct2) {
    console.error('FAIL: Correct answer in different order should return true');
    return false;
  }
  
  // Test partial answer (should fail)
  const incorrect1 = scoreQuestion(question, ['A']);
  if (incorrect1) {
    console.error('FAIL: Partial answer should return false');
    return false;
  }
  
  // Test extra answer (should fail)
  const incorrect2 = scoreQuestion(question, ['A', 'B', 'C']);
  if (incorrect2) {
    console.error('FAIL: Extra answer should return false');
    return false;
  }
  
  // Test completely wrong answer
  const incorrect3 = scoreQuestion(question, ['B', 'D']);
  if (incorrect3) {
    console.error('FAIL: Wrong answer should return false');
    return false;
  }
  
  console.log('✓ Multiple-choice scoring tests passed');
  return true;
}

/**
 * Test key validation
 */
export function testKeyValidation(): boolean {
  console.log('Testing key validation...');
  
  const question = createTestQuestion('single', ['B']);
  
  // Test valid key
  const valid1 = validateSelectedKeys(question, ['A']);
  if (!valid1) {
    console.error('FAIL: Valid key should pass validation');
    return false;
  }
  
  // Test invalid key
  const invalid1 = validateSelectedKeys(question, ['Z']);
  if (invalid1) {
    console.error('FAIL: Invalid key should fail validation');
    return false;
  }
  
  // Test multiple valid keys
  const valid2 = validateSelectedKeys(question, ['A', 'B']);
  if (!valid2) {
    console.error('FAIL: Multiple valid keys should pass validation');
    return false;
  }
  
  // Test mix of valid and invalid
  const invalid2 = validateSelectedKeys(question, ['A', 'Z']);
  if (invalid2) {
    console.error('FAIL: Mix of valid and invalid keys should fail validation');
    return false;
  }
  
  console.log('✓ Key validation tests passed');
  return true;
}

/**
 * Run all scoring tests
 */
export function runAllScoringTests(): boolean {
  console.log('=== Running Scoring Tests ===\n');
  
  const results = [
    testSingleChoiceScoring(),
    testMultipleChoiceScoring(),
    testKeyValidation(),
  ];
  
  const allPassed = results.every(r => r);
  
  console.log(`\n=== Test Results: ${allPassed ? 'ALL PASSED' : 'SOME FAILED'} ===`);
  
  return allPassed;
}
