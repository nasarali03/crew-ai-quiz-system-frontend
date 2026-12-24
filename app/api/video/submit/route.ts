import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function POST(request: NextRequest) {
  const body = await request.json()
  return proxyToBackend(request, '/api/video/submit', {
    method: 'POST',
    body: JSON.stringify(body),
    contentType: 'application/json',
    search: request.nextUrl.search,
  })
}
