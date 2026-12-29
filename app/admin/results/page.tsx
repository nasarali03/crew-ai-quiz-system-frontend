'use client'

import { Badge, EmptyState, Figures, PageHeader, SearchInput, Spinner, scoreTone } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'

interface QuizResult {
  id: string
  student_name: string
  student_email: string
  quiz_title: string
  percentage: number
  total_questions: number
  total_score: number
  completed_at: string
  rank: number
}

export default function ResultsPage() {
  const [results, setResults] = useState<QuizResult[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedQuiz, setSelectedQuiz] = useState('all')
  const [sortBy, setSortBy] = useState<'score' | 'name' | 'date'>('score')
  const [searchTerm, setSearchTerm] = useState('')

  const fetchResults = async () => {
    try {
      setLoading(true)
      console.log('🔍 Fetching quiz results...')
      const response = await adminFetch('/api/admin/results')
      if (response.ok) {
        const data = await response.json()
        console.log(`✅ Retrieved ${data.length} quiz results`)
        setResults(data)
      } else {
        console.error('❌ Failed to fetch results:', response.status, response.statusText)
        setResults([])
      }
    } catch (error) {
      console.error('❌ Error fetching results:', error)
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResults()
  }, [])

  // Get unique quizzes from results
  const quizzes = ['all', ...new Set(results.map(r => r.quiz_title))]

  const filteredResults = results
    .filter(result => {
      const matchesQuiz = selectedQuiz === 'all' || result.quiz_title === selectedQuiz
      const matchesSearch = result.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           result.student_email.toLowerCase().includes(searchTerm.toLowerCase())
      return matchesQuiz && matchesSearch
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return b.percentage - a.percentage
        case 'name':
          return a.student_name.localeCompare(b.student_name)
        case 'date':
          return new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
        default:
          return 0
      }
    })

  if (loading) return <Spinner />

  const averageScore = results.length ? Math.round(results.reduce((acc, r) => acc + r.percentage, 0) / results.length) : 0

  return (
    <div className="space-y-6">
      <PageHeader title="Results" />

      {results.length === 0 ? (
        <EmptyState title="No results yet">Scores appear here as students finish their quizzes.</EmptyState>
      ) : (
        <>
          <Figures items={[
            { label: 'Submissions', value: results.length },
            { label: 'Average score', value: `${averageScore}%` },
            { label: 'Scored 90% or more', value: results.filter(r => r.percentage >= 90).length },
            { label: 'Scored under 70%', value: results.filter(r => r.percentage < 70).length },
          ]} />
          <div className="flex flex-wrap gap-3">
            <SearchInput label="Search students" value={searchTerm} onChange={setSearchTerm} />
            <select aria-label="Filter by quiz" value={selectedQuiz} onChange={(e) => setSelectedQuiz(e.target.value)} className="input-field max-w-xs">
              {quizzes.map(quiz => <option key={quiz} value={quiz}>{quiz === 'all' ? 'All quizzes' : quiz}</option>)}
            </select>
            <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="input-field max-w-[12rem]">
              <option value="score">Highest score first</option>
              <option value="name">Name</option>
              <option value="date">Newest first</option>
            </select>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Rank</th><th>Student</th><th>Quiz</th><th>Score</th><th>Correct</th><th>Completed</th></tr></thead>
              <tbody>
                {filteredResults.map((result, index) => (
                  <tr key={result.id}>
                    <td><span className={`bubble ${(result.rank || index + 1) <= 3 ? '!bg-mark' : ''}`}>{result.rank || index + 1}</span></td>
                    <td><p className="font-bold">{result.student_name}</p><p className="text-muted">{result.student_email}</p></td>
                    <td>{result.quiz_title}</td>
                    <td><Badge tone={scoreTone(result.percentage)}>{Math.round(result.percentage)}%</Badge></td>
                    <td className="num">{result.total_score} of {result.total_questions}</td>
                    <td className="num">{new Date(result.completed_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {filteredResults.length === 0 && <tr><td colSpan={6} className="text-muted">No results match.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
