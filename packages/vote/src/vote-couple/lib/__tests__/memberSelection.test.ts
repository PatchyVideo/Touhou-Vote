import assert from 'node:assert/strict'
import test from 'node:test'
import { canAddCoupleMember } from '../memberSelection'

test('a combination accepts two equal members or up to three distinct members', () => {
  assert.equal(canAddCoupleMember([], 'A'), true)
  assert.equal(canAddCoupleMember(['A'], 'A'), true)
  assert.equal(canAddCoupleMember(['A'], 'B'), true)
  assert.equal(canAddCoupleMember(['A', 'A']), false)
  assert.equal(canAddCoupleMember(['A', 'A'], 'B'), false)
  assert.equal(canAddCoupleMember(['A', 'B']), true)
  assert.equal(canAddCoupleMember(['A', 'B'], 'A'), false)
  assert.equal(canAddCoupleMember(['A', 'B'], 'C'), true)
  assert.equal(canAddCoupleMember(['A', 'B', 'C'], 'D'), false)
})
