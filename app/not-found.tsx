import Link from 'next/link'
import { Sheet } from '@/components/ui'

export default function NotFound() {
  return (
    <Sheet title="Page not found" description="The address may be mistyped, or the page has moved.">
      <Link href="/" className="btn-primary w-full">Go to the home page</Link>
    </Sheet>
  )
}
