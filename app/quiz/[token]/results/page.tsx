'use client'

import { Sheet, Spinner } from '@/components/ui'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'


interface AnswerReview {
  question_text: string
  student_answer: string
  correct_answer: string
  is_correct: boolean
}

interface QuizResult {
  id: string
  total_score: number
  total_questions: number
  percentage: number
  rank: number | null
  completed_at: string
  answers?: AnswerReview[]
  student?: {
    name: string
    email: string
  }
}

export default function QuizResultsPage() {
  const params = useParams()
  const token = params.token as string
  
  const [result, setResult] = useState<QuizResult | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchQuizResult = () => {
    try {
      setLoading(true)
      const stored = sessionStorage.getItem(`quiz_result_${token}`)
      if (stored) {
        setResult(JSON.parse(stored))
      } else {
        setResult(null)
      }
    } catch (error) {
      console.error('Error loading quiz result:', error)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchQuizResult()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  if (loading) return <div className="min-h-screen"><Spinner /></div>

  if (!result) {
    return (
      <Sheet title="Your score isn't here" description="Scores only stay in the tab you submitted from. Your professor still has your result.">
        <Link href="/" className="btn-secondary w-full">Go to the home page</Link>
      </Sheet>
    )
  }

  const qualified = result.percentage >= 80

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <section className="panel border-t-4 border-t-ink p-8 text-center">
        <h1>Quiz submitted</h1>
        <p className="num mt-4 font-display text-6xl font-bold">{Math.round(result.percentage)}%</p>
        <p className="mt-2 text-lg">{result.total_score} of {result.total_questions} correct</p>
        {result.rank !== null && <p className="mt-1 text-muted">Rank {result.rank}</p>}
      </section>

      {(result.answers?.length ?? 0) > 0 && (
        <section>
          <h2 className="mb-3">Your answers</h2>
          <ol className="panel divide-y divide-line">
            {result.answers?.map((answer, index) => (
              <li key={index} className="flex gap-4 p-5">
                <span className={`bubble text-white ${answer.is_correct ? '!border-pass !bg-pass' : '!border-fail !bg-fail'}`}>{index + 1}</span>
                <div>
                  <p className="font-bold">{answer.question_text}</p>
                  <p>You chose: {answer.student_answer} ({answer.is_correct ? 'correct' : 'incorrect'})</p>
                  {!answer.is_correct && <p className="text-pass">Correct answer: {answer.correct_answer}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {qualified && (
        <section className="rounded-lg bg-mark/40 p-6">
          <h2>You qualified for the video round</h2>
          <p className="mt-2">Record a short video on the quiz topic and submit its YouTube link.</p>
          <Link href="/video-submit" className="btn-primary mt-4">Submit your video</Link>
        </section>
      )}

      <p className="text-center"><Link href="/" className="link">Go to the home page</Link></p>
    </main>
  )
}
