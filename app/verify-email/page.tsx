'use client'

import { Sheet } from '@/components/ui'
import { FormEvent, Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { authAPI } from '@/lib/api'

function VerifyEmailForm() {
  const token = useSearchParams().get('token') || ''
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    try {
      const response = await authAPI.verifyEmail(token, password)
      toast.success(
        response.data.status === 'approved'
          ? 'Email verified. You can sign in now.'
          : 'Email verified. You can sign in once an administrator approves your account.',
        { duration: 8000 }
      )
      router.push('/admin/login')
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="password" className="label">Password you signed up with</label>
        <input id="password" type="password" required autoComplete="current-password" className="input-field" value={password} onChange={(event) => setPassword(event.target.value)} />
        {!token && <p className="error-text">This link is incomplete. Open it again from your email.</p>}
      </div>
      <button type="submit" disabled={loading || !token} className="btn-primary w-full">
        {loading ? 'Verifying…' : 'Verify email'}
      </button>
    </form>
  )
}

export default function VerifyEmailPage() {
  return (
    <Sheet title="Verify your email" footer={<Link href="/admin/login" className="link">Back to sign in</Link>}>
      <Suspense>
        <VerifyEmailForm />
      </Suspense>
    </Sheet>
  )
}
