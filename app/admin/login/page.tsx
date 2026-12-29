'use client'

import { Sheet } from '@/components/ui'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import Link from 'next/link'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { authAPI } from '@/lib/api'
import GoogleLoginButton from '@/components/GoogleLoginButton'

interface LoginForm {
  email: string
  password: string
}

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [unverifiedEmail, setUnverifiedEmail] = useState('')
  const router = useRouter()

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginForm>()

  useEffect(() => {
    // Check if already logged in by checking localStorage directly
    const token = localStorage.getItem('admin_token')
    if (token) {
      router.push('/admin')
    }
  }, [router])

  console.log('Login page rendering')

  const onSubmit = async (data: LoginForm) => {
    setLoading(true)
    setUnverifiedEmail('')
    try {
      console.log('🔐 Attempting login for:', data.email)
      
      const response = await authAPI.login(data.email, data.password)
      const { access_token } = response.data
      
      // Store token in localStorage
      localStorage.setItem('admin_token', access_token)
      
      console.log('✅ Login successful')
      toast.success('Login successful!')
      
      // Redirect to admin dashboard
      router.push('/admin')
    } catch (error: any) {
      console.error('❌ Login error:', error)
      
      let errorMessage = 'Login failed'
      if (error.response?.status === 401) {
        errorMessage = 'Invalid email or password'
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail
      } else if (error.message) {
        errorMessage = error.message
      }
      
      if (errorMessage.startsWith('Verify your email')) setUnverifiedEmail(data.email)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const resendVerification = async () => {
    try {
      const response = await authAPI.resendVerification(unverifiedEmail)
      toast.success(response.data.message)
      setUnverifiedEmail('')
    } catch {
      toast.error('Could not send the email')
    }
  }

  const handleGoogleSuccess = () => {
    console.log('✅ Google login successful')
    toast.success('Google login successful!')
    router.push('/admin')
  }

  const handleGoogleError = (error: string) => {
    console.error('❌ Google login error:', error)
    toast.error(error)
  }

  return (
    <Sheet
      title="Professor sign in"
      footer={<>New here? <Link href="/admin/register" className="link">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input-field"
            {...register('email', {
              required: 'Enter your email',
              pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Enter a valid email address' },
            })}
          />
          {errors.email && <p className="error-text">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="input-field pr-11"
              {...register('password', { required: 'Enter your password' })}
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 px-3 text-muted">
              {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
            </button>
          </div>
          {errors.password && <p className="error-text">{errors.password.message}</p>}
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      {unverifiedEmail && (
        <button type="button" onClick={resendVerification} className="btn-quiet mt-3 w-full">
          Resend verification email
        </button>
      )}

      <div className="mt-6 border-t border-line pt-6 empty:hidden">
        <GoogleLoginButton onSuccess={handleGoogleSuccess} onError={handleGoogleError} />
      </div>
    </Sheet>
  )
}
