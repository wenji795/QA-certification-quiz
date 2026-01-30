'use client'

import { useAppStore } from '@/core/store/useAppStore'

export default function LanguageSwitcher() {
  const { languageMode, setLanguageMode } = useAppStore()

  return (
    <div className="flex items-center space-x-2 bg-gray-100 rounded-lg p-1">
      <button
        onClick={() => setLanguageMode('en')}
        className={`px-3 py-1 rounded text-sm ${
          languageMode === 'en'
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLanguageMode('zh')}
        className={`px-3 py-1 rounded text-sm ${
          languageMode === 'zh'
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        中文
      </button>
      <button
        onClick={() => setLanguageMode('both')}
        className={`px-3 py-1 rounded text-sm ${
          languageMode === 'both'
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-gray-200'
        }`}
      >
        Both
      </button>
    </div>
  )
}
