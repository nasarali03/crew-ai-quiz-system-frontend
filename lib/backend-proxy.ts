import { NextRequest, NextResponse } from 'next/server'

export const BACKEND_URL =
  process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8025'

interface ProxyOptions {
  method?: string
  body?: BodyInit | null
  contentType?: string
  search?: string
}

/**
 * Forward a request to the FastAPI backend and return its JSON response.
 * Forwards the admin Authorization header and normalizes backend errors.
 */
export async function proxyToBackend(
  request: NextRequest,
  path: string,
  options: ProxyOptions = {}
) {
  const headers = new Headers()
  const authorization = request.headers.get('authorization')
  if (authorization) headers.set('authorization', authorization)

  const contentType = options.contentType ?? request.headers.get('content-type')
  if (contentType && !(options.body instanceof FormData)) {
    headers.set('content-type', contentType)
  }

  try {
    const response = await fetch(`${BACKEND_URL}${path}${options.search ?? ''}`, {
      method: options.method ?? request.method,
      headers,
      body: options.body,
      cache: 'no-store',
    })

    const text = await response.text()
    let data: unknown = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = text
      }
    }

    if (!response.ok) {
      const detail =
        data && typeof data === 'object' && 'detail' in data
          ? (data as { detail?: unknown }).detail
          : typeof data === 'string' && data
            ? data
            : 'Backend request failed'
      return NextResponse.json(
        { error: 'Backend error', detail },
        { status: response.status }
      )
    }

    if (data === null) {
      return new NextResponse(null, { status: response.status })
    }
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error(`Backend proxy error (${path}):`, error)
    return NextResponse.json(
      { error: 'Failed to connect to backend server' },
      { status: 500 }
    )
  }
}
