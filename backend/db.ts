import { existsSync } from 'node:fs'
import pgPromise from 'pg-promise'

if (existsSync('.env')) process.loadEnvFile('.env')

const pgp = pgPromise()

const db = pgp(
  process.env.DATABASE_URL ??
    'postgres://postgres:postgres@localhost:5432/jubelio'
)

export { pgp, db }
