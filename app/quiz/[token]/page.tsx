'use client'

import Link from 'next/link'
import { Figures, Sheet, Spinner } from '@/components/ui'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Countdown from 'react-countdown'

import toast from 'react-hot-toast'
import { quizAPI } from '@/lib/api'

interface Quiz {
  id: string
  title: string
  description: string
  topic: string
  time_per_question: number
  total_questions: number
}

interface Question {
  id: string
  question_text: string
  options: string[]
  time_limit: number
  order: number
}

interface QuizAnswer {
  question_id: string
  answer: string
  time_spent: number
}

export default function QuizPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<QuizAnswer[]>([])
  const [selectedAnswer, setSelectedAnswer] = useState<string>('')
  const [questionDeadline, setQuestionDeadline] = useState<number>(0)
  const [questionStartedAt, setQuestionStartedAt] = useState<number>(0)
  const [quizStarted, setQuizStarted] = useState(false)
  const [quizCompleted, setQuizCompleted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const fetchQuizData = async () => {
    try {
      console.log(`🔍 Fetching quiz data for token: ${token}`)
      
      // Fetch quiz details using the proper API client
      const quizResponse = await quizAPI.getQuiz(token)
      const quizData = quizResponse.data
      setQuiz(quizData)
      console.log(`✅ Quiz loaded: ${quizData.title}`)

      // Fetch questions using the proper API client
      const questionsResponse = await quizAPI.getQuestions(token)
      const questionsData = questionsResponse.data
      setQuestions(questionsData)
      console.log(`✅ Loaded ${questionsData.length} questions`)

    } catch (error: any) {
      console.error('Error fetching quiz:', error)
      
      let errorMessage = 'Quiz not found or expired'
      if (error.response?.status === 404) {
        errorMessage = 'Quiz invitation not found or has expired'
      } else if (error.response?.status === 403) {
        errorMessage = 'This quiz invitation has already been used'
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast.error(errorMessage)
      setQuiz(null)
      setQuestions([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchQuizData()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const startQuiz = () => {
    const limit = questions[currentQuestionIndex]?.time_limit || 60
    const now = Date.now()
    setQuestionStartedAt(now)
    setQuestionDeadline(now + limit * 1000)
    setQuizStarted(true)
  }

  const handleAnswerSelect = (answer: string) => {
    setSelectedAnswer(answer)
  }

  const handleQuestionAnswered = (answer: string) => {
    const currentQuestion = questions[currentQuestionIndex]
    if (!currentQuestion || !answer) return

    const elapsed = questionStartedAt
      ? Math.round((Date.now() - questionStartedAt) / 1000)
      : 0
    const newAnswer: QuizAnswer = {
      question_id: currentQuestion.id,
      answer,
      time_spent: Math.min(currentQuestion.time_limit, Math.max(0, elapsed))
    }

    // Store one answer per question (revisiting a question replaces it)
    setAnswers(prev => [
      ...prev.filter(item => item.question_id !== currentQuestion.id),
      newAnswer,
    ])

    // Move to next question
    if (currentQuestionIndex < questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1
      const nextQuestion = questions[nextIndex]
      const nextLimit = nextQuestion?.time_limit || 60
      const now = Date.now()
      const existingNextAnswer = answers.find(
        item => item.question_id === nextQuestion?.id
      )?.answer
      setCurrentQuestionIndex(nextIndex)
      setSelectedAnswer(existingNextAnswer || '')
      setQuestionStartedAt(now)
      setQuestionDeadline(now + nextLimit * 1000)
    } else {
      // Quiz completed
      setQuizCompleted(true)
    }
  }

  const handleNextQuestion = () => {
    if (selectedAnswer) {
      handleQuestionAnswered(selectedAnswer)
    }
  }

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      const prevIndex = currentQuestionIndex - 1
      const prevQuestion = questions[prevIndex]
      const prevLimit = prevQuestion?.time_limit || 60
      const now = Date.now()
      const existingPrevAnswer = answers.find(
        item => item.question_id === prevQuestion?.id
      )?.answer
      setCurrentQuestionIndex(prevIndex)
      setSelectedAnswer(existingPrevAnswer || '')
      setQuestionStartedAt(now)
      setQuestionDeadline(now + prevLimit * 1000)
    }
  }

  const submitQuiz = async () => {
    setSubmitting(true)
    try {
      console.log(`📝 Submitting quiz with ${answers.length} answers...`)
      
      // Submit using the proper API client
      const response = await quizAPI.submitAnswers(token, answers)
      const result = response.data

      // Persist the result for the results page (the backend has no public
      // endpoint to retrieve a result by invitation token).
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          `quiz_result_${token}`,
          JSON.stringify({
            ...result,
            answers: result.answers || [],
          })
        )
      }

      console.log('✅ Quiz submitted successfully:', result)
      toast.success('Quiz submitted successfully!')

      // Redirect to results page
      router.push(`/quiz/${token}/results`)

    } catch (error: any) {
      console.error('Error submitting quiz:', error)
      
      let errorMessage = 'Failed to submit quiz'
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail
      } else if (error.message) {
        errorMessage = error.message
      }
      
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  const handleTimeUp = () => {
    const currentQuestion = questions[currentQuestionIndex]
    if (!currentQuestion) return

    // Auto-submit with the selected answer, or the first option if none selected
    const answer = selectedAnswer || currentQuestion.options[0] || ''
    setSelectedAnswer(answer)
    handleQuestionAnswered(answer)
  }

  if (loading) return <div className="min-h-screen"><Spinner label="Opening your quiz" /></div>

  if (!quiz || !questions.length) {
    return (
      <Sheet title="This link can't open a quiz" description="It may already have been used, or part of it is missing. Ask your professor for a new link.">
        <Link href="/" className="btn-secondary w-full">Go to the home page</Link>
      </Sheet>
    )
  }

  if (!quizStarted) {
    const total = quiz.total_questions * quiz.time_per_question
    return (
      <Sheet title={quiz.title} description={quiz.description}>
        <Figures items={[
          { label: 'Questions', value: quiz.total_questions },
          { label: 'Seconds each', value: quiz.time_per_question },
          { label: 'At most', value: `${Math.ceil(total / 60)} min` },
        ]} />
        <ul className="mt-5 list-disc space-y-2 pl-5">
          <li>Each question has its own timer.</li>
          <li>If time runs out with nothing chosen, the first option is submitted.</li>
          <li>Keep this tab open until you have submitted.</li>
        </ul>
        <button onClick={startQuiz} className="btn-primary mt-6 w-full">Start quiz</button>
      </Sheet>
    )
  }

  if (quizCompleted) {
    return (
      <Sheet title="Submit your answers" description={`You answered ${answers.length} of ${questions.length} questions. They are not sent until you submit.`}>
        <button onClick={submitQuiz} disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Submitting…' : 'Submit answers'}
        </button>
      </Sheet>
    )
  }

  const currentQuestion = questions[currentQuestionIndex]

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b-2 border-ink bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-display font-bold">{quiz.title}</p>
            <p className="text-sm text-muted">Question {currentQuestionIndex + 1} of {questions.length}</p>
          </div>
          <Countdown
            key={currentQuestionIndex}
            date={questionDeadline}
            onComplete={handleTimeUp}
            renderer={({ total }) => {
              const left = Math.ceil(total / 1000)
              return (
                <span role="timer" aria-label={`${left} seconds left`} className={`num shrink-0 rounded-md px-3 py-1 font-display text-2xl font-bold ${left <= 10 ? 'bg-fail text-white' : 'bg-mark text-ink'}`}>
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
                </span>
              )
            }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <ol aria-label="Progress" className="mb-6 flex flex-wrap gap-2">
          {questions.map((question, i) => {
            const done = answers.some(a => a.question_id === question.id)
            return (
              <li key={question.id} aria-current={i === currentQuestionIndex ? 'step' : undefined} className={`bubble ${done ? 'bubble-filled' : ''} ${i === currentQuestionIndex ? 'ring-4 ring-mark' : ''}`}>
                {i + 1}
              </li>
            )
          })}
        </ol>

        <fieldset className="panel p-6">
          <legend className="sr-only">Question {currentQuestionIndex + 1}</legend>
          <h1 className="text-2xl">{currentQuestion.question_text}</h1>
          <div className="mt-6 space-y-3">
            {currentQuestion.options.map((option, index) => {
              const selected = selectedAnswer === option
              return (
                <label key={index} className={`flex cursor-pointer items-center gap-4 rounded-md border-2 p-4 focus-within:ring-2 focus-within:ring-primary-400 ${selected ? 'border-ink bg-mark/30' : 'border-line hover:border-ink'}`}>
                  <input type="radio" name="answer" value={option} checked={selected} onChange={(e) => handleAnswerSelect(e.target.value)} className="sr-only" />
                  <span className={`bubble ${selected ? 'bubble-filled' : ''}`}>{String.fromCharCode(65 + index)}</span>
                  <span className="text-lg">{option}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex justify-between gap-3">
          <button onClick={handlePreviousQuestion} disabled={currentQuestionIndex === 0} className="btn-secondary">Previous</button>
          <button onClick={handleNextQuestion} disabled={!selectedAnswer} className="btn-primary">
            {currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next question'}
          </button>
        </div>
      </main>
    </div>
  )
}
