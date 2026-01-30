'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { loadProgress } from '@/core/storage/localStorage'
import type { UserProgress } from '@/core/types/session'

export default function StatsPage() {
  const params = useParams()
  const examId = params.examId as string
  
  const [progress, setProgress] = useState<UserProgress | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const data = loadProgress(examId)
    setProgress(data)
    setLoading(false)
  }, [examId])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (!progress) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800 mb-6 inline-block">
            ← Back
          </Link>
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">No statistics available yet.</p>
          </div>
        </div>
      </div>
    )
  }

  const { stats } = progress
  const accuracy = stats.totalAnswered > 0 
    ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
    : 0

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800 mb-6 inline-block">
          ← Back
        </Link>
        
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-2xl font-bold mb-6">Statistics</h1>
          
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="bg-blue-50 p-6 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Total Answered</p>
              <p className="text-3xl font-bold text-blue-600">{stats.totalAnswered}</p>
            </div>
            <div className="bg-green-50 p-6 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Correct</p>
              <p className="text-3xl font-bold text-green-600">{stats.totalCorrect}</p>
            </div>
            <div className="bg-red-50 p-6 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Incorrect</p>
              <p className="text-3xl font-bold text-red-600">{stats.totalIncorrect}</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Accuracy</h2>
            <div className="bg-gray-200 rounded-full h-8 mb-2">
              <div
                className="bg-blue-500 h-8 rounded-full flex items-center justify-center text-white font-semibold"
                style={{ width: `${accuracy}%` }}
              >
                {accuracy}%
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Wrong Questions</h2>
            <p className="text-gray-600 mb-4">
              {progress.wrongQuestionIds.length} question(s) need review
            </p>
            <Link
              href={`/exams/${examId}/review`}
              className="inline-block px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Review Wrong Questions
            </Link>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-semibold mb-4">Mastered Questions</h2>
            <p className="text-gray-600">
              {progress.masteredQuestionIds.length} question(s) marked as mastered
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
