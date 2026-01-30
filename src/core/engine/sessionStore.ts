import type { SessionState } from './sessionEngine';
import {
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
} from './sessionEngine';
import type { PracticeSessionFilters, ExamResult } from './sessionEngine';

/**
 * Session store wrapper for managing session state
 * Provides a simple interface over the pure functions
 */
export class SessionStore {
  private state: SessionState | null = null;
  private storageKey: string;
  
  constructor(examId: string) {
    this.storageKey = `session_${examId}`;
    this.loadFromStorage();
  }
  
  /**
   * Create a practice session
   */
  async createPractice(filters: PracticeSessionFilters): Promise<void> {
    this.state = await createPracticeSession(this.getExamId(), filters);
    this.saveToStorage();
  }
  
  /**
   * Create an exam session
   */
  async createExam(seed?: number): Promise<void> {
    this.getExamId(); // Ensure examId is set
    this.state = await createExamSession(this.getExamId(), seed);
    this.saveToStorage();
  }
  
  /**
   * Get current session state
   */
  getState(): SessionState | null {
    return this.state;
  }
  
  /**
   * Get current question
   */
  getCurrentQuestion() {
    if (!this.state) {
      return null;
    }
    return getCurrentQuestion(this.state);
  }
  
  /**
   * Answer current question
   */
  answerQuestion(selectedKeys: string[]): boolean {
    if (!this.state) {
      throw new Error('No active session');
    }
    
    const result = answerCurrentQuestion(this.state, selectedKeys);
    this.state = result.updatedState;
    this.saveToStorage();
    return result.isCorrect;
  }
  
  /**
   * Move to next question
   */
  next(): void {
    if (!this.state) {
      return;
    }
    this.state = nextQuestion(this.state);
    this.saveToStorage();
  }
  
  /**
   * Move to previous question
   */
  previous(): void {
    if (!this.state) {
      return;
    }
    this.state = previousQuestion(this.state);
    this.saveToStorage();
  }
  
  /**
   * Jump to specific question index
   */
  jumpTo(index: number): void {
    if (!this.state) {
      return;
    }
    this.state = jumpToQuestion(this.state, index);
    this.saveToStorage();
  }
  
  /**
   * Finish exam and get results
   */
  finish(passThreshold: number): ExamResult {
    if (!this.state) {
      throw new Error('No active session');
    }
    
    const result = finishExam(this.state, passThreshold);
    this.clearStorage();
    return result;
  }
  
  /**
   * Update timer (for exam mode)
   */
  updateTimer(timeRemaining: number): void {
    if (!this.state) {
      return;
    }
    this.state = updateTimer(this.state, timeRemaining);
    this.saveToStorage();
  }
  
  /**
   * Check if exam time expired
   */
  isTimeExpired(): boolean {
    if (!this.state) {
      return false;
    }
    return isExamTimeExpired(this.state);
  }
  
  /**
   * Clear current session
   */
  clear(): void {
    this.state = null;
    this.clearStorage();
  }
  
  /**
   * Get exam ID from state or throw error
   */
  private getExamId(): string {
    if (this.state) {
      return this.state.examId;
    }
    // Try to get from storage key
    const match = this.storageKey.match(/^session_(.+)$/);
    if (match) {
      return match[1];
    }
    throw new Error('Exam ID not available');
  }
  
  /**
   * Save state to localStorage
   */
  private saveToStorage(): void {
    if (!this.state) {
      return;
    }
    
    try {
      // Convert Map to serializable format
      const serializableState = {
        ...this.state,
        answers: Array.from(this.state.answers.entries()),
      };
      localStorage.setItem(this.storageKey, JSON.stringify(serializableState));
    } catch (error) {
      console.error('Failed to save session to storage:', error);
    }
  }
  
  /**
   * Load state from localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) {
        return;
      }
      
      const parsed = JSON.parse(stored);
      // Restore Map from array
      const answersMap = new Map(parsed.answers || []);
      
      this.state = {
        ...parsed,
        answers: answersMap,
      };
    } catch (error) {
      console.error('Failed to load session from storage:', error);
      this.state = null;
    }
  }
  
  /**
   * Clear storage
   */
  private clearStorage(): void {
    try {
      localStorage.removeItem(this.storageKey);
    } catch (error) {
      console.error('Failed to clear session storage:', error);
    }
  }
}
