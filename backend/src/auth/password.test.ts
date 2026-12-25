import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hashPassword, verifyPassword } from './password.ts'

test('hashPassword + verifyPassword round-trips', async () => {
  const hash = await hashPassword('correct horse battery staple')
  assert.match(hash, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/)
  assert.equal(await verifyPassword('correct horse battery staple', hash), true)
})

test('verifyPassword rejects a wrong password', async () => {
  const hash = await hashPassword('password123')
  assert.equal(await verifyPassword('wrong-password', hash), false)
})

test('hashPassword uses a random salt (output differs each time)', async () => {
  const a = await hashPassword('same-input')
  const b = await hashPassword('same-input')
  assert.notEqual(a, b)
  assert.equal(await verifyPassword('same-input', a), true)
  assert.equal(await verifyPassword('same-input', b), true)
})

test('verifyPassword returns false for a malformed stored value', async () => {
  assert.equal(await verifyPassword('x', 'not-a-valid-hash'), false)
  assert.equal(await verifyPassword('x', ''), false)
  assert.equal(await verifyPassword('x', 'bcrypt$abc$def'), false)
})
