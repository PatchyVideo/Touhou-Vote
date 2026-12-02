import assert from 'node:assert/strict'
import test from 'node:test'
import { isResultNotComputedError } from '../resultErrors'

test('recognizes the backend GraphQL kind despite its generic message, and supports legacy messages', () => {
  const missing = { message: 'Error', extensions: { error_kind: 'RESULT_NOT_COMPUTED' } }
  assert.equal(isResultNotComputedError({ message: 'Error', graphQLErrors: [missing] }), true)
  assert.equal(isResultNotComputedError(missing), true)
  assert.equal(isResultNotComputedError(new Error('RESULT_NOT_COMPUTED')), true)
  assert.equal(isResultNotComputedError(new Error('投票结果尚未生成，请稍后再试')), true)
  assert.equal(isResultNotComputedError({ message: 'Error', graphQLErrors: [missing, { message: 'Error' }] }), false)
  assert.equal(isResultNotComputedError({ graphQLErrors: [missing], networkError: new Error('offline') }), false)
  assert.equal(isResultNotComputedError(new Error('Error')), false)
  assert.equal(
    isResultNotComputedError({ message: 'RESULT_NOT_COMPUTED', extensions: { error_kind: 'INTERNAL_ERROR' } }),
    false
  )
})
