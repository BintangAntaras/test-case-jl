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
    <header className="border-b border-black/10">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Link href="/products" className="font-semibold">
          Jubelio Omni
        </Link>

        <div className="flex gap-4 text-sm">
          {links.map((link) => {
            const active = pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={
                  active
                    ? 'font-medium text-blue-600'
                    : 'text-gray-500 hover:text-current'
                }
              >
                {link.label}
              </Link>
            )
          })}
        </div>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-gray-500">
                {user.email}
                {isAdmin && (
                  <span className="ml-1 rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-700">
                    admin
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded border border-black/15 px-3 py-1"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-gray-500 hover:text-current">
                Login
              </Link>
              <Link
                href="/register"
                className="rounded bg-blue-600 px-3 py-1 font-medium text-white"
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
