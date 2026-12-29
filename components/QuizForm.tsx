import { ReactNode } from 'react'
import { FieldErrors, UseFormRegister, UseFormWatch } from 'react-hook-form'

interface Values {
  title: string
  description: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  time_per_question: number
  total_questions: number
  question_type: 'MCQ'
}

const DIFFICULTY = [
  { value: 'easy', label: 'Easy', hint: 'Definitions and basic ideas' },
  { value: 'medium', label: 'Medium', hint: 'Applying what was taught' },
  { value: 'hard', label: 'Hard', hint: 'Problem solving' },
]

/** Fields shared by the create and edit pages. */
export function QuizForm({ register, errors, watch, onSubmit, footer }: {
  register: UseFormRegister<any>
  errors: FieldErrors<Values>
  watch: UseFormWatch<any>
  onSubmit: () => void
  footer: ReactNode
}) {
  const seconds = (Number(watch('total_questions')) || 0) * (Number(watch('time_per_question')) || 0)
  return (
    <form onSubmit={onSubmit} className="panel max-w-3xl space-y-6 p-6">
      <div>
        <label className="label" htmlFor="title">Title</label>
        <input id="title" className="input-field" placeholder="Python fundamentals" {...register('title', { required: 'Enter a title' })} />
        {errors.title && <p className="error-text">{errors.title.message}</p>}
      </div>
      <div>
        <label className="label" htmlFor="topic">Topic</label>
        <input id="topic" className="input-field" placeholder="Lists, loops and functions in Python" {...register('topic', { required: 'Enter a topic' })} />
        {errors.topic ? <p className="error-text">{errors.topic.message}</p> : <p className="hint">Questions are written from this. Be specific.</p>}
      </div>
      <div>
        <label className="label" htmlFor="description">Description (optional)</label>
        <textarea id="description" rows={2} className="input-field" {...register('description')} />
        <p className="hint">Students see this before they start.</p>
      </div>
      <fieldset>
        <legend className="label">Difficulty</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {DIFFICULTY.map((option) => (
            <label key={option.value} className={`cursor-pointer rounded-md border-2 p-3 focus-within:ring-2 focus-within:ring-primary-300 ${watch('difficulty') === option.value ? 'border-ink bg-mark/30' : 'border-line'}`}>
              <input type="radio" value={option.value} className="sr-only" {...register('difficulty')} />
              <span className="block font-bold">{option.label}</span>
              <span className="text-sm text-muted">{option.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="count">Number of questions</label>
          <input id="count" type="number" min="1" max="50" className="input-field" {...register('total_questions', { required: 'Enter a number', min: { value: 1, message: 'Use at least 1' }, max: { value: 50, message: 'Use 50 or fewer' } })} />
          {errors.total_questions && <p className="error-text">{errors.total_questions.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="time">Seconds per question</label>
          <input id="time" type="number" min="10" max="300" className="input-field" {...register('time_per_question', { required: 'Enter the time', min: { value: 10, message: 'Use at least 10 seconds' }, max: { value: 300, message: 'Use 300 seconds or less' } })} />
          {errors.time_per_question && <p className="error-text">{errors.time_per_question.message}</p>}
        </div>
      </div>
      <p className="hint">Multiple choice. A student needs up to {Math.floor(seconds / 60)} min {seconds % 60} s.</p>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-5">{footer}</div>
      <input type="hidden" {...register('question_type')} />
    </form>
  )
}
