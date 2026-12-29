'use client'

import { useEffect } from 'react'
import { Sheet } from '@/components/ui'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <Sheet title="This page didn't load" description="Try again. If it keeps happening, check that the server is running.">
      <button onClick={reset} className="btn-primary w-full">Try again</button>
    </Sheet>
  )
}
