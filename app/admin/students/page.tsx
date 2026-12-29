'use client'

import { Badge, EmptyState, Figures, PageHeader, SearchInput, Spinner, scoreTone } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Student {
  id: string
  name: string
  email: string
  student_id?: string
  data?: string
  extra_info?: string
  created_at?: string
  quizzesCompleted: number
  averageScore: number
  lastActive: string
}

interface StudentResult {
  id: string
  student_id?: string
  percentage?: number
  completed_at?: string
}

export default function StudentsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [students, setStudents] = useState<Student[]>([])
  const [totalResults, setTotalResults] = useState(0)
  const [overallAverage, setOverallAverage] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetchStudents = async () => {
    try {
      setLoading(true)
      const [studentsResponse, resultsResponse] = await Promise.all([
        adminFetch('/api/admin/students'),
        adminFetch('/api/admin/results'),
      ])

      if (!studentsResponse.ok) {
        console.error('Failed to fetch students')
        setStudents([])
        return
      }

      const rawStudents = await studentsResponse.json()
      const results = resultsResponse.ok ? await resultsResponse.json() : []
      const resultsByStudent = new Map<string, StudentResult[]>()

      for (const result of Array.isArray(results) ? results : []) {
        if (!result.student_id) continue
        const existing = resultsByStudent.get(result.student_id) || []
        existing.push(result)
        resultsByStudent.set(result.student_id, existing)
      }

      const mapped: Student[] = Array.isArray(rawStudents)
        ? rawStudents.map((student: any) => {
            const studentResults = resultsByStudent.get(student.id) || []
            const percentages = studentResults
              .map(result => Number(result.percentage) || 0)
            const averageScore = percentages.length
              ? Math.round(percentages.reduce((sum, value) => sum + value, 0) / percentages.length)
              : 0
            const latestResult = studentResults
              .map(result => result.completed_at)
              .filter((value): value is string => Boolean(value))
              .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]

            return {
              ...student,
              quizzesCompleted: studentResults.length,
              averageScore,
              lastActive: latestResult ? new Date(latestResult).toLocaleDateString() : '-',
            }
          })
        : []

      setStudents(mapped)
      const allResults = Array.isArray(results) ? results : []
      setTotalResults(allResults.length)
      setOverallAverage(
        allResults.length
          ? Math.round(
              allResults.reduce(
                (sum: number, result: any) => sum + (Number(result.percentage) || 0),
                0
              ) / allResults.length
            )
          : 0
      )
    } catch (error) {
      console.error('Error fetching students:', error)
      setStudents([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  const filteredStudents = students.filter(student => {
    const term = searchTerm.toLowerCase()
    return (
      student.name.toLowerCase().includes(term) ||
      student.email.toLowerCase().includes(term) ||
      (student.student_id || '').toLowerCase().includes(term)
    )
  })

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      <PageHeader title="Students" actions={<Link href="/admin/upload" className="btn-primary">Upload students</Link>} />
      <Figures items={[
        { label: 'Students', value: students.length },
        { label: 'Quizzes completed', value: totalResults },
        { label: 'Average score', value: totalResults ? `${overallAverage}%` : '–' },
      ]} />

      {students.length === 0 ? (
        <EmptyState title="No students yet" action={<Link href="/admin/upload" className="btn-primary">Upload students</Link>}>
          Upload a spreadsheet with a name and email for each student.
        </EmptyState>
      ) : (
        <>
          <SearchInput label="Search by name, email or ID" value={searchTerm} onChange={setSearchTerm} />
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Student</th><th>Student ID</th><th>Notes</th><th>Quizzes</th><th>Average</th><th>Last active</th></tr></thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td><p className="font-bold">{student.name}</p><p className="text-muted">{student.email}</p></td>
                    <td className="num">{student.student_id || '–'}</td>
                    <td>{student.data || '–'}</td>
                    <td className="num">{student.quizzesCompleted}</td>
                    <td>{student.quizzesCompleted > 0 ? <Badge tone={scoreTone(student.averageScore)}>{student.averageScore}%</Badge> : '–'}</td>
                    <td className="num">{student.lastActive === '-' ? '–' : student.lastActive}</td>
                  </tr>
                ))}
                {filteredStudents.length === 0 && <tr><td colSpan={6} className="text-muted">No student matches “{searchTerm}”.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
