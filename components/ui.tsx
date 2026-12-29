'use client'

import Link from 'next/link'
import { ReactNode, useEffect, useRef } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'

export function PageHeader({ title, description, actions, back }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: { href: string; label: string }
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && <Link href={back.href} className="link mb-2 inline-block text-sm">Back to {back.label}</Link>}
        <h1>{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

/** A single ruled strip of figures, in place of a grid of stat cards. */
export function Figures({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="panel flex flex-wrap">
      {items.map((item) => (
        <div key={item.label} className="min-w-[7rem] flex-1 border-line px-5 py-4 [&:not(:last-child)]:border-r">
          <dt className="text-sm text-muted">{item.label}</dt>
          <dd className="num mt-1 font-display text-2xl font-bold">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

const TONES = {
  neutral: 'bg-paper text-ink',
  pass: 'bg-pass-soft text-pass',
  fail: 'bg-fail-soft text-fail',
  wait: 'bg-wait-soft text-wait',
}

export type Tone = keyof typeof TONES

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold ${TONES[tone]}`}>{children}</span>
}

export const scoreTone = (percentage: number): Tone =>
  percentage >= 80 ? 'pass' : percentage >= 60 ? 'wait' : 'fail'

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel px-6 py-12 text-center">
      <h2>{title}</h2>
      {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-5 flex justify-center gap-2">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-primary-600" />
      {label}
    </div>
  )
}

export function SearchInput({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="input-field max-w-sm"
    />
  )
}

export function Tabs<T extends string>({ tabs, active, onChange }: {
  tabs: { id: T; label: string }[]
  active: T
  onChange: (id: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-line">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-current={active === tab.id ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
          className={`-mb-px border-b-[3px] px-4 py-2 text-sm font-bold ${
            active === tab.id ? 'border-primary-600 text-ink' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

/** Native dialog: focus trapping and Escape come from the browser. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog ref={ref} onClose={onClose} className="max-h-[85vh] w-full max-w-2xl rounded-lg border border-line p-0 text-ink shadow-2xl backdrop:bg-ink/60">
      <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="btn-quiet !px-2">
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>
      <div className="space-y-5 p-6">{children}</div>
    </dialog>
  )
}

/** Centered sheet for sign-in, verification and other single tasks. */
export function Sheet({ title, description, children, footer }: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center gap-2 font-display text-lg font-bold">
          <span className="bubble bubble-filled">Q</span> Quiz System
        </Link>
        <div className="panel border-t-4 border-t-ink p-6 sm:p-8">
          <h1>{title}</h1>
          {description && <p className="mt-2 text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-4 text-center text-sm text-muted">{footer}</div>}
      </div>
    </main>
  )
}
