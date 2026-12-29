'use client'

import { Figures, PageHeader, Spinner } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { adminAPI, authAPI } from '@/lib/api'

interface DashboardStats {
  totalStudents: number
  totalQuizzes: number
  activeQuizzes: number
  inactiveQuizzes: number
  pendingVideos: number
  processedVideos: number
}

interface RecentActivity {
  id: string
  type: 'quiz_created' | 'student_uploaded' | 'quiz_completed' | 'video_submitted'
  title: string
  timestamp: string
  status: 'success' | 'pending' | 'error'
}

export default function AdminDashboard() {
  const [admin, setAdmin] = useState<any>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalQuizzes: 0,
    activeQuizzes: 0,
    inactiveQuizzes: 0,
    pendingVideos: 0,
    processedVideos: 0
  })
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Fetch current admin profile
      try {
        const meResponse = await authAPI.getMe()
        setAdmin(meResponse.data)
      } catch {
        setAdmin(null)
      }

      // Fetch students data
      const studentsResponse = await adminAPI.getStudents()
      const students = studentsResponse.data || []
      
      // Fetch quizzes data
      const quizzesResponse = await adminAPI.getQuizzes()
      const quizzes = quizzesResponse.data || []
      
      // Fetch video submissions
      const videosResponse = await adminFetch('/api/video/submissions')
      const videos = videosResponse.ok ? await videosResponse.json() : []
      const videoList = Array.isArray(videos) ? videos : []
      
      // Calculate stats
      const totalStudents = students.length
      const totalQuizzes = quizzes.length
      const activeQuizzes = quizzes.filter((q: any) => q.is_active).length
      // The backend tracks quiz activation only (there is no 'completed' status)
      const inactiveQuizzes = quizzes.filter((q: any) => !q.is_active).length
      const pendingVideos = videoList.filter((v: any) => !v.is_processed).length
      const processedVideos = videoList.filter((v: any) => v.is_processed).length
      
      setStats({
        totalStudents,
        totalQuizzes,
        activeQuizzes,
        inactiveQuizzes,
        pendingVideos,
        processedVideos
      })
      
      // Generate recent activity from actual data
      const recentActivity = [
        ...quizzes.slice(0, 2).map((quiz: any) => ({
          id: `quiz-${quiz.id}`,
          type: 'quiz_created' as const,
          title: quiz.title,
          timestamp: new Date(quiz.created_at).toLocaleString(),
          status: 'success' as const
        })),
        ...students.slice(0, 1).map((student: any) => ({
          id: `student-${student.id}`,
          type: 'student_uploaded' as const,
          title: `${students.length} students uploaded`,
          timestamp: new Date(student.created_at).toLocaleString(),
          status: 'success' as const
        })),
        ...videoList.slice(0, 1).map((video: any) => ({
          id: `video-${video.id}`,
          type: 'video_submitted' as const,
          title: `${videoList.length} video submissions received`,
          timestamp: new Date(video.submitted_at || video.created_at).toLocaleString(),
          status: video.is_processed ? 'success' as const : 'pending' as const
        }))
      ].slice(0, 4)
      
      setRecentActivity(recentActivity)
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      // Fallback to dummy data if API fails
      setStats({
        totalStudents: 0,
        totalQuizzes: 0,
        activeQuizzes: 0,
        inactiveQuizzes: 0,
        pendingVideos: 0,
        processedVideos: 0
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Fetch dashboard data
    fetchDashboardData()
  }, [])

  if (loading) return <Spinner />

  // What needs the professor next, most useful first.
  const todo = [
    stats.totalStudents === 0 && { text: 'Add your students', detail: 'Upload a spreadsheet with names and emails.', href: '/admin/upload', action: 'Upload students' },
    stats.totalQuizzes === 0 && { text: 'Create your first quiz', detail: 'Give a topic and the questions are written for you.', href: '/admin/create-quiz', action: 'Create quiz' },
    stats.pendingVideos > 0 && { text: `${stats.pendingVideos} video${stats.pendingVideos === 1 ? '' : 's'} waiting to be processed`, detail: 'Processing scores each transcript against its topic.', href: '/admin/videos', action: 'Review videos' },
  ].filter(Boolean) as { text: string; detail: string; href: string; action: string }[]

  return (
    <div className="space-y-8">
      <PageHeader
        title={admin?.name ? `Hello, ${admin.name}` : 'Overview'}
        actions={<Link href="/admin/create-quiz" className="btn-primary">Create quiz</Link>}
      />

      <Figures items={[
        { label: 'Students', value: stats.totalStudents },
        { label: 'Active quizzes', value: stats.activeQuizzes },
        { label: 'Inactive quizzes', value: stats.inactiveQuizzes },
        { label: 'Videos waiting', value: stats.pendingVideos },
        { label: 'Videos processed', value: stats.processedVideos },
      ]} />

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3">To do</h2>
          <div className="panel divide-y divide-line">
            {todo.length === 0 && <p className="p-5 text-muted">Nothing is waiting for you.</p>}
            {todo.map((item) => (
              <div key={item.text} className="flex flex-wrap items-center gap-3 p-5">
                <div className="min-w-48 flex-1">
                  <p className="font-bold">{item.text}</p>
                  <p className="text-sm text-muted">{item.detail}</p>
                </div>
                <Link href={item.href} className="btn-secondary">{item.action}</Link>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3">Recent activity</h2>
          <ul className="panel divide-y divide-line">
            {recentActivity.length === 0 && <li className="p-5 text-muted">Quizzes, uploads and videos will show here.</li>}
            {recentActivity.map((activity) => (
              <li key={activity.id} className="flex items-baseline justify-between gap-4 p-5">
                <span className="font-bold">{activity.title}</span>
                <span className="num shrink-0 text-sm text-muted">{activity.timestamp}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
