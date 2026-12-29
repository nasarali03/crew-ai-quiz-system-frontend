'use client'

import { Sheet } from '@/components/ui'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import Link from 'next/link'
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { authAPI } from '@/lib/api'

interface RegisterForm {
  name: string
  email: string
  password: string
  confirmPassword: string
}

export default function AdminRegisterPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm<RegisterForm>()

  const password = watch('password')

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true)
    try {
      console.log('📝 Registering admin:', data.email)
      
      await authAPI.register({
        name: data.name,
        email: data.email,
        password: data.password
      })
      
      console.log('✅ Registration successful')
      toast.success('Check your email to verify your account.', { duration: 8000 })
      router.push('/admin/login')
    } catch (error: any) {
      console.error('❌ Registration error:', error)
      
      let errorMessage = 'Registration failed'
      if (typeof error.response?.data?.detail === 'string') {
        errorMessage = error.response.data.detail
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const passwordField = (id: 'password' | 'confirmPassword', label: string, visible: boolean, toggle: () => void, rules: object) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} autoComplete="new-password" className="input-field pr-11" {...register(id, rules)} />
        <button type="button" onClick={toggle} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 px-3 text-muted">
          {visible ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
        </button>
      </div>
      {errors[id] && <p className="error-text">{errors[id]?.message}</p>}
    </div>
  )

  return (
    <Sheet
      title="Create a professor account"
      description="Verify your email, then an administrator approves the account."
      footer={<>Already have an account? <Link href="/admin/login" className="link">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" autoComplete="name" className="input-field" {...register('name', { required: 'Enter your name' })} />
          {errors.name && <p className="error-text">{errors.name.message}</p>}
        </div>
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
        {passwordField('password', 'Password (8 characters or more)', showPassword, () => setShowPassword(!showPassword), {
          required: 'Choose a password',
          minLength: { value: 8, message: 'Use at least 8 characters' },
          maxLength: { value: 72, message: 'Use 72 characters or fewer' },
        })}
        {passwordField('confirmPassword', 'Repeat password', showConfirmPassword, () => setShowConfirmPassword(!showConfirmPassword), {
          required: 'Repeat your password',
          validate: (value: string) => value === password || 'The passwords do not match',
        })}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </Sheet>
  )
}
