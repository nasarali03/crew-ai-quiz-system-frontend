'use client'

import Link from 'next/link'
import { Sheet } from '@/components/ui'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import toast from 'react-hot-toast'

interface VideoSubmissionForm {
  videoUrl: string
  topic: string
  studentName: string
  studentEmail: string
}

export default function VideoSubmissionPage() {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [isValidUrl, setIsValidUrl] = useState<boolean | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VideoSubmissionForm>()

  const validateYouTubeUrl = (url: string) => {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
    return youtubeRegex.test(url)
  }

  const handleUrlChange = (url: string) => {
    if (url) {
      const isValid = validateYouTubeUrl(url)
      setIsValidUrl(isValid)
    } else {
      setIsValidUrl(null)
    }
  }

  const onSubmit = async (data: VideoSubmissionForm) => {
    setSubmitting(true)
    try {
      const response = await fetch(
        `/api/video/submit?student_email=${encodeURIComponent(data.studentEmail)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            video_url: data.videoUrl,
            topic: data.topic
          })
        }
      )

      const result = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(result?.detail || 'Failed to submit video')
      }

      setSubmitted(true)
      toast.success('Video submitted successfully!')

    } catch (error) {
      console.error('Error submitting video:', error)
      const message = error instanceof Error ? error.message : 'Failed to submit video'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <Sheet title="Video submitted" description="Its transcript will be scored against your topic. The top two students are contacted by email.">
        <Link href="/" className="btn-secondary w-full">Go to the home page</Link>
      </Sheet>
    )
  }

  return (
    <Sheet title="Submit your video" description="Use the email address your quiz invitation was sent to.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="label" htmlFor="studentName">Full name</label>
          <input id="studentName" autoComplete="name" className="input-field" {...register('studentName', { required: 'Enter your name' })} />
          {errors.studentName && <p className="error-text">{errors.studentName.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="studentEmail">Email</label>
          <input
            id="studentEmail"
            type="email"
            autoComplete="email"
            className="input-field"
            {...register('studentEmail', {
              required: 'Enter your email',
              pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Enter a valid email address' },
            })}
          />
          {errors.studentEmail && <p className="error-text">{errors.studentEmail.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="videoUrl">YouTube link</label>
          <input
            id="videoUrl"
            className="input-field"
            placeholder="https://www.youtube.com/watch?v=…"
            {...register('videoUrl', {
              required: 'Paste your video link',
              validate: (value) => validateYouTubeUrl(value) || "That isn't a YouTube video link",
              onChange: (e) => handleUrlChange(e.target.value),
            })}
          />
          {errors.videoUrl ? <p className="error-text">{errors.videoUrl.message}</p>
            : isValidUrl === false ? <p className="error-text">That isn't a YouTube video link</p>
            : <p className="hint">The video must be public, 2 to 10 minutes long, with clear audio.</p>}
        </div>
        <div>
          <label className="label" htmlFor="topic">Topic</label>
          <input id="topic" className="input-field" {...register('topic', { required: 'Enter the topic' })} />
          {errors.topic ? <p className="error-text">{errors.topic.message}</p> : <p className="hint">Submit only one video.</p>}
        </div>
        <button type="submit" disabled={submitting || !isValidUrl} className="btn-primary w-full">
          {submitting ? 'Submitting…' : 'Submit video'}
        </button>
      </form>
    </Sheet>
  )
}
