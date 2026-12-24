import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params
  return proxyToBackend(
    request,
    `/api/admin/quiz/${encodeURIComponent(quizId)}/questions`,
    { method: 'GET' }
  )
}
