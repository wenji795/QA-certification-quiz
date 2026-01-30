'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { loadExam } from '@/core/content/loader'
import { useAppStore } from '@/core/store/useAppStore'
import { useSessionStore } from '@/core/store/useSessionStore'
import { SessionMode } from '@/core/types/session'
import { QuestionCard } from '@/components/QuestionCard'
import { ProgressBar } from '@/components/ProgressBar'
import { QuestionNav } from '@/components/QuestionNav'
import { ExamTimer } from '@/components/ExamTimer'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import type { ExamConfig } from '@/core/types/exam'

export default function ExamPage() {
  const params = useParams()
  const examId = params.examId as string

  const { languageMode, getLanguageModeEnum } = useAppStore()
  const sessionStore = useSessionStore(examId)

  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [examResult, setExamResult] = useState<any>(null)

  useEffect(() => {
    async function loadData() {
      try {
        // Load exam config (for now using legacy loadExam, should be updated to load ExamConfig)
        const exam = await loadExam(examId)
        // Convert to ExamConfig format
        const config: ExamConfig = {
          examId: exam.id,
          title: exam.name,
          description: exam.description,
          rules: {
            examMode: {
              questionCount: exam.examQuestionCount,
              durationMinutes: exam.examDuration,
              passPercent: exam.passingScore,
            },
            allows: {
              singleChoice: true,
              multiChoice: false,
            },
          },
          languages: ['en', 'zh'],
        }
        setExamConfig(config)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load exam')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [examId])

  // Timer effect
  useEffect(() => {
    const { sessionState } = sessionStore
    if (!sessionState || sessionState.mode !== SessionMode.EXAM || !sessionState.timeRemaining) {
      return
    }

    setTimeRemaining(sessionState.timeRemaining)

    const timer = setInterval(() => {
      const newTime = Math.max(0, (sessionState.timeRemaining || 0) - 1)
      setTimeRemaining(newTime)
      sessionStore.updateTimer(newTime)

      if (newTime <= 0) {
        handleFinish()
        clearInterval(timer)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [sessionStore.sessionState?.startedAt])

  const handleStartExam = async () => {
    try {
      await sessionStore.startExam(examId)
      setSelectedKeys([])
      if (examConfig) {
        setTimeRemaining(examConfig.rules.examMode.durationMinutes * 60)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start exam')
    }
  }

  const handleAnswer = () => {
    if (selectedKeys.length === 0) return
    sessionStore.answer(selectedKeys)
    setSelectedKeys([])
  }

  const handleFinish = () => {
    if (!examConfig) return

    const result = sessionStore.finish(examConfig.rules.examMode.passPercent)
    if (result) {
      setExamResult(result)
    }
  }

  const handleJumpTo = (index: number) => {
    sessionStore.jumpTo(index)
    setSelectedKeys([])
  }

  const { sessionState, currentQuestion } = sessionStore

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (error || !examConfig) {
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

  // Show exam start screen
  if (!sessionState || !currentQuestion) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Link
            href={`/exams/${examId}`}
            className="text-blue-600 hover:text-blue-800 mb-6 inline-block"
          >
            ← Back
          </Link>

          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-2xl font-bold mb-4">Exam Mode</h1>
            <div className="space-y-4 mb-6">
              <p className="text-gray-700">
                <strong>Duration:</strong> {examConfig.rules.examMode.durationMinutes} minutes
              </p>
              <p className="text-gray-700">
                <strong>Questions:</strong> {examConfig.rules.examMode.questionCount}
              </p>
              <p className="text-gray-700">
                <strong>Passing Score:</strong> {examConfig.rules.examMode.passPercent}%
              </p>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded p-4 mb-6">
              <p className="text-yellow-800">
                <strong>Important:</strong> Once you start, you cannot pause the exam.
                Answers will only be shown after you complete the exam.
              </p>
            </div>
            <button
              onClick={handleStartExam}
              className="w-full px-6 py-3 bg-blue-500 text-white rounded hover:bg-blue-600 font-semibold"
            >
              Start Exam
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Show exam results
  if (examResult) {
    const passed = examResult.passed

    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-2xl font-bold mb-6">Exam Results</h1>

            <div
              className={`text-center p-6 rounded-lg mb-6 ${
                passed ? 'bg-green-50' : 'bg-red-50'
              }`}
            >
              <p
                className={`text-3xl font-bold mb-2 ${passed ? 'text-green-600' : 'text-red-600'}`}
              >
                {passed ? 'Passed!' : 'Not Passed'}
              </p>
              <p className="text-xl text-gray-700">
                {examResult.correct} / {examResult.total} correct ({examResult.percentage}%)
              </p>
              <p className="text-gray-600 mt-2">
                Passing score: {examResult.passThreshold}%
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Time spent: {Math.floor(examResult.timeSpent / 60)}:
                {(examResult.timeSpent % 60).toString().padStart(2, '0')}
              </p>
            </div>

            <div className="space-y-4">
              <Link
                href={`/exams/${examId}/review`}
                className="block w-full px-6 py-3 bg-blue-500 text-white rounded hover:bg-blue-600 text-center"
              >
                Review Answers
              </Link>
              <Link
                href={`/exams/${examId}`}
                className="block w-full px-6 py-3 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-center"
              >
                Back to Exam Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Show exam session
  const currentIndex = sessionState.currentQuestionIndex
  const total = sessionState.questions.length
  const langMode = getLanguageModeEnum()

  // Get answered indices
  const answeredIndices = new Set<number>()
  sessionState.answers.forEach((answer, questionId) => {
    const index = sessionState.questions.findIndex(q => q.questionId === questionId)
    if (index >= 0) {
      answeredIndices.add(index)
    }
  })

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
            <div className="flex-1">
              <h2 className="text-lg font-semibold">
                Question {currentIndex + 1} of {total}
              </h2>
              <ProgressBar current={currentIndex + 1} total={total} className="mt-2" />
            </div>
            <div className="flex items-center gap-4">
              <ExamTimer timeRemaining={timeRemaining} onExpire={handleFinish} />
              <LanguageSwitcher />
            </div>
          </div>

          {/* Question Navigation */}
          <div className="mb-6">
            <QuestionNav
              currentIndex={currentIndex}
              total={total}
              answeredIndices={answeredIndices}
              onJump={handleJumpTo}
            />
          </div>

          {/* Question Card */}
          <div className="mb-6">
            <QuestionCard
              question={currentQuestion}
              languageMode={langMode}
              selectedKeys={selectedKeys}
              onSelect={setSelectedKeys}
              showAnswer={false}
              disabled={false}
            />
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center">
            <button
              onClick={() => sessionStore.prev()}
              disabled={currentIndex === 0}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            <div className="flex gap-2">
              <button
                onClick={handleAnswer}
                disabled={selectedKeys.length === 0}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Save Answer
              </button>

              {currentIndex === total - 1 && (
                <button
                  onClick={handleFinish}
                  className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 font-semibold"
                >
                  Finish Exam
                </button>
              )}
            </div>

            <button
              onClick={() => sessionStore.next()}
              disabled={currentIndex >= total - 1}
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
