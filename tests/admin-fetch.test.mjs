import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { adminFetch } from '../lib/admin-fetch.ts'

let stored, redirectedTo, sent, status

beforeEach(() => {
  stored = new Map([['admin_token', 'abc']])
  redirectedTo = undefined
  status = 200
  globalThis.localStorage = {
    getItem: (key) => stored.get(key) ?? null,
    removeItem: (key) => stored.delete(key),
  }
  globalThis.window = { location: { replace: (url) => (redirectedTo = url) } }
  globalThis.fetch = async (input, init) => {
    sent = init.headers
    return new Response('{}', { status })
  }
})

test('sends the login token and keeps other headers', async () => {
  await adminFetch('/api/x', { headers: { 'Content-Type': 'application/json' } })
  assert.equal(sent.get('authorization'), 'Bearer abc')
  assert.equal(sent.get('content-type'), 'application/json')
})

test('sends no header without a token', async () => {
  stored.clear()
  await adminFetch('/api/x')
  assert.equal(sent.get('authorization'), null)
})

test('an expired token logs out', async () => {
  status = 401
  await adminFetch('/api/x')
  assert.equal(stored.has('admin_token'), false)
  assert.equal(redirectedTo, '/admin/login')
})
