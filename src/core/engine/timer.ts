/**
 * Timer utility for exam sessions
 * Handles countdown and persistence to localStorage
 */

export interface TimerState {
  startedAt: number;
  duration: number; // in seconds
  pausedAt?: number;
  pausedDuration: number; // accumulated paused time in seconds
}

/**
 * Create a new timer state
 */
export function createTimer(durationMinutes: number): TimerState {
  return {
    startedAt: Date.now(),
    duration: durationMinutes * 60, // Convert to seconds
    pausedDuration: 0,
  };
}

/**
 * Calculate remaining time
 */
export function getRemainingTime(timer: TimerState): number {
  if (timer.pausedAt) {
    // Timer is paused
    const elapsedBeforePause = (timer.pausedAt - timer.startedAt) / 1000;
    const remaining = timer.duration - elapsedBeforePause + timer.pausedDuration;
    return Math.max(0, Math.floor(remaining));
  }
  
  // Timer is running
  const elapsed = (Date.now() - timer.startedAt) / 1000;
  const remaining = timer.duration - elapsed + timer.pausedDuration;
  return Math.max(0, Math.floor(remaining));
}

/**
 * Check if timer has expired
 */
export function isTimerExpired(timer: TimerState): boolean {
  return getRemainingTime(timer) <= 0;
}

/**
 * Pause the timer
 */
export function pauseTimer(timer: TimerState): TimerState {
  if (timer.pausedAt) {
    return timer; // Already paused
  }
  
  return {
    ...timer,
    pausedAt: Date.now(),
  };
}

/**
 * Resume the timer
 */
export function resumeTimer(timer: TimerState): TimerState {
  if (!timer.pausedAt) {
    return timer; // Not paused
  }
  
  const pauseDuration = (Date.now() - timer.pausedAt) / 1000;
  
  return {
    ...timer,
    pausedAt: undefined,
    pausedDuration: timer.pausedDuration + pauseDuration,
  };
}

/**
 * Save timer to localStorage
 */
export function saveTimerToStorage(examId: string, timer: TimerState): void {
  try {
    const key = `timer_${examId}`;
    localStorage.setItem(key, JSON.stringify(timer));
  } catch (error) {
    console.error('Failed to save timer to storage:', error);
  }
}

/**
 * Load timer from localStorage
 */
export function loadTimerFromStorage(examId: string): TimerState | null {
  try {
    const key = `timer_${examId}`;
    const stored = localStorage.getItem(key);
    if (!stored) {
      return null;
    }
    return JSON.parse(stored) as TimerState;
  } catch (error) {
    console.error('Failed to load timer from storage:', error);
    return null;
  }
}

/**
 * Clear timer from storage
 */
export function clearTimerFromStorage(examId: string): void {
  try {
    const key = `timer_${examId}`;
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Failed to clear timer from storage:', error);
  }
}

/**
 * Format remaining time as MM:SS
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
