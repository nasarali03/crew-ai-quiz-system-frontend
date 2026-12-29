'use client'

import { QuizForm } from '@/components/QuizForm'
import { PageHeader } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'

import toast from 'react-hot-toast'

interface QuizFormData {
  title: string
  description: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  time_per_question: number
  total_questions: number
  question_type: 'MCQ'
}

export default function CreateQuizPage() {
  const [creating, setCreating] = useState(false)
  const [generatingQuestions, setGeneratingQuestions] = useState(false)
  const router = useRouter()

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm<QuizFormData>({
    defaultValues: {
      difficulty: 'medium',
      time_per_question: 60,
      total_questions: 10,
      question_type: 'MCQ'
    }
  })

  const onSubmit = async (data: QuizFormData) => {
    setCreating(true)
    try {
      // Create quiz
      const quizResponse = await adminFetch('/api/admin/create-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      if (!quizResponse.ok) {
        const errorData = await quizResponse.json().catch(() => null)
        throw new Error(errorData?.detail || 'Failed to create quiz')
      }

      const quiz = await quizResponse.json()
      toast.success('Quiz created successfully!')

      // Generate questions
      setGeneratingQuestions(true)
      const questionsResponse = await adminFetch(`/api/admin/quiz/${quiz.id}/generate-questions`, {
        method: 'POST'
      })
      const questionsResult = await questionsResponse.json().catch(() => null)

      if (!questionsResponse.ok) {
        throw new Error(questionsResult?.detail || 'Failed to generate questions')
      }

      if (questionsResult?.success === false) {
        toast.error(questionsResult.message || 'Questions could not be generated')
      } else {
        toast.success('Questions generated successfully!')
      }

      // Redirect to quiz management
      router.push(`/admin/quizzes/${quiz.id}`)

    } catch (error) {
      console.error('Error creating quiz:', error)
      const message = error instanceof Error ? error.message : 'Failed to create quiz'
      toast.error(message)
    } finally {
      setCreating(false)
      setGeneratingQuestions(false)
    }
  }

  const busy = creating || generatingQuestions

  return (
    <div className="space-y-6">
      <PageHeader title="Create quiz" description="Questions are written from your topic. You can review them afterwards." />
      <QuizForm
        register={register}
        errors={errors}
        watch={watch}
        onSubmit={handleSubmit(onSubmit)}
        footer={
          <>
            <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">
              {generatingQuestions ? 'Writing questions…' : creating ? 'Creating quiz…' : 'Create and generate questions'}
            </button>
          </>
        }
      />
    </div>
  )
}
