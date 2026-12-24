import { existsSync } from 'node:fs'

if (existsSync('.env')) process.loadEnvFile('.env')

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgres://postgres:postgres@localhost:5432/jubelio',
  dummyJsonUrl: process.env.DUMMYJSON_URL ?? 'https://dummyjson.com',
}
