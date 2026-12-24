import { NextRequest } from 'next/server'
import { proxyToBackend } from '@/lib/backend-proxy'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params
  return proxyToBackend(request, `/api/admin/quizzes/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { id } = await params
  const body = await request.json()
  return proxyToBackend(request, `/api/admin/quizzes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
    contentType: 'application/json',
  })
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params
  const body = await request.json()
  return proxyToBackend(request, `/api/admin/quizzes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    contentType: 'application/json',
  })
}
