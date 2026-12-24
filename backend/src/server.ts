import { buildApp } from './app.ts'
import { config } from './env.ts'

const app = buildApp()

app.listen({ port: config.port }).catch((err) => {
  app.log.error(err)
  process.exit(1)
})
