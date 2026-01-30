'use client'

import type { Question } from '@/core/types/question';
import { LanguageMode } from '@/core/types/session';

interface ExplanationPanelProps {
  question: Question;
  languageMode: LanguageMode;
  isCorrect: boolean;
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
      <div className="mb-2">{text.en}</div>
      <div className="text-gray-600">{text.zh}</div>
    </>
  );
}

export function ExplanationPanel({
  question,
  languageMode,
  isCorrect,
}: ExplanationPanelProps) {
  return (
    <div
      className={`p-4 rounded-lg ${
        isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
      }`}
    >
      <div className="flex items-start gap-2 mb-3">
        <div
          className={`text-xl font-bold ${
            isCorrect ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {isCorrect ? '✓' : '✗'}
        </div>
        <div>
          <h3
            className={`font-semibold ${
              isCorrect ? 'text-green-800' : 'text-red-800'
            }`}
          >
            {isCorrect ? 'Correct!' : 'Incorrect'}
          </h3>
          <p className={`text-sm ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
            {isCorrect
              ? (languageMode === LanguageMode.ZH_ONLY || languageMode === 'zh-only')
                ? '回答正确'
                : 'Your answer is correct'
              : (languageMode === LanguageMode.ZH_ONLY || languageMode === 'zh-only')
              ? '回答错误'
              : 'Your answer is incorrect'}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <h4 className="font-semibold text-gray-800 mb-2">
          {(languageMode === LanguageMode.ZH_ONLY || languageMode === 'zh-only') ? '解释：' : 'Explanation:'}
        </h4>
        <div className="text-gray-700">
          {renderBilingual(question.explanation, languageMode)}
        </div>
      </div>

      {question.keywords && question.keywords.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-gray-600">
              {(languageMode === LanguageMode.ZH_ONLY || languageMode === 'zh-only') ? '关键词：' : 'Keywords:'}
            </span>
            {question.keywords.map((keyword, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs"
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
