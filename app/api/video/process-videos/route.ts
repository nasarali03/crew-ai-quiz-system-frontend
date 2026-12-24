import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/video/process-videos', {
    method: 'POST',
    body: '{}',
    contentType: 'application/json',
  })
}
