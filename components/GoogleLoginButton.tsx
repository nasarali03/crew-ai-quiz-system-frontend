'use client'

import { useEffect, useState } from 'react'
import { authAPI } from '@/lib/api'
import toast from 'react-hot-toast'

interface GoogleLoginButtonProps {
  onSuccess: () => void
  onError: (error: string) => void
}

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_SCRIPT_SRC}"]`
    )

    if (existing) {
      if (window.google?.accounts?.oauth2) {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google OAuth script')),
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google OAuth script'))
    document.head.appendChild(script)
  })
}

export default function GoogleLoginButton({ onSuccess, onError }: GoogleLoginButtonProps) {
  const [loading, setLoading] = useState(false)

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  const isConfigured = Boolean(clientId && clientId !== 'your_google_client_id_here')

  useEffect(() => {
    if (isConfigured) {
      loadGoogleScript().catch(() => {
        // Errors are reported when the user attempts to sign in
      })
    }
  }, [isConfigured])

  const handleGoogleLogin = async () => {
    setLoading(true)
    try {
      // Check if Google Client ID is configured
      if (!isConfigured || !clientId) {
        onError('Google OAuth not configured. Please set up Google OAuth credentials in .env.local file.')
        setLoading(false)
        return
      }

      await loadGoogleScript()

      if (!window.google?.accounts?.oauth2) {
        throw new Error('Google OAuth is unavailable')
      }

      // Request an OAuth 2.0 access token, which the backend verifies
      // against Google's userinfo endpoint.
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: async (tokenResponse: any) => {
          try {
            if (tokenResponse?.error) {
              throw new Error(tokenResponse.error_description || tokenResponse.error)
            }

            const accessToken = tokenResponse?.access_token
            if (!accessToken) {
              throw new Error('Google did not return an access token')
            }

            const result = await authAPI.googleLogin(accessToken)
            const { access_token } = result.data

            localStorage.setItem('admin_token', access_token)
            toast.success('Google login successful!')
            onSuccess()
          } catch (error: any) {
            console.error('Google login error:', error)
            onError(error.response?.data?.detail || error.message || 'Google login failed')
          } finally {
            setLoading(false)
          }
        },
        error_callback: (error: any) => {
          console.error('Google OAuth error:', error)
          const message =
            error?.type === 'popup_closed'
              ? 'Google sign-in was cancelled'
              : error?.message || 'Google login failed'
          onError(message)
          setLoading(false)
        },
      })

      tokenClient.requestAccessToken({ prompt: 'select_account' })
    } catch (error) {
      console.error('Google login error:', error)
      onError(error instanceof Error ? error.message : 'Failed to load Google OAuth. Please try again.')
      setLoading(false)
    }
  }

  if (!isConfigured) {
    return (
      <div className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-gray-50 text-sm font-medium text-gray-500">
        <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Google OAuth (Not Configured)
      </div>
    )
  }

  return (
    <button
      onClick={handleGoogleLogin}
      disabled={loading}
      className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
          Signing in with Google...
        </>
      ) : (
        <>
          <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </>
      )}
    </button>
  )
}

// Extend Window interface for Google OAuth
declare global {
  interface Window {
    google: any
  }
}
