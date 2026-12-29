'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()
  const [code, setCode] = useState('')

  const openQuiz = (event: FormEvent) => {
    event.preventDefault()
    // Accept either the code or the whole link from the email.
    const token = code.trim().replace(/\/+$/, '').split('/').pop()
    if (token) router.push(`/quiz/${encodeURIComponent(token)}`)
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4">
      <header className="flex items-center justify-between border-b-2 border-ink py-4">
        <span className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="bubble bubble-filled">Q</span> Quiz System
        </span>
        <Link href="/admin/login" className="link">Professor sign in</Link>
      </header>

      <main className="grid flex-1 items-center gap-12 py-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="text-4xl sm:text-5xl">Ready for your quiz?</h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Open the link in your invitation email, or paste it here.
          </p>
          <form onSubmit={openQuiz} className="mt-6 flex max-w-md flex-wrap gap-2">
            <input
              aria-label="Invitation link or code"
              className="input-field flex-1"
              placeholder="Invitation link or code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <button type="submit" disabled={!code.trim()} className="btn-primary">Open quiz</button>
          </form>
          <p className="mt-6 text-muted">
            Finished a quiz and been asked for a video? <Link href="/video-submit" className="link">Submit your video</Link>
          </p>
        </div>

        {/* Decorative answer sheet */}
        <div aria-hidden="true" className="panel hidden rotate-1 space-y-4 border-t-4 border-t-ink p-8 md:block">
          {[1, 2, 0, 3, 1].map((picked, row) => (
            <div key={row} className="flex items-center gap-4">
              <span className="num w-5 font-bold">{row + 1}</span>
              {['A', 'B', 'C', 'D'].map((letter, i) => (
                <span key={letter} className={`bubble ${i === picked ? 'bubble-filled' : ''}`}>{letter}</span>
              ))}
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-line py-6 text-sm text-muted">
        Teaching a class? <Link href="/admin/register" className="link">Create a professor account</Link>
      </footer>
    </div>
  )
}
