import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params
  return proxyToBackend(
    request,
    `/api/admin/quiz/${encodeURIComponent(quizId)}/generate-questions`,
    { method: 'POST', body: '{}', contentType: 'application/json' }
  )
}
