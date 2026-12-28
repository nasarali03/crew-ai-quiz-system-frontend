'use client'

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-gray-600">Manage your student roster and track their progress</p>
        </div>
        <Link
          href="/admin/upload"
          className="btn-primary"
        >
          Upload Students
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Students</h3>
          <p className="text-3xl font-bold text-blue-600">{students.length}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Quizzes Completed</h3>
          <p className="text-3xl font-bold text-green-600">{totalResults}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Average Score</h3>
          <p className="text-3xl font-bold text-purple-600">{overallAverage}%</p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow p-6">
        <input
          type="text"
          placeholder="Search students by name, email, or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field"
        />
      </div>

      {/* Students List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Student List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quizzes
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Average Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Active
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-medium">
                          {student.name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{student.name}</div>
                        <div className="text-sm text-gray-500">{student.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.student_id || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.data || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.quizzesCompleted}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.quizzesCompleted > 0 ? `${student.averageScore}%` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {student.lastActive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 mb-2">No students found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm
                ? 'Try adjusting your search terms'
                : 'Upload an Excel file to add students to the roster'}
            </p>
            {!searchTerm && (
              <Link href="/admin/upload" className="btn-primary">
                Upload Students
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
