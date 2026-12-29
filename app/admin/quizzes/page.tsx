'use client'

import { Badge, EmptyState, PageHeader, SearchInput, Spinner, Tabs } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Quiz {
  id: string
  title: string
  description: string
  topic: string
  difficulty: string
  total_questions: number
  time_per_question: number
  question_type: string
  is_active: boolean
  created_at: string
  admin_id: string
}

export default function QuizzesPage() {
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'inactive'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [loading, setLoading] = useState(true)

  const fetchQuizzes = async () => {
    try {
      setLoading(true)
      const response = await adminFetch('/api/admin/quizzes')
      if (response.ok) {
        const data = await response.json()
        setQuizzes(data)
      } else {
        console.error('Failed to fetch quizzes')
        setQuizzes([])
      }
    } catch (error) {
      console.error('Error fetching quizzes:', error)
      setQuizzes([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuizzes()
  }, [])

  const filteredQuizzes = quizzes.filter(quiz => {
    const matchesSearch = quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (quiz.description && quiz.description.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesFilter =
      activeTab === 'all' ||
      (activeTab === 'active' && quiz.is_active) ||
      (activeTab === 'inactive' && !quiz.is_active)
    return matchesSearch && matchesFilter
  })

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      <PageHeader title="Quizzes" actions={<Link href="/admin/create-quiz" className="btn-primary">Create quiz</Link>} />

      {quizzes.length === 0 ? (
        <EmptyState title="No quizzes yet" action={<Link href="/admin/create-quiz" className="btn-primary">Create quiz</Link>}>
          Give a topic and difficulty, and the questions are written for you.
        </EmptyState>
      ) : (
        <>
          <Tabs
            active={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'all', label: `All (${quizzes.length})` },
              { id: 'active', label: `Active (${quizzes.filter(q => q.is_active).length})` },
              { id: 'inactive', label: `Inactive (${quizzes.filter(q => !q.is_active).length})` },
            ]}
          />
          <SearchInput label="Search quizzes" value={searchTerm} onChange={setSearchTerm} />
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Quiz</th><th>Difficulty</th><th>Questions</th><th>Per question</th><th>Created</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {filteredQuizzes.map((quiz) => (
                  <tr key={quiz.id}>
                    <td>
                      <Link href={`/admin/quizzes/${quiz.id}`} className="link">{quiz.title}</Link>
                      <p className="text-muted">{quiz.topic}</p>
                    </td>
                    <td className="capitalize">{quiz.difficulty}</td>
                    <td className="num">{quiz.total_questions}</td>
                    <td className="num">{quiz.time_per_question} s</td>
                    <td className="num">{new Date(quiz.created_at).toLocaleDateString()}</td>
                    <td><Badge tone={quiz.is_active ? 'pass' : 'neutral'}>{quiz.is_active ? 'Active' : 'Inactive'}</Badge></td>
                    <td><Link href={`/admin/quizzes/${quiz.id}/edit`} className="link">Edit</Link></td>
                  </tr>
                ))}
                {filteredQuizzes.length === 0 && <tr><td colSpan={7} className="text-muted">No quizzes match.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
