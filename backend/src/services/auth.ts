import { hashPassword, verifyPassword } from '../auth/password.ts'
import { Conflict, Unauthorized } from '../errors.ts'
import * as users from '../repositories/users.ts'
import type { Credentials } from '../schemas/auth.ts'

export interface PublicUser {
  id: number
  email: string
  role: users.Role
}

export async function register({
  email,
  password,
}: Credentials): Promise<PublicUser> {
  const normalized = email.trim().toLowerCase()
  const hash = await hashPassword(password)
  const user = await users.create(normalized, hash, 'user')
  if (!user) throw Conflict(`Email '${normalized}' is already registered`)
  return { id: user.id, email: user.email, role: user.role }
}

export async function login({
  email,
  password,
}: Credentials): Promise<PublicUser> {
  const normalized = email.trim().toLowerCase()
  const user = await users.findByEmail(normalized)
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw Unauthorized('Invalid email or password')
  }
  return { id: user.id, email: user.email, role: user.role }
}
