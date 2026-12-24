import pgPromise from 'pg-promise'
import { config } from './env.ts'

const pgp = pgPromise()

// Parse bigint (int8, OID 20) as a JS number. Our ids/sums stay well within
// Number.MAX_SAFE_INTEGER, and this keeps them as numbers in JSON responses.
pgp.pg.types.setTypeParser(20, (value) => (value === null ? null : Number(value)))

const db = pgp(config.databaseUrl)

export { pgp, db }
