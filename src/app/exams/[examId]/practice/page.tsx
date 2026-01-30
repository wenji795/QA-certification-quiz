'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { loadExam, loadSyllabus, loadQuestions, filterQuestionsBySyllabusNodes } from '@/core/content/loader'
import { useExamStore } from '@/core/store/useExamStore'
import { SessionMode, LanguageMode } from '@/core/types/session'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import type { SyllabusNode, Exam } from '@/core/types/exam'
import type { Question } from '@/core/types/question'

export default function PracticePage() {
  const params = useParams()
  const router = useRouter()
  const examId = params.examId as string
  
  const { 
    currentExam, 
    currentSyllabus, 
    currentQuestions,
    setCurrentExam,
    setCurrentSyllabus,
    setCurrentQuestions,
    languageMode,
    setLanguageMode,
  } = useExamStore()
  
  const [selectedNodes, setSelectedNodes] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [practiceStarted, setPracticeStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([])
  const [showAnswer, setShowAnswer] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const [exam, syllabus, questionsEn] = await Promise.all([
          loadExam(examId),
          loadSyllabus(examId),
          loadQuestions(examId, 'en'),
        ])
        
        setCurrentExam(exam)
        setCurrentSyllabus(syllabus)
        setCurrentQuestions(questionsEn)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [examId, setCurrentExam, setCurrentSyllabus, setCurrentQuestions])

  const handleStartPractice = () => {
    if (selectedNodes.length === 0) {
      alert('Please select at least one chapter/topic')
      return
    }
    setPracticeStarted(true)
    setCurrentIndex(0)
    setSelectedAnswers([])
    setShowAnswer(false)
  }

  const handleSelectNode = (nodeId: string) => {
    setSelectedNodes(prev => 
      prev.includes(nodeId) 
        ? prev.filter(id => id !== nodeId)
        : [...prev, nodeId]
    )
  }

  const getFilteredQuestions = (): Question[] => {
    if (!currentSyllabus || selectedNodes.length === 0) return []
    return filterQuestionsBySyllabusNodes(currentQuestions, selectedNodes, currentSyllabus)
  }

  const filteredQuestions = getFilteredQuestions()
  const currentQuestion = filteredQuestions[currentIndex]

  const handleAnswerSelect = (optionId: string) => {
    if (showAnswer) return
    setSelectedAnswers([optionId])
  }

  const handleNext = () => {
    if (currentIndex < filteredQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1)
      setSelectedAnswers([])
      setShowAnswer(false)
    }
  }

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
      setSelectedAnswers([])
      setShowAnswer(false)
    }
  }

  const handleShowAnswer = () => {
    setShowAnswer(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (error || !currentExam || !currentSyllabus) {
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

  if (!practiceStarted) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800 mb-6 inline-block">
            ← Back
          </Link>
          
          <div className="bg-white rounded-lg shadow-md p-8 mb-6">
            <h1 className="text-2xl font-bold mb-4">Practice Mode</h1>
            <p className="text-gray-600 mb-6">Select chapters/topics to practice:</p>
            
            <SyllabusTree
              node={currentSyllabus}
              selectedNodes={selectedNodes}
              onSelect={handleSelectNode}
            />
          </div>

          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-gray-600">
                Selected: {selectedNodes.length} topic(s)
              </p>
              <p className="text-sm text-gray-600">
                Questions available: {filteredQuestions.length}
              </p>
            </div>
            <button
              onClick={handleStartPractice}
              disabled={selectedNodes.length === 0 || filteredQuestions.length === 0}
              className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              Start Practice
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold">
              Question {currentIndex + 1} of {filteredQuestions.length}
            </h2>
            <div className="flex items-center gap-4">
              <LanguageSwitcher />
              <Link href={`/exams/${examId}`} className="text-blue-600 hover:text-blue-800">
                Exit Practice
              </Link>
            </div>
          </div>

          {currentQuestion && (
            <div>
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
                  const isSelected = selectedAnswers.includes(option.id)
                  const isCorrect = currentQuestion.correctAnswers.includes(option.id)
                  let bgColor = 'bg-white border-gray-300'
                  
                  if (showAnswer) {
                    if (isCorrect) {
                      bgColor = 'bg-green-100 border-green-500'
                    } else if (isSelected && !isCorrect) {
                      bgColor = 'bg-red-100 border-red-500'
                    }
                  } else if (isSelected) {
                    bgColor = 'bg-blue-100 border-blue-500'
                  }

                  return (
                    <button
                      key={option.id}
                      onClick={() => handleAnswerSelect(option.id)}
                      disabled={showAnswer}
                      className={`w-full text-left p-4 border-2 rounded-lg ${bgColor} hover:border-blue-400 transition-colors disabled:cursor-not-allowed`}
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

              {showAnswer && currentQuestion.explanation && (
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
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {!showAnswer ? (
                  <button
                    onClick={handleShowAnswer}
                    disabled={selectedAnswers.length === 0}
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Show Answer
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    disabled={currentIndex === filteredQuestions.length - 1}
                    className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function SyllabusTree({ 
  node, 
  selectedNodes, 
  onSelect 
}: { 
  node: SyllabusNode
  selectedNodes: string[]
  onSelect: (nodeId: string) => void
}) {
  return (
    <div className="ml-4">
      <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
        <input
          type="checkbox"
          checked={selectedNodes.includes(node.id)}
          onChange={() => onSelect(node.id)}
          className="w-4 h-4"
        />
        <span className="font-medium">
          {node.title.en} / {node.title.zh}
        </span>
      </label>
      {node.children && node.children.length > 0 && (
        <div className="ml-6 mt-2">
          {node.children.map((child) => (
            <SyllabusTree
              key={child.id}
              node={child}
              selectedNodes={selectedNodes}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}
