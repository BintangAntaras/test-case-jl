import { db } from '../db.ts'

export type Role = 'admin' | 'user'

export interface UserRow {
  id: number
  email: string
  password_hash: string
  role: Role
}

export async function findByEmail(email: string): Promise<UserRow | null> {
  return db.oneOrNone<UserRow>(
    `SELECT id::int AS id, email, password_hash, role FROM users
     WHERE email = $(email) AND deleted_at IS NULL`,
    { email }
  )
}

export async function findById(id: number): Promise<UserRow | null> {
  return db.oneOrNone<UserRow>(
    `SELECT id::int AS id, email, password_hash, role FROM users
     WHERE id = $(id) AND deleted_at IS NULL`,
    { id }
  )
}

// Returns null when the email already exists (ON CONFLICT DO NOTHING).
export async function create(
  email: string,
  passwordHash: string,
  role: Role
): Promise<UserRow | null> {
  return db.oneOrNone<UserRow>(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($(email), $(passwordHash), $(role))
     ON CONFLICT (email) DO NOTHING
     RETURNING id::int AS id, email, password_hash, role`,
    { email, passwordHash, role }
  )
}

// Creates an admin, or resets an existing user's password + role to admin.
// Used by the seed script.
export async function upsertAdmin(
  email: string,
  passwordHash: string
): Promise<void> {
  await db.none(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($(email), $(passwordHash), 'admin')
     ON CONFLICT (email)
     DO UPDATE SET password_hash = EXCLUDED.password_hash,
                   role = 'admin',
                   updated_at = now(),
                   deleted_at = NULL`,
    { email, passwordHash }
  )
}
