/** fetch() for admin routes: sends the login token and handles expiry. */
export async function adminFetch(input: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  const token = localStorage.getItem('admin_token')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(input, { ...init, headers })
  if (response.status === 401) {
    localStorage.removeItem('admin_token')
    window.location.replace('/admin/login')
  }
  return response
}
