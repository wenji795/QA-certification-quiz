'use client'

interface QuestionNavProps {
  currentIndex: number;
  total: number;
  answeredIndices: Set<number>;
  onJump: (index: number) => void;
  className?: string;
}

export function QuestionNav({
  currentIndex,
  total,
  answeredIndices,
  onJump,
  className = '',
}: QuestionNavProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {Array.from({ length: total }, (_, i) => {
        const isCurrent = i === currentIndex;
        const isAnswered = answeredIndices.has(i);

        return (
          <button
            key={i}
            type="button"
            onClick={() => onJump(i)}
            className={`w-10 h-10 rounded text-sm font-medium transition-colors ${
              isCurrent
                ? 'bg-blue-500 text-white'
                : isAnswered
                ? 'bg-green-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}
