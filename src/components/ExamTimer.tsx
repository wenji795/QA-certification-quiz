'use client'

import { useEffect, useState } from 'react';

interface ExamTimerProps {
  timeRemaining: number; // in seconds
  onExpire?: () => void;
  className?: string;
}

export function ExamTimer({ timeRemaining, onExpire, className = '' }: ExamTimerProps) {
  const [displayTime, setDisplayTime] = useState(timeRemaining);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    setDisplayTime(timeRemaining);
    setIsExpired(timeRemaining <= 0);
  }, [timeRemaining]);

  useEffect(() => {
    if (isExpired && onExpire) {
      onExpire();
    }
  }, [isExpired, onExpire]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getColorClass = (): string => {
    if (isExpired) return 'text-red-600';
    if (displayTime < 300) return 'text-red-500'; // Less than 5 minutes
    if (displayTime < 600) return 'text-orange-500'; // Less than 10 minutes
    return 'text-gray-700';
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex items-center gap-2">
        <svg
          className="w-5 h-5 text-gray-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span className={`text-lg font-semibold ${getColorClass()}`}>
          {formatTime(displayTime)}
        </span>
      </div>
      {displayTime < 300 && !isExpired && (
        <span className="text-xs text-red-500 animate-pulse">Time running out!</span>
      )}
    </div>
  );
}
