import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  return proxyToBackend(request, '/api/admin/upload-students', {
    method: 'POST',
    body: formData,
  })
}
