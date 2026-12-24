import pgPromise from 'pg-promise'
import { config } from './env.ts'

const pgp = pgPromise()
const db = pgp(config.databaseUrl)

export { pgp, db }
