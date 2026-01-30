'use client'

import type { Question } from '@/core/types/question';
import { LanguageMode } from '@/core/types/session';
import { OptionList } from './OptionList';

interface QuestionCardProps {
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
  // Convert LanguageMode enum to string for comparison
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
      <div className="text-gray-600 text-sm">{text.zh}</div>
    </>
  );
}

export function QuestionCard({
  question,
  languageMode,
  selectedKeys,
  onSelect,
  showAnswer = false,
  disabled = false,
}: QuestionCardProps) {
  return (
    <div className="space-y-4">
      {/* Question Stem */}
      <div className="text-lg font-medium">
        {renderBilingual(question.stem, languageMode)}
      </div>

      {/* Options */}
      <OptionList
        question={question}
        languageMode={languageMode}
        selectedKeys={selectedKeys}
        onSelect={onSelect}
        showAnswer={showAnswer}
        disabled={disabled}
      />
    </div>
  );
}
