'use client'

import { Badge, EmptyState, Figures, Modal, PageHeader, SearchInput, Spinner, Tabs, scoreTone } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'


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

  if (loading) return <Spinner />

  const processed = submissions.filter(s => s.is_processed).length
  const scored = submissions.filter(s => s.transcript)
  const averageCoverage = scored.length
    ? `${Math.round((scored.reduce((sum, s) => sum + (s.transcript?.topic_coverage || 0), 0) / scored.length) * 100)}%`
    : '–'
  const percent = (value: number) => Math.round((value || 0) * 100)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Videos"
        description="Coverage is how much of the topic a student's transcript addresses."
        actions={
          <>
            <button onClick={fetchRankings} disabled={rankingLoading} className="btn-secondary">{rankingLoading ? 'Loading…' : 'View rankings'}</button>
            <button onClick={handleProcessVideos} disabled={processing || submissions.length === processed} className="btn-primary">
              {processing ? 'Processing…' : 'Process waiting videos'}
            </button>
          </>
        }
      />
      <Figures items={[
        { label: 'Submitted', value: submissions.length },
        { label: 'Processed', value: processed },
        { label: 'Waiting', value: submissions.length - processed },
        { label: 'Average coverage', value: averageCoverage },
      ]} />

      {submissions.length === 0 ? (
        <EmptyState title="No videos yet">Videos students submit appear here.</EmptyState>
      ) : (
        <>
          <Tabs active={filter} onChange={setFilter} tabs={[{ id: 'all', label: 'All' }, { id: 'processed', label: 'Processed' }, { id: 'pending', label: 'Waiting' }]} />
          <SearchInput label="Search students or topics" value={searchTerm} onChange={setSearchTerm} />
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Student</th><th>Topic</th><th>Status</th><th>Coverage</th><th>Submitted</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {filteredSubmissions.map((submission) => (
                  <tr key={submission.id}>
                    <td><p className="font-bold">{submission.student_name}</p><p className="text-muted">{submission.student_email}</p></td>
                    <td>{submission.topic}</td>
                    <td><Badge tone={submission.is_processed ? 'pass' : 'wait'}>{submission.is_processed ? 'Processed' : 'Waiting'}</Badge></td>
                    <td>{submission.transcript ? <Badge tone={scoreTone(percent(submission.transcript.topic_coverage))}>{percent(submission.transcript.topic_coverage)}%</Badge> : '–'}</td>
                    <td className="num">{new Date(submission.submitted_at).toLocaleString()}</td>
                    <td>
                      <div className="flex justify-end gap-4">
                        <a href={submission.video_url} target="_blank" rel="noopener noreferrer" className="link">Watch</a>
                        {submission.transcript && (
                          <button onClick={() => { setRankingOpen(false); setSelectedSubmission(submission) }} className="link">Transcript</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredSubmissions.length === 0 && <tr><td colSpan={6} className="text-muted">No videos match.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {rankingOpen && (
        <Modal title="Video rankings" onClose={() => setRankingOpen(false)}>
          {rankings && rankings.rankings.length > 0 ? (
            <div className="table-wrap">
              <table className="table !min-w-0">
                <thead><tr><th>Rank</th><th>Student</th><th>Coverage</th></tr></thead>
                <tbody>
                  {rankings.rankings.map((ranking) => (
                    <tr key={`${ranking.rank}-${ranking.student_email}`}>
                      <td><span className={`bubble ${rankings.winners.some(w => w.student_email === ranking.student_email) ? '!bg-mark' : ''}`}>{ranking.rank}</span></td>
                      <td><p className="font-bold">{ranking.student_name}</p><p className="text-muted">{ranking.student_email}</p></td>
                      <td className="num">{percent(ranking.topic_coverage)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-muted">Nothing to rank yet. Process videos first.</p>
          )}
          <div className="flex justify-end">
            <button onClick={handleFinalRanking} disabled={finalizingRanking} className="btn-primary">
              {finalizingRanking ? 'Ranking…' : 'Run final ranking and email winners'}
            </button>
          </div>
        </Modal>
      )}

      {selectedSubmission?.transcript && (
        <Modal title={`${selectedSubmission.student_name}: ${selectedSubmission.topic}`} onClose={() => setSelectedSubmission(null)}>
          <Figures items={[
            { label: 'Words', value: selectedSubmission.transcript.word_count },
            { label: 'Seconds', value: selectedSubmission.transcript.duration },
            { label: 'Coverage', value: `${percent(selectedSubmission.transcript.topic_coverage)}%` },
          ]} />
          <p className="whitespace-pre-wrap">{selectedSubmission.transcript.transcript || 'This video has no transcript text.'}</p>
          {selectedSubmission.transcript.evaluation && (
            <dl className="space-y-3 border-t border-line pt-4">
              {Object.entries(selectedSubmission.transcript.evaluation).map(([key, value]) => (
                <div key={key}>
                  <dt className="font-bold capitalize">{key.replace(/_/g, ' ')}</dt>
                  <dd className="text-muted">{Array.isArray(value) ? value.join(', ') || 'None' : String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Modal>
      )}
    </div>
  )
}
