'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { loadExam } from '@/core/content/loader'
import { useExamStore } from '@/core/store/useExamStore'
import { initializeProgress, loadProgress } from '@/core/storage/localStorage'
import type { Exam } from '@/core/types/exam'

export default function ExamHomePage() {
  const params = useParams()
  const router = useRouter()
  const examId = params.examId as string
  
  const { setCurrentExam, currentExam } = useExamStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchExam() {
      try {
        const exam = await loadExam(examId)
        setCurrentExam(exam)
        // Initialize progress if needed
        initializeProgress(examId)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load exam')
      } finally {
        setLoading(false)
      }
    }
    fetchExam()
  }, [examId, setCurrentExam])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading exam...</p>
        </div>
      </div>
    )
  }

  if (error || !currentExam) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Error: {error || 'Exam not found'}</p>
          <Link
            href="/exams"
            className="mt-4 inline-block px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Back to Exams
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/exams"
          className="text-blue-600 hover:text-blue-800 mb-6 inline-block"
        >
          ← Back to Exams
        </Link>
        
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            {currentExam.name.en}
          </h1>
          <p className="text-gray-600 mb-6">{currentExam.description.en}</p>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div>
              <p className="text-sm text-gray-500">Version</p>
              <p className="text-lg font-semibold">{currentExam.version}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Questions</p>
              <p className="text-lg font-semibold">{currentExam.totalQuestions}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Exam Duration</p>
              <p className="text-lg font-semibold">{currentExam.examDuration} min</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Passing Score</p>
              <p className="text-lg font-semibold">{currentExam.passingScore}%</p>
            </div>
          </div>

          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-3">Rules</h2>
            <ul className="list-disc list-inside space-y-2 text-gray-700">
              {currentExam.rules.en.map((rule, index) => (
                <li key={index}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Link
            href={`/exams/${examId}/practice`}
            className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow text-center"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Practice Mode</h3>
            <p className="text-gray-600">Practice with questions by chapter/topic</p>
          </Link>
          
          <Link
            href={`/exams/${examId}/exam`}
            className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow text-center"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Exam Mode</h3>
            <p className="text-gray-600">
              {currentExam.examQuestionCount} questions, {currentExam.examDuration} minutes
            </p>
          </Link>
          
          <Link
            href={`/exams/${examId}/review`}
            className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow text-center"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Review</h3>
            <p className="text-gray-600">Review wrong questions and track progress</p>
          </Link>
        </div>
      </div>
    </div>
  )
}
