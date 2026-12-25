import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BadRequest,
  Conflict,
  Forbidden,
  HttpError,
  NotFound,
  Unauthorized,
  Unprocessable,
} from './errors.ts'

test('HttpError carries statusCode and message', () => {
  const e = new HttpError(418, "I'm a teapot")
  assert.ok(e instanceof Error)
  assert.equal(e.statusCode, 418)
  assert.equal(e.message, "I'm a teapot")
})

test('helpers map to the right status codes', () => {
  assert.equal(BadRequest('x').statusCode, 400)
  assert.equal(Unauthorized('x').statusCode, 401)
  assert.equal(Forbidden('x').statusCode, 403)
  assert.equal(NotFound('x').statusCode, 404)
  assert.equal(Conflict('x').statusCode, 409)
  assert.equal(Unprocessable('x').statusCode, 422)
})
