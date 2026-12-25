'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/products', label: 'Products' },
  { href: '/adjustments', label: 'Adjustments' },
]

export function Nav() {
  const pathname = usePathname()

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
      </nav>
    </header>
  )
}
