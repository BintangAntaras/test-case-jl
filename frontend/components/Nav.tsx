'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth'

export function Nav() {
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const init = useAuthStore((s) => s.init)
  const logout = useAuthStore((s) => s.logout)

  // Restore the session once on mount.
  useEffect(() => {
    init()
  }, [init])

  const isAdmin = user?.role === 'admin'

  const links = [
    { href: '/products', label: 'Products', show: true },
    { href: '/adjustments', label: 'Adjustments', show: isAdmin },
  ].filter((l) => l.show)

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-surface/80 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-5 px-4">
        <Link href="/products" className="text-base font-bold tracking-tight">
          Jubelio<span className="text-blue-600">Omni</span>
        </Link>

        <div className="flex items-center gap-1 text-sm">
          {links.map((link) => {
            const active = pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-1.5 transition ${
                  active
                    ? 'bg-blue-50 font-medium text-blue-700'
                    : 'text-gray-500 hover:bg-black/5'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </div>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="hidden items-center gap-1.5 text-gray-500 sm:flex">
                {user.email}
                {isAdmin && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                    admin
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-black/15 px-3 py-1.5 transition hover:bg-black/5"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-gray-500 transition hover:bg-black/5"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white transition hover:bg-blue-700"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
