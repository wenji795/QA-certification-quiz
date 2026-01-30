'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { loadExamRegistry, type ExamRegistryEntry } from '@/core/content/loader'

export default function ExamsPage() {
  const router = useRouter()
  const [exams, setExams] = useState<ExamRegistryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchExams() {
      try {
        const data = await loadExamRegistry()
        setExams(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load exams')
      } finally {
        setLoading(false)
      }
    }
    fetchExams()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Loading exams...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Error: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Available Exams</h1>
        
        {exams.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No exams available yet.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {exams.map((exam) => (
              <Link
                key={exam.id}
                href={`/exams/${exam.id}`}
                className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
              >
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  {exam.name.en}
                </h2>
                <p className="text-sm text-gray-500 mb-2">Version: {exam.version}</p>
                <p className="text-gray-700">{exam.description.en}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
