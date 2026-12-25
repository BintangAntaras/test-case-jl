'use client'

import { AuthForm } from '@/components/AuthForm'
import { useAuthStore } from '@/store/auth'

export default function RegisterPage() {
  const register = useAuthStore((s) => s.register)
  return (
    <AuthForm
      title="Create account"
      submitLabel="Register"
      onSubmit={register}
      alt={{ text: 'Already have an account?', href: '/login', label: 'Login' }}
    />
  )
}
