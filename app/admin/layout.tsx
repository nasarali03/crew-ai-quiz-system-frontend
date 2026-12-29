'use client'

import { AcademicCapIcon, Bars3Icon, ChartBarIcon, ClipboardDocumentListIcon, Cog6ToothIcon, EnvelopeIcon, HomeIcon, UserGroupIcon, VideoCameraIcon } from '@heroicons/react/24/outline'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { authAPI } from '@/lib/api'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [admin, setAdmin] = useState<any>(null)
  const router = useRouter()
  // Sign-in and sign-up are for people without a token: no guard, no sidebar.
  const pathname = usePathname()
  const isPublic = ['/admin/login', '/admin/register'].includes(pathname)

  useEffect(() => {
    // Check authentication on client side
    if (typeof window !== 'undefined' && !isPublic) {
      const token = localStorage.getItem('admin_token')
      if (!token) {
        router.push('/admin/login')
        return
      }
      
      // Load the signed-in admin's profile
      authAPI
        .getMe()
        .then((response) => setAdmin(response.data))
        .catch(() => {
          // The API client handles invalid/expired tokens by redirecting to login.
        })
    }
  }, [router, isPublic])

  const logout = () => {
    localStorage.removeItem('admin_token')
    router.push('/admin/login')
  }

  const navigation = [
    { name: 'Overview', href: '/admin', icon: HomeIcon },
    { name: 'Students', href: '/admin/students', icon: UserGroupIcon },
    { name: 'Quizzes', href: '/admin/quizzes', icon: ClipboardDocumentListIcon },
    { name: 'Invitations', href: '/admin/invitations', icon: EnvelopeIcon },
    { name: 'Results', href: '/admin/results', icon: ChartBarIcon },
    { name: 'Videos', href: '/admin/videos', icon: VideoCameraIcon },
    { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon },
    ...(admin?.is_super_admin
      ? [{ name: 'Professors', href: '/admin/professors', icon: AcademicCapIcon }]
      : []),
  ]

  if (isPublic) return <>{children}</>

  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href))

  return (
    <div className="min-h-screen lg:pl-60">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-ink/60 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-60 flex-col bg-ink text-white lg:flex ${sidebarOpen ? 'flex' : 'hidden'}`}>
        <Link href="/admin" className="flex items-center gap-2 px-5 py-5 font-display text-lg font-bold">
          <span className="bubble !border-mark !bg-mark text-ink">Q</span> Quiz System
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-bold focus-visible:!outline-mark ${
                isActive(item.href) ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/20 px-5 py-4 text-sm">
          <p className="truncate font-bold">{admin?.name}</p>
          <p className="truncate text-white/70">{admin?.email}</p>
          <button onClick={logout} className="mt-2 font-bold text-mark underline-offset-4 hover:underline">Sign out</button>
        </div>
      </aside>

      <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-white px-4 py-3 lg:hidden">
        <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="btn-secondary !px-2">
          <Bars3Icon className="h-5 w-5" />
        </button>
        <span className="font-display font-bold">Quiz System</span>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  )
}
