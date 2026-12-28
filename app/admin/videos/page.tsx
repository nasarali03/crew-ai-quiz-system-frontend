'use client'

import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { 
  VideoCameraIcon, 
  PlayIcon,
  ClockIcon,
  ChartBarIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  TrophyIcon
} from '@heroicons/react/24/outline'

interface VideoTranscript {
  id: string
  transcript: string
  word_count: number
  duration: number
  topic_coverage: number
  evaluation?: Record<string, unknown> | null
  created_at: string
}

interface VideoRanking {
  rank: number
  student_name: string
  student_email: string
  topic_coverage: number
  video_url: string
  submitted_at: string
}

interface VideoRankings {
  total_submissions: number
  rankings: VideoRanking[]
  winners: VideoRanking[]
}

interface VideoSubmission {
  id: string
  student_name: string
  student_email: string
  video_url: string
  topic: string
  is_processed: boolean
  submitted_at: string
  transcript?: VideoTranscript
}

export default function VideosPage() {
  const [submissions, setSubmissions] = useState<VideoSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [finalizingRanking, setFinalizingRanking] = useState(false)
  const [rankingLoading, setRankingLoading] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<VideoSubmission | null>(null)
  const [rankings, setRankings] = useState<VideoRankings | null>(null)
  const [rankingOpen, setRankingOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState<'all' | 'processed' | 'pending'>('all')

  const fetchSubmissions = async () => {
    try {
      setLoading(true)
      const response = await adminFetch('/api/video/submissions')
      if (response.ok) {
        const data = await response.json()
        const mapped: VideoSubmission[] = Array.isArray(data)
          ? data.map((submission: any) => ({
              ...submission,
              student_name:
                submission.student_name ?? submission.student?.name ?? 'Unknown Student',
              student_email:
                submission.student_email ?? submission.student?.email ?? '',
            }))
          : []

        // Load transcripts for processed submissions so coverage is visible in the table
        const enriched = await Promise.all(
          mapped.map(async (submission) => {
            if (!submission.is_processed) return submission
            try {
              const transcriptResponse = await adminFetch(
                `/api/video/submission/${encodeURIComponent(submission.id)}/transcript`
              )
              if (transcriptResponse.ok) {
                const transcript = await transcriptResponse.json()
                return { ...submission, transcript }
              }
            } catch {
              // Transcript is optional; leave it undefined if unavailable
            }
            return submission
          })
        )

        setSubmissions(enriched)
      } else {
        console.error('Failed to fetch video submissions')
        setSubmissions([])
      }
    } catch (error) {
      console.error('Error fetching submissions:', error)
      setSubmissions([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSubmissions()
  }, [])

  const handleProcessVideos = async () => {
    setProcessing(true)
    try {
      const response = await adminFetch('/api/video/process-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(result?.detail || 'Failed to process videos')
      }
      toast.success(result?.message || 'Video processing complete')
      await fetchSubmissions()
    } catch (error) {
      console.error('Error processing videos:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to process videos')
    } finally {
      setProcessing(false)
    }
  }

  const fetchRankings = async () => {
    setRankingLoading(true)
    try {
      const response = await adminFetch('/api/video/rankings')
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(result?.detail || 'Failed to load rankings')
      }
      setRankings({
        total_submissions: result?.total_submissions || 0,
        rankings: Array.isArray(result?.rankings) ? result.rankings : [],
        winners: Array.isArray(result?.winners) ? result.winners : [],
      })
      setSelectedSubmission(null)
      setRankingOpen(true)
    } catch (error) {
      console.error('Error loading rankings:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to load rankings')
    } finally {
      setRankingLoading(false)
    }
  }

  const handleFinalRanking = async () => {
    setFinalizingRanking(true)
    try {
      const response = await adminFetch('/api/video/final-ranking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(result?.detail || 'Failed to run final ranking')
      }
      if (result?.success === false) {
        toast.error(result?.message || 'Final ranking could not be completed')
      } else {
        toast.success(result?.message || 'Final ranking completed')
      }
      await fetchRankings()
    } catch (error) {
      console.error('Error running final ranking:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to run final ranking')
    } finally {
      setFinalizingRanking(false)
    }
  }

  const filteredSubmissions = submissions.filter(submission => {
    const matchesSearch = 
      submission.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      submission.student_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      submission.topic.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesFilter = 
      filter === 'all' || 
      (filter === 'processed' && submission.is_processed) ||
      (filter === 'pending' && !submission.is_processed)
    
    return matchesSearch && matchesFilter
  })

  const getCoverageColor = (coverage: number) => {
    if (coverage >= 0.8) return 'text-green-600 bg-green-100'
    if (coverage >= 0.6) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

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
          <h1 className="text-2xl font-bold text-gray-900">Video Submissions</h1>
          <p className="text-gray-600">Monitor and evaluate student video submissions</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchRankings}
            disabled={rankingLoading}
            className="btn-secondary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {rankingLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                Loading...
              </>
            ) : (
              <>
                <TrophyIcon className="h-5 w-5 mr-2" />
                View Rankings
              </>
            )}
          </button>
          <button
            onClick={handleProcessVideos}
            disabled={processing}
            className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              <>
                <PlayIcon className="h-5 w-5 mr-2" />
                Process All Videos
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <VideoCameraIcon className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Submissions</p>
              <p className="text-2xl font-semibold text-gray-900">{submissions.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <PlayIcon className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Processed</p>
              <p className="text-2xl font-semibold text-gray-900">
                {submissions.filter(s => s.is_processed).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <ClockIcon className="h-8 w-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-semibold text-gray-900">
                {submissions.filter(s => !s.is_processed).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <ChartBarIcon className="h-8 w-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Coverage</p>
              <p className="text-2xl font-semibold text-gray-900">
                {submissions.filter(s => s.transcript).length > 0 ? 
                  Math.round(submissions.filter(s => s.transcript).reduce((sum, s) => sum + (s.transcript?.topic_coverage || 0), 0) / submissions.filter(s => s.transcript).length * 100) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex-1 max-w-lg">
              <div className="relative">
                <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search students or topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <FunnelIcon className="h-5 w-5 text-gray-400" />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as any)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="all">All Videos</option>
                  <option value="processed">Processed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Submissions Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Topic
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Video
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Coverage
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSubmissions.map((submission) => (
                <tr key={submission.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                        <span className="text-primary-600 font-semibold">
                          {submission.student_name.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {submission.student_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {submission.student_email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {submission.topic}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <a
                      href={submission.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:text-primary-800 flex items-center"
                    >
                      <PlayIcon className="h-4 w-4 mr-1" />
                      Watch Video
                    </a>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      submission.is_processed 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {submission.is_processed ? 'Processed' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {submission.transcript ? (
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCoverageColor(submission.transcript.topic_coverage)}`}>
                        {Math.round(submission.transcript.topic_coverage * 100)}%
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(submission.submitted_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => {
                        if (submission.transcript) {
                          setRankingOpen(false)
                          setSelectedSubmission(submission)
                        } else {
                          toast.error(
                            submission.is_processed
                              ? 'Transcript not available for this submission'
                              : 'Video has not been processed yet'
                          )
                        }
                      }}
                      className="text-primary-600 hover:text-primary-900"
                      title="View transcript"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredSubmissions.length === 0 && (
          <div className="text-center py-12">
            <VideoCameraIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No video submissions found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || filter !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'No video submissions available yet'
              }
            </p>
          </div>
        )}
      </div>

      {rankingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div className="flex items-center">
                <TrophyIcon className="h-6 w-6 text-yellow-500 mr-2" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Final Video Rankings</h3>
                  <p className="text-sm text-gray-500">
                    {rankings?.total_submissions || 0} processed video submissions
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRankingOpen(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close rankings"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-6 p-6">
              {rankings && rankings.winners.length > 0 && (
                <div>
                  <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                    Winners
                  </h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {rankings.winners.map((winner) => (
                      <div key={`${winner.rank}-${winner.student_email}`} className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-yellow-800">#{winner.rank}</span>
                          <TrophyIcon className="h-5 w-5 text-yellow-600" />
                        </div>
                        <p className="mt-2 font-medium text-gray-900">{winner.student_name}</p>
                        <p className="text-sm text-gray-600">{winner.student_email}</p>
                        <p className="mt-2 text-sm font-semibold text-green-700">
                          {Math.round((winner.topic_coverage || 0) * 100)}% topic coverage
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rankings && rankings.rankings.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Rank</th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Student</th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Topic Coverage</th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {rankings.rankings.map((ranking) => (
                        <tr key={`${ranking.rank}-${ranking.student_email}`}>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            #{ranking.rank}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="font-medium text-gray-900">{ranking.student_name}</div>
                            <div className="text-gray-500">{ranking.student_email}</div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {Math.round((ranking.topic_coverage || 0) * 100)}%
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">
                            {ranking.submitted_at
                              ? new Date(ranking.submitted_at).toLocaleString()
                              : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-8 text-center">
                  <TrophyIcon className="mx-auto mb-3 h-12 w-12 text-gray-300" />
                  <h4 className="text-base font-medium text-gray-900">No ranked videos yet</h4>
                  <p className="mt-1 text-sm text-gray-600">
                    Process video submissions to generate transcripts and rankings.
                  </p>
                </div>
              )}

              <div className="flex justify-end border-t border-gray-200 pt-4">
                <button
                  onClick={handleFinalRanking}
                  disabled={finalizingRanking}
                  className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {finalizingRanking ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Running Final Ranking...
                    </>
                  ) : (
                    'Run Final Ranking & Notify Winners'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedSubmission?.transcript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Video Transcript</h3>
                <p className="text-sm text-gray-500">
                  {selectedSubmission.student_name} — {selectedSubmission.topic}
                </p>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close transcript"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase text-gray-500">Words</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {selectedSubmission.transcript.word_count}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase text-gray-500">Duration</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {selectedSubmission.transcript.duration}s
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase text-gray-500">Topic Coverage</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {Math.round(selectedSubmission.transcript.topic_coverage * 100)}%
                  </p>
                </div>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-gray-900">Transcript</h4>
                <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                  {selectedSubmission.transcript.transcript || 'No transcript text available.'}
                </p>
              </div>
              {selectedSubmission.transcript.evaluation && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-gray-900">Evaluation</h4>
                  <pre className="overflow-auto rounded-lg bg-gray-50 p-4 text-xs text-gray-700">
                    {JSON.stringify(selectedSubmission.transcript.evaluation, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
