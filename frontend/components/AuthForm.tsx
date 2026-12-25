'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { errorMessage } from '@/lib/api'

interface AuthFormProps {
  title: string
  submitLabel: string
  onSubmit: (email: string, password: string) => Promise<void>
  alt: { text: string; href: string; label: string }
}

export function AuthForm({ title, submitLabel, onSubmit, alt }: AuthFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handle(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await onSubmit(email.trim(), password)
      router.push('/products')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-sm py-12">
      <div className="rounded-2xl border border-black/10 bg-surface p-6 shadow-sm">
        <h1 className="mb-6 text-xl font-semibold">{title}</h1>
        <form onSubmit={handle} className="flex flex-col gap-3">
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}
          <label className="flex flex-col gap-1 text-sm">
            <span>
              Email <span className="text-red-500">*</span>
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-blue-500"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span>
              Password <span className="text-red-500">*</span>
            </span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-black/15 bg-transparent px-3 py-2 outline-none focus:border-blue-500"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="mt-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Please wait…' : submitLabel}
          </button>
        </form>
        <p className="mt-4 text-sm text-gray-500">
          {alt.text}{' '}
          <Link href={alt.href} className="text-blue-600 hover:underline">
            {alt.label}
          </Link>
        </p>
      </div>
    </div>
  )
}
