'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { loadQuestions, loadSyllabus } from '@/core/content/loader'
import { useAppStore } from '@/core/store/useAppStore'
import { useSessionStore } from '@/core/store/useSessionStore'
import { QuestionCard } from '@/components/QuestionCard'
import { ExplanationPanel } from '@/components/ExplanationPanel'
import { SyllabusSelector } from '@/components/SyllabusSelector'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import type { Question } from '@/core/types/question'
import type { SyllabusNode } from '@/core/types/exam'

export default function ReviewPage() {
  const params = useParams()
  const examId = params.examId as string

  const { languageMode, getLanguageModeEnum } = useAppStore()
  const sessionStore = useSessionStore(examId)

  const [syllabus, setSyllabus] = useState<SyllabusNode | null>(null)
  const [allQuestions, setAllQuestions] = useState<Question[]>([])
  const [wrongQuestions, setWrongQuestions] = useState<Question[]>([])
  const [filteredNodeId, setFilteredNodeId] = useState<string | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [showAnswer, setShowAnswer] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [questionsEn, syllabusData] = await Promise.all([
          loadQuestions(examId, 'en'),
          loadSyllabus(examId),
        ])

        setAllQuestions(questionsEn)
        setSyllabus(syllabusData)

        // Load wrong questions
        const wrongIds = sessionStore.getWrongQuestions()
        const wrong = questionsEn.filter(q => wrongIds.includes(q.questionId))
        setWrongQuestions(wrong)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [examId, sessionStore])

  // Filter wrong questions by syllabus node
  const filteredQuestions = filteredNodeId
    ? wrongQuestions.filter(q => q.syllabusNodeId === filteredNodeId)
    : wrongQuestions

  const currentQuestion = filteredQuestions[currentIndex]

  const handleMarkMastered = (questionId: string) => {
    sessionStore.markMastered(questionId)
    // Remove from local state
    setWrongQuestions(prev => prev.filter(q => q.questionId !== questionId))
    // Adjust index if needed
    if (currentIndex >= filteredQuestions.length - 1 && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
    }
  }

  const handleRemoveWrong = (questionId: string) => {
    sessionStore.removeWrongQuestion(questionId)
    // Remove from local state
    setWrongQuestions(prev => prev.filter(q => q.questionId !== questionId))
    // Adjust index if needed
    if (currentIndex >= filteredQuestions.length - 1 && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
    }
  }

  const handleNext = () => {
    if (currentIndex < filteredQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1)
      setSelectedKeys([])
    }
  }

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
      setSelectedKeys([])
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
          <Link
            href={`/exams/${examId}`}
            className="text-blue-600 hover:text-blue-800 mb-6 inline-block"
          >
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

  const langMode = getLanguageModeEnum()
  const isCorrect = currentQuestion
    ? currentQuestion.answer.correctKeys.includes(selectedKeys[0] || '')
    : false

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link
          href={`/exams/${examId}`}
          className="text-blue-600 hover:text-blue-800 mb-6 inline-block"
        >
          ← Back
        </Link>

        {/* Filter Section */}
        {syllabus && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Filter by Topic</h2>
            <SyllabusSelector
              syllabus={syllabus}
              selectedNodeId={filteredNodeId}
              onSelect={setFilteredNodeId}
            />
            <p className="text-sm text-gray-600 mt-4">
              Showing {filteredQuestions.length} of {wrongQuestions.length} wrong questions
            </p>
          </div>
        )}

        {currentQuestion && (
          <div className="bg-white rounded-lg shadow-md p-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
              <div>
                <h2 className="text-lg font-semibold">
                  Review Question {currentIndex + 1} of {filteredQuestions.length}
                </h2>
              </div>
              <div className="flex items-center gap-4">
                <LanguageSwitcher />
                <button
                  onClick={() => handleMarkMastered(currentQuestion.questionId)}
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  ✓ Mark as Mastered
                </button>
                <button
                  onClick={() => handleRemoveWrong(currentQuestion.questionId)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Remove from List
                </button>
              </div>
            </div>

            {/* Question Card */}
            <div className="mb-6">
              <QuestionCard
                question={currentQuestion}
                languageMode={langMode}
                selectedKeys={selectedKeys}
                onSelect={setSelectedKeys}
                showAnswer={showAnswer}
                disabled={false}
              />
            </div>

            {/* Explanation Panel */}
            <div className="mb-6">
              <ExplanationPanel
                question={currentQuestion}
                languageMode={langMode}
                isCorrect={false} // Wrong questions are always incorrect
              />
            </div>

            {/* Navigation */}
            <div className="flex justify-between items-center">
              <button
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              <button
                onClick={handleNext}
                disabled={currentIndex >= filteredQuestions.length - 1}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
