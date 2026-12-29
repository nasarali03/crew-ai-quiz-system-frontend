'use client'

import { QuizForm } from '@/components/QuizForm'
import { EmptyState, PageHeader, Spinner } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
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

interface Quiz {
  id: string
  title: string
  description: string
  topic: string
  difficulty: string
  time_per_question: number
  total_questions: number
  question_type: string
  is_active: boolean
  created_at: string
}

export default function EditQuizPage() {
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const router = useRouter()
  const params = useParams()
  const quizId = params.id as string

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue
  } = useForm<QuizFormData>({
    defaultValues: {
      difficulty: 'medium',
      time_per_question: 60,
      total_questions: 10,
      question_type: 'MCQ'
    }
  })

  useEffect(() => {
    if (quizId) {
      fetchQuiz()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId])

  const fetchQuiz = async () => {
    try {
      setLoading(true)
      const response = await adminFetch(`/api/admin/quizzes/${quizId}`)
      if (response.ok) {
        const data = await response.json()
        setQuiz(data)
        
        // Populate form with quiz data
        setValue('title', data.title)
        setValue('description', data.description || '')
        setValue('topic', data.topic)
        setValue('difficulty', data.difficulty)
        setValue('time_per_question', data.time_per_question)
        setValue('total_questions', data.total_questions)
        setValue('question_type', data.question_type)
      } else {
        toast.error('Failed to fetch quiz')
        router.push('/admin/quizzes')
      }
    } catch (error) {
      console.error('Error fetching quiz:', error)
      toast.error('Failed to fetch quiz')
      router.push('/admin/quizzes')
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: QuizFormData) => {
    setSaving(true)
    try {
      console.log('Updating quiz with data:', data)
      
      const response = await adminFetch(`/api/admin/quizzes/${quizId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to update quiz')
      }

      toast.success('Quiz updated successfully!')
      router.push(`/admin/quizzes/${quizId}`)

    } catch (error: any) {
      console.error('Error updating quiz:', error)
      toast.error(`Failed to update quiz: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner />

  if (!quiz) {
    return (
      <EmptyState title="Quiz not found" action={<button onClick={() => router.push('/admin/quizzes')} className="btn-primary">Back to quizzes</button>}>
        It may have been deleted.
      </EmptyState>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Edit quiz" description="Saving doesn't rewrite the questions. To do that, regenerate them from the quiz page." />
      <QuizForm
        register={register}
        errors={errors}
        watch={watch}
        onSubmit={handleSubmit(onSubmit)}
        footer={
          <>
            <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save changes'}</button>
          </>
        }
      />
    </div>
  )
}
