import type { Metadata } from 'next'
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/lib/auth-context'

// Atkinson Hyperlegible keeps timed questions easy to read.
const body = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-body' })
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })

export const metadata: Metadata = {
  title: 'Quiz System',
  description: 'Create quizzes, invite students and review their results',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body className="font-sans">
        <AuthProvider>{children}</AuthProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: { background: '#1B2340', color: '#fff', borderRadius: 6 },
            error: { duration: 6000 },
          }}
        />
      </body>
    </html>
  )
}
