import { hashPassword } from './auth/password.ts'
import { pgp } from './db.ts'
import * as users from './repositories/users.ts'

// Usage:
//   ADMIN_EMAIL=admin@jubelio.test ADMIN_PASSWORD=secret123 npm run seed:admin
//   npm run seed:admin -- admin@jubelio.test secret123
const email = (process.env.ADMIN_EMAIL ?? process.argv[2] ?? '').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? process.argv[3] ?? ''

if (!email || !password) {
  console.error(
    'Missing credentials.\n' +
      '  ADMIN_EMAIL=.. ADMIN_PASSWORD=.. npm run seed:admin\n' +
      '  npm run seed:admin -- <email> <password>'
  )
  process.exit(1)
}

const hash = await hashPassword(password)
await users.upsertAdmin(email, hash)
console.log(`admin ready: ${email}`)
await pgp.end()
