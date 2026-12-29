'use client'

import { Badge, EmptyState, PageHeader, Spinner } from '@/components/ui'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { superAPI } from '@/lib/api'

interface Professor {
  id: string
  name: string
  email: string
  status: 'pending' | 'approved' | 'rejected'
  email_verified: boolean
  created_at: string
}

export default function ProfessorsPage() {
  const [professors, setProfessors] = useState<Professor[] | null>(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    superAPI
      .listProfessors()
      .then((response) => setProfessors(response.data))
      .catch((err) => setError(err.response?.data?.detail || 'Could not load professors'))
  }, [])

  const decide = async (id: string, decision: 'approve' | 'reject') => {
    setBusyId(id)
    try {
      const response = await superAPI.decide(id, decision)
      setProfessors((list) => list!.map((p) => (p.id === id ? response.data : p)))
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Action failed')
    } finally {
      setBusyId('')
    }
  }

  if (error) return <EmptyState title="Can't show professors">{error}</EmptyState>
  if (!professors) return <Spinner />

  // Waiting for a decision first.
  const sorted = [...professors].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))

  return (
    <div className="space-y-6">
      <PageHeader title="Professors" description="Approve who can use the system. Suspending signs them out at once." />
      {sorted.length === 0 ? (
        <EmptyState title="No sign-ups yet">New professor accounts appear here for approval.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Professor</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {sorted.map((professor) => (
                <tr key={professor.id}>
                  <td><p className="font-bold">{professor.name}</p><p className="text-muted">{professor.email}</p></td>
                  <td>
                    {!professor.email_verified ? <Badge>Email not verified</Badge>
                      : professor.status === 'approved' ? <Badge tone="pass">Approved</Badge>
                      : professor.status === 'pending' ? <Badge tone="wait">Waiting for you</Badge>
                      : <Badge tone="fail">Not approved</Badge>}
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      {professor.status !== 'approved' && (
                        <button onClick={() => decide(professor.id, 'approve')} disabled={!professor.email_verified || busyId === professor.id} className="btn-primary">Approve</button>
                      )}
                      {professor.status !== 'rejected' && (
                        <button onClick={() => decide(professor.id, 'reject')} disabled={busyId === professor.id} className="btn-danger">
                          {professor.status === 'approved' ? 'Suspend' : 'Reject'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
