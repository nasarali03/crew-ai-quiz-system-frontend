import { NextRequest, NextResponse } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function GET(request: NextRequest) {
  return proxyToBackend(request, '/api/admin/invitations', { method: 'GET' })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const quizId = body?.quiz_id

  if (!quizId) {
    const message = 'Quiz ID is required'
    return NextResponse.json({ error: message, detail: message }, { status: 400 })
  }

  return proxyToBackend(
    request,
    `/api/admin/quiz/${encodeURIComponent(quizId)}/send-invitations`,
    { method: 'POST', body: '{}', contentType: 'application/json' }
  )
}
