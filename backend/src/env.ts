import { existsSync } from 'node:fs'

if (existsSync('.env')) process.loadEnvFile('.env')

export const config = {
  port: Number(process.env.PORT ?? 3001),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgres://postgres:postgres@localhost:5432/jubelio',
  dummyJsonUrl: process.env.DUMMYJSON_URL ?? 'https://dummyjson.com',
  // CORS: default allows the Next.js dev server; set CORS_ORIGIN=* to allow all.
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
}
