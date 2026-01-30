'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { loadSyllabus } from '@/core/content/loader'
import { useAppStore } from '@/core/store/useAppStore'
import { useSessionStore } from '@/core/store/useSessionStore'
import { QuestionCard } from '@/components/QuestionCard'
import { ExplanationPanel } from '@/components/ExplanationPanel'
import { ProgressBar } from '@/components/ProgressBar'
import { SyllabusSelector } from '@/components/SyllabusSelector'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import type { SyllabusNode } from '@/core/types/exam'

export default function PracticePage() {
  const params = useParams()
  const examId = params.examId as string

  const { languageMode, getLanguageModeEnum } = useAppStore()
  const sessionStore = useSessionStore(examId)

  const [syllabus, setSyllabus] = useState<SyllabusNode | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [showAnswer, setShowAnswer] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const syllabusData = await loadSyllabus(examId)
        setSyllabus(syllabusData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load syllabus')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [examId])

  const handleStartPractice = async () => {
    try {
      await sessionStore.startPractice(examId, {
        syllabusNodeId: selectedNodeId || undefined,
        languageMode: languageMode,
      })
      setSelectedKeys([])
      setShowAnswer(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start practice')
    }
  }

  const handleAnswer = () => {
    if (selectedKeys.length === 0) return

    const correct = sessionStore.answer(selectedKeys)
    setIsCorrect(correct)
    setShowAnswer(true)
  }

  const handleNext = () => {
    sessionStore.next()
    setSelectedKeys([])
    setShowAnswer(false)
  }

  const handlePrevious = () => {
    sessionStore.prev()
    setSelectedKeys([])
    setShowAnswer(false)
  }

  const { sessionState, currentQuestion } = sessionStore

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (error || !syllabus) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Error: {error || 'Failed to load'}</p>
          <Link href={`/exams/${examId}`} className="mt-4 inline-block text-blue-600">
            Back
          </Link>
        </div>
      </div>
    )
  }

  // Show syllabus selection if no session started
  if (!sessionState || !currentQuestion) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <Link
            href={`/exams/${examId}`}
            className="text-blue-600 hover:text-blue-800 mb-6 inline-block"
          >
            ← Back
          </Link>

          <div className="bg-white rounded-lg shadow-md p-8 mb-6">
            <h1 className="text-2xl font-bold mb-4">Practice Mode</h1>
            <p className="text-gray-600 mb-6">
              Select a topic to practice:
            </p>

            <SyllabusSelector
              syllabus={syllabus}
              selectedNodeId={selectedNodeId}
              onSelect={setSelectedNodeId}
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleStartPractice}
              disabled={!selectedNodeId}
              className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              Start Practice
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Show practice session
  const currentIndex = sessionState.currentQuestionIndex
  const total = sessionState.questions.length
  const langMode = getLanguageModeEnum()

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
            <div>
              <h2 className="text-lg font-semibold">
                Question {currentIndex + 1} of {total}
              </h2>
              <ProgressBar current={currentIndex + 1} total={total} className="mt-2" />
            </div>
            <div className="flex items-center gap-4">
              <LanguageSwitcher />
              <Link
                href={`/exams/${examId}`}
                className="text-blue-600 hover:text-blue-800"
              >
                Exit Practice
              </Link>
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
              disabled={showAnswer}
            />
          </div>

          {/* Explanation Panel */}
          {showAnswer && (
            <div className="mb-6">
              <ExplanationPanel
                question={currentQuestion}
                languageMode={langMode}
                isCorrect={isCorrect}
              />
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between items-center">
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            {!showAnswer ? (
              <button
                onClick={handleAnswer}
                disabled={selectedKeys.length === 0}
                className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Submit Answer
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={currentIndex >= total - 1}
                className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Next Question
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
