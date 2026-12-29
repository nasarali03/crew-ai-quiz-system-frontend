'use client'

import toast from 'react-hot-toast'
import { Badge, EmptyState, Figures, Modal, PageHeader, SearchInput, Spinner } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import Link from 'next/link'


interface QuizInvitation {
  id: string
  quiz_title: string
  student_name: string
  student_email: string
  token: string
  is_used: boolean
  sent_at: string
  quiz_link: string
}

interface QuizSummary {
  id: string
  title: string
}

export default function InvitationsPage() {
  const [invitations, setInvitations] = useState<QuizInvitation[]>([])
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedQuiz, setSelectedQuiz] = useState<string>('all')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [quizToSend, setQuizToSend] = useState('')
  const [sending, setSending] = useState(false)

  const fetchQuizzes = async () => {
    try {
      const response = await adminFetch('/api/admin/quizzes')
      if (response.ok) {
        const data = await response.json()
        setQuizzes(Array.isArray(data) ? data : [])
      }
    } catch (error) {
      console.error('Error fetching quizzes:', error)
    }
  }

  const fetchInvitations = async () => {
    try {
      setLoading(true)
      console.log('🔍 Fetching invitations...')
      const response = await adminFetch('/api/admin/invitations')
      if (response.ok) {
        const data = await response.json()
        console.log(`✅ Retrieved ${data.length} invitations`)
        setInvitations(data)
      } else {
        console.error('❌ Failed to fetch invitations:', response.status, response.statusText)
        setInvitations([])
      }
    } catch (error) {
      console.error('❌ Error fetching invitations:', error)
      setInvitations([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInvitations()
    fetchQuizzes()
  }, [])

  const filteredInvitations = invitations.filter(invitation => {
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      (invitation.student_name || '').toLowerCase().includes(term) ||
      (invitation.student_email || '').toLowerCase().includes(term) ||
      (invitation.quiz_title || '').toLowerCase().includes(term)
    
    const matchesQuiz = selectedQuiz === 'all' || invitation.quiz_title === selectedQuiz
    
    return matchesSearch && matchesQuiz
  })

  const uniqueQuizzes = [...new Set(invitations.map(i => i.quiz_title))]

  const sendInvitations = async (quizId: string) => {
    setSending(true)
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
          fetchInvitations()
          return
        }
        const sent = result?.invitations_sent || 0
        const failed = Array.isArray(result?.failed_invitations)
          ? result.failed_invitations.length
          : 0
        toast.success(`Sent ${sent} invitations.${failed ? ` ${failed} failed.` : ''}`)
        // Refresh the invitations list
        fetchInvitations()
      } else {
        console.error('❌ Failed to send invitations:', response.status, result)
        toast.error(result?.detail || result?.message || 'Failed to send invitations. Please try again.')
      }
    } catch (error) {
      console.error('❌ Error sending invitations:', error)
      toast.error('Error sending invitations. Please try again.')
    }
    setSending(false)
    setPickerOpen(false)
  }

  const resendInvitation = async (invitationId: string) => {
    try {
      console.log(`📧 Resending invitation ${invitationId}...`)
      const response = await adminFetch(`/api/admin/invitations/${invitationId}/resend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })
      
      if (response.ok) {
        const result = await response.json()
        console.log('✅ Invitation resent successfully:', result)
        // The backend only updates the timestamp; it does not email yet.
        toast('Marked as resent. No email goes out yet, so copy the link and send it yourself.')
        // Refresh the invitations list
        fetchInvitations()
      } else {
        const errorData = await response.json().catch(() => null)
        console.error('❌ Failed to resend invitation:', response.status, errorData)
        toast.error(errorData?.detail || 'Failed to resend invitation. Please try again.')
      }
    } catch (error) {
      console.error('❌ Error resending invitation:', error)
      toast.error('Error resending invitation. Please try again.')
    }
  }

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy. Open the link and copy it from the address bar.')
    }
  }

  if (loading) return <Spinner />

  const used = invitations.filter(i => i.is_used).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invitations"
        description="Each student gets a private link that works once."
        actions={<button onClick={() => setPickerOpen(true)} className="btn-primary">Send invitations</button>}
      />
      <Figures items={[
        { label: 'Sent', value: invitations.length },
        { label: 'Completed', value: used },
        { label: 'Not yet used', value: invitations.length - used },
        { label: 'Students', value: new Set(invitations.map(i => i.student_email)).size },
      ]} />

      {invitations.length === 0 ? (
        <EmptyState title="No invitations sent" action={<button onClick={() => setPickerOpen(true)} className="btn-primary">Send invitations</button>}>
          Pick a quiz that has questions, and every student is emailed a link.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <SearchInput label="Search students or quizzes" value={searchTerm} onChange={setSearchTerm} />
            <select aria-label="Filter by quiz" value={selectedQuiz} onChange={(e) => setSelectedQuiz(e.target.value)} className="input-field max-w-xs">
              <option value="all">All quizzes</option>
              {uniqueQuizzes.map(quiz => <option key={quiz} value={quiz}>{quiz}</option>)}
            </select>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Student</th><th>Quiz</th><th>Status</th><th>Sent</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {filteredInvitations.map((invitation) => (
                  <tr key={invitation.id}>
                    <td><p className="font-bold">{invitation.student_name}</p><p className="text-muted">{invitation.student_email}</p></td>
                    <td>{invitation.quiz_title}</td>
                    <td><Badge tone={invitation.is_used ? 'pass' : 'wait'}>{invitation.is_used ? 'Completed' : 'Not used'}</Badge></td>
                    <td className="num">
                      {invitation.sent_at && !Number.isNaN(new Date(invitation.sent_at).getTime()) ? new Date(invitation.sent_at).toLocaleString() : '–'}
                    </td>
                    <td>
                      <div className="flex justify-end gap-4">
                        <button onClick={() => copyLink(invitation.quiz_link)} className="link">Copy link</button>
                        <button onClick={() => resendInvitation(invitation.id)} className="link">Resend</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredInvitations.length === 0 && <tr><td colSpan={5} className="text-muted">No invitations match.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pickerOpen && (
        <Modal title="Send invitations" onClose={() => setPickerOpen(false)}>
          {quizzes.length === 0 ? (
            <p>You need a quiz first. <Link href="/admin/create-quiz" className="link">Create one</Link>.</p>
          ) : (
            <>
              <div>
                <label className="label" htmlFor="quiz">Quiz</label>
                <select id="quiz" value={quizToSend} onChange={(e) => setQuizToSend(e.target.value)} className="input-field">
                  <option value="">Choose a quiz</option>
                  {quizzes.map(quiz => <option key={quiz.id} value={quiz.id}>{quiz.title}</option>)}
                </select>
                <p className="hint">Every student is emailed. This takes about 10 seconds per student, so keep this tab open.</p>
              </div>
              <div className="flex justify-end">
                <button onClick={() => sendInvitations(quizToSend)} disabled={!quizToSend || sending} className="btn-primary">
                  {sending ? 'Sending…' : 'Email all students'}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
