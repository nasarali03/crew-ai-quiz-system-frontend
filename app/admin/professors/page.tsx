'use client'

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

  if (error) return <p className="text-red-600">{error}</p>
  if (!professors) return <p className="text-gray-600">Loading...</p>

  // Waiting for a decision first.
  const sorted = [...professors].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Professors</h1>
      {sorted.length === 0 ? (
        <p className="text-gray-600">No professors have signed up yet.</p>
      ) : (
        <ul className="bg-white rounded-lg shadow divide-y divide-gray-200">
          {sorted.map((professor) => (
            <li key={professor.id} className="flex flex-wrap items-center gap-3 px-6 py-4">
              <div className="flex-1 min-w-48">
                <p className="font-medium text-gray-900">{professor.name}</p>
                <p className="text-sm text-gray-500">{professor.email}</p>
              </div>
              <span className="text-sm text-gray-600">
                {professor.email_verified ? professor.status : 'email not verified'}
              </span>
              {professor.status !== 'approved' && (
                <button
                  onClick={() => decide(professor.id, 'approve')}
                  disabled={!professor.email_verified || busyId === professor.id}
                  className="btn-primary disabled:opacity-50"
                >
                  Approve
                </button>
              )}
              {professor.status !== 'rejected' && (
                <button
                  onClick={() => decide(professor.id, 'reject')}
                  disabled={busyId === professor.id}
                  className="btn-secondary disabled:opacity-50"
                >
                  {professor.status === 'approved' ? 'Suspend' : 'Reject'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
