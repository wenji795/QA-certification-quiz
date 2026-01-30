'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { loadQuestions } from '@/core/content/loader'
import { useExamStore } from '@/core/store/useExamStore'
import { loadProgress, markQuestionAsMastered, unmarkQuestionAsMastered } from '@/core/storage/localStorage'
import { LanguageMode } from '@/core/types/session'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import type { Question } from '@/core/types/question'
import type { UserProgress } from '@/core/types/session'

export default function ReviewPage() {
  const params = useParams()
  const examId = params.examId as string
  
  const { languageMode } = useExamStore()
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [wrongQuestions, setWrongQuestions] = useState<Question[]>([])
  const [masteredQuestions, setMasteredQuestions] = useState<Set<string>>(new Set())
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const questionsEn = await loadQuestions(examId, 'en')
        const progress = loadProgress(examId)
        
        if (progress) {
          const wrongIds = progress.wrongQuestionIds.filter(
            id => !progress.masteredQuestionIds.includes(id)
          )
          const wrong = questionsEn.filter(q => wrongIds.includes(q.id))
          setWrongQuestions(wrong)
          setMasteredQuestions(new Set(progress.masteredQuestionIds))
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [examId])

  const handleToggleMastered = (questionId: string) => {
    if (masteredQuestions.has(questionId)) {
      unmarkQuestionAsMastered(examId, questionId)
      setMasteredQuestions(prev => {
        const next = new Set(prev)
        next.delete(questionId)
        return next
      })
    } else {
      markQuestionAsMastered(examId, questionId)
      setMasteredQuestions(prev => new Set(prev).add(questionId))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Error: {error}</p>
          <Link href={`/exams/${examId}`} className="mt-4 inline-block text-blue-600">
            Back
          </Link>
        </div>
      </div>
    )
  }

  if (wrongQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800 mb-6 inline-block">
            ← Back
          </Link>
          
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <h1 className="text-2xl font-bold mb-4">Review - Wrong Questions</h1>
            <p className="text-gray-600">
              No wrong questions to review. Great job! 🎉
            </p>
          </div>
        </div>
      </div>
    )
  }

  const currentQuestion = wrongQuestions[currentIndex]
  const isMastered = masteredQuestions.has(currentQuestion.id)

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800 mb-6 inline-block">
          ← Back
        </Link>
        
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold">
              Review Question {currentIndex + 1} of {wrongQuestions.length}
            </h2>
            <div className="flex items-center gap-4">
              <LanguageSwitcher />
              <button
                onClick={() => handleToggleMastered(currentQuestion.id)}
                className={`px-4 py-2 rounded ${
                  isMastered
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {isMastered ? '✓ Mastered' : 'Mark as Mastered'}
              </button>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-lg font-medium mb-4">
              {languageMode === LanguageMode.ZH_ONLY 
                ? currentQuestion.question.zh 
                : languageMode === LanguageMode.EN_ONLY
                ? currentQuestion.question.en
                : (
                    <>
                      <div className="mb-2">{currentQuestion.question.en}</div>
                      <div className="text-gray-600">{currentQuestion.question.zh}</div>
                    </>
                  )}
            </p>
          </div>

          <div className="space-y-3 mb-6">
            {currentQuestion.options.map((option) => {
              const isCorrect = currentQuestion.correctAnswers.includes(option.id)
              return (
                <div
                  key={option.id}
                  className={`w-full text-left p-4 border-2 rounded-lg ${
                    isCorrect
                      ? 'bg-green-100 border-green-500'
                      : 'bg-white border-gray-300'
                  }`}
                >
                  {languageMode === LanguageMode.ZH_ONLY
                    ? option.text.zh
                    : languageMode === LanguageMode.EN_ONLY
                    ? option.text.en
                    : (
                        <>
                          <div>{option.text.en}</div>
                          <div className="text-sm text-gray-600 mt-1">{option.text.zh}</div>
                        </>
                      )}
                  {isCorrect && (
                    <span className="ml-2 text-green-600 font-semibold">✓ Correct</span>
                  )}
                </div>
              )
            })}
          </div>

          {currentQuestion.explanation && (
            <div className="mb-6 p-4 bg-gray-100 rounded-lg">
              <p className="font-semibold mb-2">Explanation:</p>
              <p className="text-gray-700">
                {languageMode === LanguageMode.ZH_ONLY
                  ? currentQuestion.explanation.zh
                  : languageMode === LanguageMode.EN_ONLY
                  ? currentQuestion.explanation.en
                  : (
                      <>
                        <div className="mb-2">{currentQuestion.explanation.en}</div>
                        <div className="text-gray-600">{currentQuestion.explanation.zh}</div>
                      </>
                    )}
              </p>
            </div>
          )}

          <div className="flex justify-between">
            <button
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            
            <div className="flex gap-2">
              {wrongQuestions.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-8 h-8 rounded ${
                    idx === currentIndex
                      ? 'bg-blue-500 text-white'
                      : masteredQuestions.has(wrongQuestions[idx].id)
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentIndex(Math.min(wrongQuestions.length - 1, currentIndex + 1))}
              disabled={currentIndex === wrongQuestions.length - 1}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
