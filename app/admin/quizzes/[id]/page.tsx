'use client'

import toast from 'react-hot-toast'
import { Badge, EmptyState, Figures, PageHeader, Spinner, Tabs, scoreTone } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'


interface Quiz {
  id: string
  title: string
  description: string
  topic: string
  difficulty: string
  total_questions: number
  time_per_question: number
  is_active: boolean
  created_at: string
}

interface QuizResult {
  id: string
  student_name: string
  student_email: string
  total_score: number
  total_questions: number
  percentage: number
  rank: number
  completed_at: string
}

interface QuizQuestion {
  id: string
  question_text: string
  options: string[]
  correct_answer: string
  explanation: string
  question_number: number
}

export default function QuizDetailPage() {
  const params = useParams()
  const router = useRouter()
  const quizId = params.id as string
  
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [results, setResults] = useState<QuizResult[]>([])
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'results' | 'questions'>('overview')

  const fetchQuizDetails = async () => {
    try {
      setLoading(true)
      
      // Fetch quiz details
      const quizResponse = await adminFetch(`/api/admin/quizzes/${quizId}`)
      if (quizResponse.ok) {
        const quizData = await quizResponse.json()
        setQuiz(quizData)
      } else {
        console.error('Failed to fetch quiz')
        return
      }
      
      // Fetch quiz results (optional - don't fail if no results exist)
      try {
        const resultsResponse = await adminFetch(`/api/admin/quiz/${quizId}/results`)
        if (resultsResponse.ok) {
          const resultsData = await resultsResponse.json()
          setResults(
            Array.isArray(resultsData)
              ? resultsData.map((result: any, index: number) => ({
                  ...result,
                  student_name:
                    result.student_name ??
                    result.student?.name ??
                    'Unknown Student',
                  student_email:
                    result.student_email ?? result.student?.email ?? '',
                  rank: result.rank ?? index + 1,
                }))
              : []
          )
        } else {
          console.log('No quiz results found yet (students haven\'t taken the quiz)')
          setResults([])
        }
      } catch {
        console.log('Results endpoint not available or no results yet')
        setResults([])
      }
      
    } catch (error) {
      console.error('Error fetching quiz details:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (quizId) {
      fetchQuizDetails()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId])

  const handleEditQuiz = () => {
    router.push(`/admin/quizzes/${quizId}/edit`)
  }

  const handleToggleQuizStatus = async () => {
    if (!quiz) return
    
    try {
      const response = await adminFetch(`/api/admin/quizzes/${quizId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          is_active: !quiz.is_active
        })
      })

      if (response.ok) {
        setQuiz(prev => prev ? { ...prev, is_active: !prev.is_active } : null)
        console.log(`Quiz ${quiz.is_active ? 'deactivated' : 'activated'} successfully`)
      } else {
        const errorData = await response.json().catch(() => null)
        console.error('Failed to toggle quiz status')
        toast.error(errorData?.detail || 'Failed to update quiz status')
      }
    } catch (error) {
      console.error('Error toggling quiz status:', error)
      toast.error('Error updating quiz status')
    }
  }

  const handleSendInvitations = async () => {
    if (!quiz) return
    
    const confirmed = window.confirm(
      `Send quiz invitations to all students for "${quiz.title}"?\n\nThis will send personalized email invitations with unique quiz links.`
    )
    
    if (!confirmed) return
    
    try {
      console.log(`📧 Sending invitations for quiz ${quizId}...`)
      
      const response = await adminFetch('/api/admin/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ quiz_id: quizId }),
      })
      
      const result = await response.json().catch(() => null)
      if (response.ok) {
        if (result?.success === false) {
          toast.error(result?.message || result?.detail || 'Failed to send invitations. Please try again.')
          return
        }

        const message = `Successfully sent ${result?.invitations_sent || 0} invitations!`
        if (result?.failed_invitations && result.failed_invitations.length > 0) {
          toast(`${message}\n\nFailed to send ${result.failed_invitations.length} invitations.`)
        } else {
          toast.success(message)
        }

        // Navigate to invitations page to see results
        router.push('/admin/invitations')
      } else {
        console.error('❌ Failed to send invitations:', response.status, response.statusText)
        toast.error(result?.detail || result?.message || 'Failed to send invitations. Please try again.')
      }
    } catch (error) {
      console.error('❌ Error sending invitations:', error)
      toast.error('Error sending invitations. Please try again.')
    }
  }

  const handleExportResults = () => {
    if (results.length === 0) {
      console.log('No results to export')
      return
    }
    
    // Create CSV content with values escaped for CSV compatibility
    const escapeCsv = (value: unknown) => {
      const text = String(value ?? '')
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
    }
    const csvContent = [
      ['Rank', 'Student Name', 'Email', 'Score', 'Percentage', 'Completed At'],
      ...results.map(result => [
        result.rank,
        result.student_name,
        result.student_email,
        `${result.total_score}/${result.total_questions}`,
        `${result.percentage}%`,
        new Date(result.completed_at).toLocaleString()
      ])
    ].map(row => row.map(escapeCsv).join(',')).join('\n')

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `quiz-${quizId}-results.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const fetchQuestions = async () => {
    try {
      setQuestionsLoading(true)
      // Use full questions endpoint to get questions with answers for admin review
      const response = await adminFetch(`/api/admin/quiz/${quizId}/questions`)
      if (response.ok) {
        const questionsData = await response.json()
        setQuestions(questionsData)
      } else {
        console.error('Failed to fetch questions')
        setQuestions([])
      }
    } catch (error) {
      console.error('Error fetching questions:', error)
      setQuestions([])
    } finally {
      setQuestionsLoading(false)
    }
  }

  const handleRegenerateQuestions = async () => {
    if (!quiz) return
    
    try {
      const response = await adminFetch(`/api/admin/quiz/${quizId}/generate-questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          topic: quiz.topic,
          difficulty: quiz.difficulty,
          total_questions: quiz.total_questions
        })
      })

      const result = await response.json().catch(() => null)
      if (response.ok) {
        if (result?.success === false) {
          toast.error(result?.message || result?.detail || 'Failed to regenerate questions')
          return
        }
        console.log('Questions regenerated successfully')
        // Refresh questions after regeneration
        await fetchQuestions()
      } else {
        console.error('Failed to regenerate questions')
        toast.error(result?.detail || result?.message || 'Failed to regenerate questions')
      }
    } catch (error) {
      console.error('Error regenerating questions:', error)
      toast.error('Error regenerating questions')
    }
  }

  const handleTabChange = (tab: 'overview' | 'results' | 'questions') => {
    setActiveTab(tab)
    if (tab === 'questions' && questions.length === 0) {
      fetchQuestions()
    }
  }

  if (loading) return <Spinner />

  if (!quiz) {
    return (
      <EmptyState title="Quiz not found" action={<Link href="/admin/quizzes" className="btn-primary">Back to quizzes</Link>}>
        It may have been deleted.
      </EmptyState>
    )
  }

  const average = results.length
    ? `${Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length)}%`
    : '–'
  const minutes = Math.ceil((quiz.total_questions * quiz.time_per_question) / 60)

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: '/admin/quizzes', label: 'quizzes' }}
        title={<>{quiz.title} <Badge tone={quiz.is_active ? 'pass' : 'neutral'}>{quiz.is_active ? 'Active' : 'Inactive'}</Badge></>}
        description={quiz.description}
        actions={
          <>
            <button onClick={handleEditQuiz} className="btn-secondary">Edit</button>
            <button onClick={handleToggleQuizStatus} className="btn-secondary">{quiz.is_active ? 'Deactivate' : 'Activate'}</button>
            <button onClick={handleSendInvitations} className="btn-primary">Send invitations</button>
          </>
        }
      />

      <Tabs
        active={activeTab}
        onChange={handleTabChange}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'questions', label: 'Questions' },
          { id: 'results', label: `Results (${results.length})` },
        ]}
      />

      {activeTab === 'overview' && (
        <div className="space-y-4">
          <Figures items={[
            { label: 'Questions', value: quiz.total_questions },
            { label: 'Seconds per question', value: quiz.time_per_question },
            { label: 'Longest sitting', value: `${minutes} min` },
            { label: 'Completed by', value: results.length },
            { label: 'Average score', value: average },
          ]} />
          <p className="text-muted">Topic: {quiz.topic}. Difficulty: {quiz.difficulty}.</p>
        </div>
      )}

      {activeTab === 'results' && (
        results.length === 0 ? (
          <EmptyState title="No results yet">Scores appear here as students finish.</EmptyState>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button onClick={handleExportResults} className="btn-secondary">Export CSV</button>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Rank</th><th>Student</th><th>Correct</th><th>Score</th><th>Completed</th></tr></thead>
                <tbody>
                  {results.map((result) => (
                    <tr key={result.id}>
                      <td className="num font-bold">{result.rank}</td>
                      <td><p className="font-bold">{result.student_name}</p><p className="text-muted">{result.student_email}</p></td>
                      <td className="num">{result.total_score} of {result.total_questions}</td>
                      <td><Badge tone={scoreTone(result.percentage)}>{Math.round(result.percentage)}%</Badge></td>
                      <td className="num">{new Date(result.completed_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {activeTab === 'questions' && (
        questionsLoading ? <Spinner label="Loading questions" /> : questions.length === 0 ? (
          <EmptyState title="No questions yet" action={<button onClick={handleRegenerateQuestions} className="btn-primary">Generate questions</button>}>
            Questions are written from the quiz topic.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button onClick={handleRegenerateQuestions} className="btn-secondary">Regenerate questions</button>
            </div>
            <ol className="panel divide-y divide-line">
              {questions.map((question, index) => (
                <li key={question.id} className="flex gap-4 p-5">
                  <span className="bubble bubble-filled">{question.question_number || index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold">{question.question_text}</p>
                    <ul className="mt-3 space-y-2">
                      {question.options.map((option, i) => {
                        const correct = option === question.correct_answer
                        return (
                          <li key={i} className={`flex items-center gap-3 rounded-md px-2 py-1 ${correct ? 'bg-pass-soft font-bold' : ''}`}>
                            <span className={`bubble ${correct ? '!border-pass !bg-pass text-white' : ''}`}>{String.fromCharCode(65 + i)}</span>
                            <span>{option}</span>
                            {correct && <span className="sr-only">(correct answer)</span>}
                          </li>
                        )
                      })}
                    </ul>
                    {question.explanation && <p className="hint">{question.explanation}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )
      )}
    </div>
  )
}
