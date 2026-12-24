import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function POST(request: NextRequest) {
  const body = await request.json()
  return proxyToBackend(request, '/api/admin/create-quiz', {
    method: 'POST',
    body: JSON.stringify(body),
    contentType: 'application/json',
  })
}
