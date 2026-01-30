'use client'

import { useExamStore } from '@/core/store/useExamStore'
import { LanguageMode } from '@/core/types/session'

export default function LanguageSwitcher() {
  const { languageMode, setLanguageMode } = useExamStore()

  return (
    <div className="flex items-center space-x-2 bg-gray-100 rounded-lg p-1">
      <button
        onClick={() => setLanguageMode(LanguageMode.EN_ONLY)}
        className={`px-3 py-1 rounded text-sm ${
          languageMode === LanguageMode.EN_ONLY
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLanguageMode(LanguageMode.ZH_ONLY)}
        className={`px-3 py-1 rounded text-sm ${
          languageMode === LanguageMode.ZH_ONLY
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        中文
      </button>
      <button
        onClick={() => setLanguageMode(LanguageMode.BOTH)}
        className={`px-3 py-1 rounded text-sm ${
          languageMode === LanguageMode.BOTH
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        Both
      </button>
    </div>
  )
}
