'use client'

import type { Question } from '@/core/types/question';
import { LanguageMode } from '@/core/types/session';

interface OptionListProps {
  question: Question;
  languageMode: LanguageMode;
  selectedKeys: string[];
  onSelect: (keys: string[]) => void;
  showAnswer?: boolean;
  disabled?: boolean;
}

/**
 * Render bilingual text based on language mode
 */
function renderBilingual(
  text: { en: string; zh: string },
  languageMode: LanguageMode
): React.ReactNode {
  const mode = typeof languageMode === 'string' ? languageMode : languageMode;
  
  if (mode === LanguageMode.EN_ONLY || mode === 'en-only') {
    return <div>{text.en}</div>;
  }
  if (mode === LanguageMode.ZH_ONLY || mode === 'zh-only') {
    return <div>{text.zh}</div>;
  }
  // Both or default
  return (
    <>
      <div>{text.en}</div>
      <div className="text-sm text-gray-600 mt-1">{text.zh}</div>
    </>
  );
}

export function OptionList({
  question,
  languageMode,
  selectedKeys,
  onSelect,
  showAnswer = false,
  disabled = false,
}: OptionListProps) {
  const correctKeys = question.answer.correctKeys;
  const isMulti = question.type === 'multi';

  const handleOptionClick = (key: string) => {
    if (disabled || showAnswer) return;

    if (isMulti) {
      // Multiple choice: toggle selection
      if (selectedKeys.includes(key)) {
        onSelect(selectedKeys.filter(k => k !== key));
      } else {
        onSelect([...selectedKeys, key]);
      }
    } else {
      // Single choice: replace selection
      onSelect([key]);
    }
  };

  const getOptionStyle = (key: string) => {
    const isSelected = selectedKeys.includes(key);
    const isCorrect = correctKeys.includes(key);

    if (showAnswer) {
      if (isCorrect) {
        return 'bg-green-100 border-green-500 text-green-900';
      } else if (isSelected && !isCorrect) {
        return 'bg-red-100 border-red-500 text-red-900';
      }
      return 'bg-white border-gray-300';
    }

    if (isSelected) {
      return 'bg-blue-100 border-blue-500';
    }

    return 'bg-white border-gray-300 hover:border-blue-400';
  };

  return (
    <div className="space-y-3">
      {question.options.map((option) => {
        const isSelected = selectedKeys.includes(option.key);
        const isCorrect = correctKeys.includes(option.key);

        return (
          <button
            key={option.key}
            type="button"
            onClick={() => handleOptionClick(option.key)}
            disabled={disabled || showAnswer}
            className={`w-full text-left p-4 border-2 rounded-lg transition-colors disabled:cursor-not-allowed ${getOptionStyle(option.key)}`}
          >
            <div className="flex items-start gap-3">
              {/* Radio/Checkbox indicator */}
              <div className="flex-shrink-0 mt-0.5">
                {isMulti ? (
                  <div
                    className={`w-5 h-5 border-2 rounded ${
                      isSelected
                        ? 'bg-blue-500 border-blue-500'
                        : 'border-gray-300'
                    } flex items-center justify-center`}
                  >
                    {isSelected && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                ) : (
                  <div
                    className={`w-5 h-5 border-2 rounded-full ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500'
                        : 'border-gray-300'
                    } flex items-center justify-center`}
                  >
                    {isSelected && (
                      <div className="w-2 h-2 bg-white rounded-full" />
                    )}
                  </div>
                )}
              </div>

              {/* Option text */}
              <div className="flex-1">
                <div className="font-medium text-gray-900 mb-1">
                  {option.key}.
                </div>
                <div className="text-gray-700">
                  {renderBilingual(option.text, languageMode)}
                </div>
              </div>

              {/* Answer indicator */}
              {showAnswer && isCorrect && (
                <div className="flex-shrink-0 text-green-600 font-semibold">
                  ✓
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
