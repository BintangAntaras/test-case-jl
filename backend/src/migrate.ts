import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db, pgp } from './db.ts'

const migrationsDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'migrations'
)

async function migrate() {
  await db.none(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)

  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  for (const file of files) {
    const done = await db.oneOrNone(
      'SELECT 1 FROM schema_migrations WHERE name = $1',
      file
    )
    if (done) {
      console.log(`skip    ${file}`)
      continue
    }

    const sql = readFileSync(join(migrationsDir, file), 'utf8')
    await db.tx(async (t) => {
      await t.none(sql)
      await t.none('INSERT INTO schema_migrations(name) VALUES($1)', file)
    })
    console.log(`applied ${file}`)
  }
}

migrate()
  .then(() => pgp.end())
  .catch((err) => {
    console.error(err)
    pgp.end()
    process.exit(1)
  })
