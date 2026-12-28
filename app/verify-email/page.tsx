'use client'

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
    <form onSubmit={onSubmit} className="bg-white rounded-lg shadow-md p-8 space-y-6">
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
          Enter the password you signed up with
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          className="input-field"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <button type="submit" disabled={loading || !token} className="btn-primary w-full disabled:opacity-50">
        {loading ? 'Verifying...' : 'Verify email'}
      </button>
      <p className="text-center text-sm text-gray-600">
        <Link href="/admin/login" className="font-medium text-primary-600">Back to sign in</Link>
      </p>
    </form>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 text-center">Verify your email</h1>
        <Suspense>
          <VerifyEmailForm />
        </Suspense>
      </div>
    </div>
  )
}
