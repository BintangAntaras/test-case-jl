'use client'

import { AuthForm } from '@/components/AuthForm'
import { useAuthStore } from '@/store/auth'

export default function LoginPage() {
  const login = useAuthStore((s) => s.login)
  return (
    <AuthForm
      title="Login"
      submitLabel="Login"
      onSubmit={login}
      alt={{ text: "Don't have an account?", href: '/register', label: 'Register' }}
    />
  )
}
