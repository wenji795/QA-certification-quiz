'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { loadExam, loadQuestions } from '@/core/content/loader'
import { useExamStore } from '@/core/store/useExamStore'
import { SessionMode, LanguageMode, ExamSession, UserAnswer } from '@/core/types/session'
import { saveLastSession, updateProgressWithAnswer } from '@/core/storage/localStorage'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import type { Question } from '@/core/types/question'

export default function ExamPage() {
  const params = useParams()
  const router = useRouter()
  const examId = params.examId as string
  
  const { 
    currentExam, 
    currentQuestions,
    setCurrentExam,
    setCurrentQuestions,
    setCurrentSession,
    languageMode,
  } = useExamStore()
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [examStarted, setExamStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string[]>>({})
  const [timeRemaining, setTimeRemaining] = useState(0) // in seconds
  const [examSession, setExamSession] = useState<ExamSession | null>(null)
  const [completed, setCompleted] = useState(false)
  const [results, setResults] = useState<{ correct: number; total: number } | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [exam, questionsEn] = await Promise.all([
          loadExam(examId),
          loadQuestions(examId, 'en'),
        ])
        
        setCurrentExam(exam)
        // Shuffle and select exam questions
        const shuffled = [...questionsEn].sort(() => Math.random() - 0.5)
        const examQuestions = shuffled.slice(0, exam.examQuestionCount)
        setCurrentQuestions(examQuestions)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [examId, setCurrentExam, setCurrentQuestions])

  useEffect(() => {
    if (!examStarted || !currentExam) return

    const duration = currentExam.examDuration * 60 // convert to seconds
    setTimeRemaining(duration)

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleSubmitExam()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [examStarted, currentExam])

  const handleStartExam = () => {
    if (!currentExam || !currentQuestions.length) return
    
    const session: ExamSession = {
      mode: SessionMode.EXAM,
      examId,
      currentQuestionIndex: 0,
      questions: currentQuestions,
      answers: [],
      startedAt: Date.now(),
      duration: currentExam.examDuration,
      languageMode,
    }
    
    setExamSession(session)
    setCurrentSession(session)
    setExamStarted(true)
  }

  const handleAnswerSelect = (optionId: string) => {
    if (completed) return
    setSelectedAnswers(prev => ({
      ...prev,
      [currentIndex]: [optionId], // Single choice for now
    }))
  }

  const handleNext = () => {
    if (currentIndex < currentQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1)
    }
  }

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
    }
  }

  const handleSubmitExam = () => {
    if (!currentExam || !examSession) return
    
    const answers: UserAnswer[] = []
    let correctCount = 0

    currentQuestions.forEach((question, index) => {
      const selected = selectedAnswers[index] || []
      const isCorrect = 
        selected.length === question.correctAnswers.length &&
        selected.every(id => question.correctAnswers.includes(id))
      
      if (isCorrect) correctCount++

      answers.push({
        questionId: question.id,
        selectedAnswers: selected,
        isCorrect,
        answeredAt: Date.now(),
      })

      // Update progress
      updateProgressWithAnswer(
        examId,
        question.id,
        isCorrect,
        question.syllabusNodeIds
      )
    })

    const completedSession: ExamSession = {
      ...examSession,
      answers,
      completedAt: Date.now(),
    }

    setExamSession(completedSession)
    setCurrentSession(completedSession)
    saveLastSession(examId, completedSession)
    setCompleted(true)
    setResults({
      correct: correctCount,
      total: currentQuestions.length,
    })
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (error || !currentExam) {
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

  if (!examStarted) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800 mb-6 inline-block">
            ← Back
          </Link>
          
          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-2xl font-bold mb-4">Exam Mode</h1>
            <div className="space-y-4 mb-6">
              <p className="text-gray-700">
                <strong>Duration:</strong> {currentExam.examDuration} minutes
              </p>
              <p className="text-gray-700">
                <strong>Questions:</strong> {currentExam.examQuestionCount}
              </p>
              <p className="text-gray-700">
                <strong>Passing Score:</strong> {currentExam.passingScore}%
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

  if (completed && results) {
    const percentage = Math.round((results.correct / results.total) * 100)
    const passed = percentage >= currentExam.passingScore

    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-2xl font-bold mb-6">Exam Results</h1>
            
            <div className={`text-center p-6 rounded-lg mb-6 ${passed ? 'bg-green-50' : 'bg-red-50'}`}>
              <p className={`text-3xl font-bold mb-2 ${passed ? 'text-green-600' : 'text-red-600'}`}>
                {passed ? 'Passed!' : 'Not Passed'}
              </p>
              <p className="text-xl text-gray-700">
                {results.correct} / {results.total} correct ({percentage}%)
              </p>
              <p className="text-gray-600 mt-2">
                Passing score: {currentExam.passingScore}%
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

  const currentQuestion = currentQuestions[currentIndex]
  const currentSelected = selectedAnswers[currentIndex] || []

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold">
              Question {currentIndex + 1} of {currentQuestions.length}
            </h2>
            <div className="flex items-center gap-4">
              <LanguageSwitcher />
              <div className="text-lg font-semibold text-red-600">
                Time: {formatTime(timeRemaining)}
              </div>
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
              const isSelected = currentSelected.includes(option.id)
              return (
                <button
                  key={option.id}
                  onClick={() => handleAnswerSelect(option.id)}
                  className={`w-full text-left p-4 border-2 rounded-lg ${
                    isSelected 
                      ? 'bg-blue-100 border-blue-500' 
                      : 'bg-white border-gray-300 hover:border-blue-400'
                  } transition-colors`}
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
                </button>
              )
            })}
          </div>

          <div className="flex justify-between mb-6">
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            
            <div className="flex gap-2">
              {currentQuestions.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-8 h-8 rounded ${
                    idx === currentIndex
                      ? 'bg-blue-500 text-white'
                      : selectedAnswers[idx]
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {currentIndex === currentQuestions.length - 1 ? (
              <button
                onClick={handleSubmitExam}
                className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 font-semibold"
              >
                Submit Exam
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
